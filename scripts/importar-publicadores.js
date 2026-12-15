#!/usr/bin/env node
/**
 * Importa/atualiza a coleção "publicadores" a partir de
 * publicadores.json (ou do caminho informado).
 *
 * Uso:
 *   node scripts/importar-publicadores.js [--dry-run] [caminho/do/publicadores.json]
 *
 * - Aceita JSON no formato { "publicadores": { "<id>": {...} } }
 *   ou { "publicadores": [ {...}, ... ] } (nesse caso usa id/_id do item
 *   ou gera um id automático).
 * - Converte { "__tipo": "Timestamp", "valor": "<ISO>" } em Timestamp.
 * - Grava SOMENTE os campos usados pelo app (whitelist):
 *   nome, sexo, tipo, desativado, removido, restritoPartes.
 *   Qualquer outro campo do JSON é ignorado (não vai para o Firestore).
 * - Grava com set(..., { merge: true }) usando a chave/id como id do documento.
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

const COLECAO = "publicadores";
const TAMANHO_LOTE = 400; // limite do writeBatch é 500; margem de segurança

// Campos que o app realmente usa — nada mais é gravado.
const CAMPOS_PERMITIDOS = [
  "nome",
  "sexo",
  "tipo",
  "desativado",
  "removido",
  "restritoPartes",
];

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

/** Mantém apenas os campos permitidos, já convertidos. */
function filtrarCampos(dados) {
  const convertido = converterTimestamp(dados);
  const saida = {};
  for (const campo of CAMPOS_PERMITIDOS) {
    if (convertido[campo] !== undefined) saida[campo] = convertido[campo];
  }
  return saida;
}

function resumir(dados) {
  const partes = [];
  if (typeof dados.nome === "string") {
    partes.push(`nome="${dados.nome.slice(0, 40)}${dados.nome.length > 40 ? "…" : ""}"`);
  }
  if (dados.sexo !== undefined) partes.push(`sexo=${JSON.stringify(dados.sexo)}`);
  if (dados.tipo !== undefined) partes.push(`tipo=${JSON.stringify(dados.tipo)}`);
  if (dados.desativado !== undefined) partes.push(`desativado=${dados.desativado}`);
  if (dados.removido !== undefined) partes.push(`removido=${dados.removido}`);
  if (dados.restritoPartes !== undefined)
    partes.push(`restritoPartes=${dados.restritoPartes}`);
  return partes.join(", ");
}

function extrairEntradas(bruto) {
  const mapa = bruto?.publicadores ?? bruto; // aceita { publicadores: ... } ou raiz direta

  if (Array.isArray(mapa)) {
    return mapa.map((item, i) => {
      const id = String(item?.id ?? item?._id ?? item?.publicadorId ?? "").trim();
      return [id || `auto-${i + 1}`, item];
    });
  }

  if (mapa && typeof mapa === "object") {
    return Object.entries(mapa).map(([id, dados]) => [id, dados]);
  }

  falhar('O JSON não contém uma coleção "publicadores" (objeto ou array).');
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  const caminhoArg = args.find((a) => !a.startsWith("--"));
  const caminhoJson = resolve(caminhoArg ?? resolve("publicadores.json"));

  if (!existsSync(caminhoJson)) {
    falhar(`Arquivo JSON não encontrado: ${caminhoJson}`);
  }

  const bruto = JSON.parse(readFileSync(caminhoJson, "utf8"));
  const entradasBrutas = extrairEntradas(bruto);

  // Filtra campos e valida nome
  const ignorados = [];
  const entradas = [];
  for (const [id, dados] of entradasBrutas) {
    const filtrado = filtrarCampos(dados ?? {});
    if (typeof filtrado.nome !== "string" || !filtrado.nome.trim()) {
      ignorados.push(id);
      continue;
    }
    filtrado.nome = filtrado.nome.trim();
    entradas.push([id, filtrado]);
  }

  console.log(`\nJSON: ${entradasBrutas.length} itens (${entradas.length} válidos, ${ignorados.length} sem nome ignorados)`);
  if (ignorados.length > 0) {
    console.log(`  IDs ignorados: ${ignorados.slice(0, 10).join(", ")}${ignorados.length > 10 ? "…" : ""}`);
  }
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
