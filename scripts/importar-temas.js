#!/usr/bin/env node
/**
 * Importa/atualiza a coleção "temas_discursos" a partir de
 * temas_discursos.json (fonte de verdade na raiz do projeto).
 *
 * Uso:
 *   node scripts/importar-temas.js [--dry-run] [caminho/do/temas_discursos.json]
 *
 * - Converte { "__tipo": "Timestamp", "valor": "<ISO>" } em Timestamp do Firestore.
 * - Grava com set(..., { merge: true }) usando a chave do JSON como id do documento.
 * - Idempotente: rodar duas vezes não duplica nem corrompe dados.
 * - --dry-run: apenas mostra o que seria gravado, sem escrever.
 *
 * Pré-requisito: GOOGLE_APPLICATION_CREDENTIALS apontando para o JSON
 * da service account do projeto congregasg-web.
 */

import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const COLECAO = "temas_discursos";
const TAMANHO_LOTE = 400; // limite do writeBatch é 500; margem de segurança

function falhar(mensagem) {
  console.error(`Erro: ${mensagem}`);
  process.exit(1);
}

function inicializarAdmin() {
  const keyPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  if (!keyPath) {
    falhar(
      "GOOGLE_APPLICATION_CREDENTIALS não definida. Aponte para o JSON da service account.",
    );
  }
  if (!existsSync(keyPath)) {
    falhar(`Arquivo de credencial não encontrado: ${keyPath}`);
  }
  try {
    const serviceAccount = JSON.parse(readFileSync(keyPath, "utf8"));
    initializeApp({ credential: cert(serviceAccount) });
  } catch (e) {
    falhar(`Falha ao ler a credencial: ${e.message}`);
  }
}

/** Converte recursivamente { "__tipo": "Timestamp", "valor": ISO } em Timestamp. */
function converterTimestamp(valor) {
  if (Array.isArray(valor)) return valor.map(converterTimestamp);
  if (valor && typeof valor === "object") {
    if (
      valor.__tipo === "Timestamp" &&
      typeof valor.valor === "string"
    ) {
      const d = new Date(valor.valor);
      if (Number.isNaN(d.getTime())) {
        throw new Error(`Data inválida em Timestamp: "${valor.valor}"`);
      }
      return Timestamp.fromDate(d);
    }
    const saida = {};
    for (const [k, v] of Object.entries(valor)) {
      saida[k] = converterTimestamp(v);
    }
    return saida;
  }
  return valor;
}

function resumir(dados) {
  const partes = [];
  if (typeof dados.numero === "number") partes.push(`numero=${dados.numero}`);
  if (typeof dados.tema === "string") {
    partes.push(`tema="${dados.tema.slice(0, 50)}${dados.tema.length > 50 ? "…" : ""}"`);
  }
  if (typeof dados.bloqueado === "boolean") partes.push(`bloqueado=${dados.bloqueado}`);
  if (dados.atualizadoEm instanceof Timestamp) {
    partes.push(`atualizadoEm=${dados.atualizadoEm.toDate().toISOString()}`);
  }
  return partes.join(", ");
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  const caminhoArg = args.find((a) => !a.startsWith("--"));
  const caminhoJson = resolve(caminhoArg ?? resolve("temas_discursos.json"));

  if (!existsSync(caminhoJson)) {
    falhar(`Arquivo JSON não encontrado: ${caminhoJson}`);
  }

  const bruto = JSON.parse(readFileSync(caminhoJson, "utf8"));
  const mapa = bruto?.temas_discursos;
  if (!mapa || typeof mapa !== "object" || Array.isArray(mapa)) {
    falhar('O JSON não possui a chave "temas_discursos" como objeto.');
  }

  const entradas = Object.entries(mapa).map(([id, dados]) => {
    const convertido = converterTimestamp(dados);
    return [id, convertido];
  });

  console.log(`\nJSON: ${entradas.length} documentos`);
  console.log(`Modo: ${dryRun ? "DRY-RUN (nada será gravado)" : "GRAVAÇÃO"}\n`);

  if (dryRun) {
    for (const [id, dados] of entradas.slice(0, 20)) {
      console.log(`  [dry-run] ${COLECAO}/${id} <- ${resumir(dados)}`);
    }
    if (entradas.length > 20) {
      console.log(`  ... e mais ${entradas.length - 20} documentos`);
    }
    console.log("\nDry-run concluído. Rode sem --dry-run para gravar.");
    return;
  }

  inicializarAdmin();
  const db = getFirestore();
  const colecao = db.collection(COLECAO);

  let gravados = 0;
  for (let i = 0; i < entradas.length; i += TAMANHO_LOTE) {
    const lote = entradas.slice(i, i + TAMANHO_LOTE);
    const batch = db.batch();
    for (const [id, dados] of lote) {
      batch.set(colecao.doc(id), dados, { merge: true });
    }
    await batch.commit();
    gravados += lote.length;
    console.log(`  Lote ${Math.floor(i / TAMANHO_LOTE) + 1}: ${lote.length} docs gravados (${gravados}/${entradas.length})`);
  }

  console.log(`\nImportação concluída: ${gravados} documentos processados (merge, idempotente).`);
}

main().catch((e) => {
  if (e.code === "PERMISSION_DENIED" || /Missing or insufficient permissions/.test(e.message)) {
    falhar("Permissão negada: a service account não tem acesso ao Firestore.");
  }
  falhar(e.message || String(e));
});
