#!/usr/bin/env node
/**
 * Verifica a coleção "temas_discursos" no Firestore contra o arquivo
 * temas_discursos.json (fonte de verdade na raiz do projeto).
 *
 * Uso:
 *   node scripts/verificar-temas.js [caminho/do/temas_discursos.json]
 *
 * Pré-requisito: GOOGLE_APPLICATION_CREDENTIALS apontando para o JSON
 * da service account do projeto congregasg-web.
 * Somente leitura — não grava nada no Firestore.
 */

import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const COLECAO = "temas_discursos";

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

function carregarJson(caminho) {
  if (!existsSync(caminho)) {
    falhar(`Arquivo JSON não encontrado: ${caminho}`);
  }
  try {
    const bruto = JSON.parse(readFileSync(caminho, "utf8"));
    const mapa = bruto?.temas_discursos;
    if (!mapa || typeof mapa !== "object" || Array.isArray(mapa)) {
      falhar('O JSON não possui a chave "temas_discursos" como objeto.');
    }
    return mapa;
  } catch (e) {
    falhar(`Falha ao ler o JSON: ${e.message}`);
  }
}

function validarSchema(id, data, problemas) {
  const erros = [];
  if (typeof data.numero !== "number") {
    erros.push(`numero não é number (${typeof data.numero})`);
  }
  if (typeof data.tema !== "string") {
    erros.push(`tema não é string (${typeof data.tema})`);
  }
  if (typeof data.bloqueado !== "boolean") {
    erros.push(`bloqueado não é boolean (${typeof data.bloqueado})`);
  }
  if (!(data.atualizadoEm instanceof Timestamp)) {
    erros.push(
      `atualizadoEm não é Timestamp do Firestore (${data.atualizadoEm === null ? "null" : typeof data.atualizadoEm}${typeof data.atualizadoEm === "object" && data.atualizadoEm !== null ? " / map" : ""})`,
    );
  }
  if (String(data.numero) !== id) {
    erros.push(`id "${id}" difere de String(numero) "${String(data.numero)}"`);
  }
  for (const e of erros) problemas.push({ id, problema: e });
}

async function main() {
  const caminhoJson = resolve(
    process.argv[2] ?? resolve("temas_discursos.json"),
  );

  inicializarAdmin();
  const db = getFirestore();
  const json = carregarJson(caminhoJson);
  const idsJson = Object.keys(json);

  console.log(`\nJSON: ${idsJson.length} documentos (${caminhoJson})`);

  // 1. Ler a coleção inteira do Firestore
  const snap = await db.collection(COLECAO).get();
  const docsFs = new Map(snap.docs.map((d) => [d.id, d.data()]));
  console.log(`Firestore: ${docsFs.size} documentos em "${COLECAO}"\n`);

  // 2. Comparar ids
  const faltandoNoFs = idsJson.filter((id) => !docsFs.has(id));
  const extrasNoFs = [...docsFs.keys()].filter((id) => !(id in json));

  // 3/4/5. Validar schema, id==numero e divergência de tema
  const problemas = [];
  const divergenciasTema = [];

  for (const [id, data] of docsFs) {
    validarSchema(id, data, problemas);
    const esperado = json[id]?.tema;
    if (esperado !== undefined && data.tema !== esperado) {
      divergenciasTema.push({ id, fs: data.tema, json: esperado });
    }
  }

  // Documentos presentes só no JSON também têm schema a conferir
  for (const id of faltandoNoFs) {
    const d = json[id] ?? {};
    if (typeof d.numero !== "number" || String(d.numero) !== id) {
      problemas.push({
        id,
        problema: `id "${id}" difere de numero no JSON (${JSON.stringify(d.numero)})`,
      });
    }
  }

  // 6. Resumo
  console.log("=== RESUMO ===");
  console.log(
    `IDs no JSON: ${idsJson.length} | no Firestore: ${docsFs.size}`,
  );
  console.log(`Faltando no Firestore: ${faltandoNoFs.length}`);
  if (faltandoNoFs.length) {
    console.log(`  -> ${faltandoNoFs.slice(0, 30).join(", ")}${faltandoNoFs.length > 30 ? " ..." : ""}`);
  }
  console.log(`Extras no Firestore (fora do JSON): ${extrasNoFs.length}`);
  if (extrasNoFs.length) {
    console.log(`  -> ${extrasNoFs.slice(0, 30).join(", ")}${extrasNoFs.length > 30 ? " ..." : ""}`);
  }
  console.log(`Fora do schema/padrão: ${problemas.length}`);
  for (const p of problemas.slice(0, 30)) {
    console.log(`  -> doc "${p.id}": ${p.problema}`);
  }
  if (problemas.length > 30) console.log(`  ... e mais ${problemas.length - 30}`);
  console.log(`Divergências de "tema" vs JSON: ${divergenciasTema.length}`);
  for (const d of divergenciasTema.slice(0, 10)) {
    console.log(`  -> doc "${d.id}": FS="${d.fs}" | JSON="${d.json}"`);
  }
  if (divergenciasTema.length > 10) {
    console.log(`  ... e mais ${divergenciasTema.length - 10}`);
  }

  const ok =
    faltandoNoFs.length === 0 &&
    extrasNoFs.length === 0 &&
    problemas.length === 0 &&
    divergenciasTema.length === 0;

  console.log(ok ? "\nRESULTADO: OK — coleção íntegra." : "\nRESULTADO: PROBLEMAS encontrados. Rode scripts/importar-temas.js.");
  process.exit(ok ? 0 : 2);
}

main().catch((e) => {
  if (e.code === "PERMISSION_DENIED" || /Missing or insufficient permissions/.test(e.message)) {
    falhar("Permissão negada: a service account não tem acesso ao Firestore.");
  }
  falhar(e.message || String(e));
});
