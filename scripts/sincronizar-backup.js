#!/usr/bin/env node
/**
 * Sincroniza o Firestore do projeto congregasg-web com um backup JSON
 * (formato: { colecoes: { <colecao>: { <docId>: { <campo>: valor } } } },
 *  com marcadores { "__tipo": "Timestamp", "valor": "<ISO>" }).
 *
 * Uso:
 *   GOOGLE_APPLICATION_CREDENTIALS=/caminho/service-account.json \
 *     node scripts/sincronizar-backup.js [caminho/do/backup.json] [--apply]
 *
 * Modos:
 *   (padrão)   dry-run — apenas mostra o que seria feito, sem escrever.
 *   --apply    grava no Firestore.
 *
 * Comportamento:
 *   - Documentos do backup que NÃO existem no Firebase são criados
 *     com o mesmo ID e tipos (Timestamp etc.).
 *   - Documentos existentes recebem APENAS campos ausentes no Firebase
 *     (set com merge). Valores preenchidos nunca são sobrescritos.
 *   - Campos presentes nos dois lados com valores diferentes são listados
 *     como CONFLITO e ignorados.
 *   - Campos que existem no Firebase mas não no backup são preservados.
 *   - Idempotente: rodar várias vezes não duplica nem altera nada.
 *   - Coleções vazias no backup não geram coleção no Firestore
 *     (Firestore não materializa coleções sem documentos).
 *
 * Credencial: variável de ambiente GOOGLE_APPLICATION_CREDENTIALS
 * apontando para o JSON da service account.
 */

import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { existsSync, readFileSync } from "node:fs";

const args = process.argv.slice(2);
const APPLY = args.includes("--apply");
const backupPath =
  args.find((a) => !a.startsWith("--")) ??
  "firebase-backup-2026-12-20/backup_congregacao_2026-12-20.json";
const TAMANHO_LOTE = 400;

function falhar(msg) {
  console.error(`Erro: ${msg}`);
  process.exit(1);
}

const keyPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
if (!keyPath || !existsSync(keyPath)) {
  falhar("GOOGLE_APPLICATION_CREDENTIALS não definida ou arquivo inexistente.");
}
if (!existsSync(backupPath)) {
  falhar(`Backup não encontrado: ${backupPath}`);
}

initializeApp({
  credential: cert(JSON.parse(readFileSync(keyPath, "utf8"))),
});
const db = getFirestore();
const backup = JSON.parse(readFileSync(backupPath, "utf8")).colecoes;
if (!backup || typeof backup !== "object") {
  falhar("Backup inválido: campo 'colecoes' ausente.");
}

/** Converte recursivamente { __tipo: "Timestamp", valor: ISO } em Timestamp. */
function converter(valor, caminho = "") {
  if (Array.isArray(valor)) return valor.map((v, i) => converter(v, `${caminho}[${i}]`));
  if (valor && typeof valor === "object") {
    if (valor.__tipo === "Timestamp" && typeof valor.valor === "string") {
      const d = new Date(valor.valor);
      if (Number.isNaN(d.getTime())) {
        throw new Error(`Timestamp inválido em ${caminho}: "${valor.valor}"`);
      }
      return Timestamp.fromDate(d);
    }
    if (typeof valor.__tipo === "string") {
      throw new Error(`Tipo não suportado em ${caminho}: ${valor.__tipo}`);
    }
    const out = {};
    for (const [k, v] of Object.entries(valor)) out[k] = converter(v, `${caminho}.${k}`);
    return out;
  }
  return valor;
}

/** Normaliza um valor do Firestore para comparação com o backup. */
function normalizarFirestore(v) {
  if (v === null || v === undefined) return v ?? null;
  if (Array.isArray(v)) return v.map(normalizarFirestore);
  if (typeof v === "object") {
    if (typeof v.toDate === "function") return v.toDate().toISOString(); // Timestamp
    if (typeof v.latitude === "number" && typeof v.longitude === "number") {
      return { __geo: [v.latitude, v.longitude] };
    }
    const out = {};
    for (const [k, x] of Object.entries(v)) out[k] = normalizarFirestore(x);
    return out;
  }
  return v;
}

/** Normaliza o valor do backup (Timestamp -> ISO) para comparação. */
function normalizarBackup(v) {
  if (Array.isArray(v)) return v.map(normalizarBackup);
  if (v && typeof v === "object") {
    if (v.__tipo === "Timestamp") return v.valor;
    const out = {};
    for (const [k, x] of Object.entries(v)) out[k] = normalizarBackup(x);
    return out;
  }
  return v;
}

const iguais = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const resumo = {
  colecoesProcessadas: 0,
  colecoesVazias: [],
  docsCriados: 0,
  docsAtualizados: 0,
  docsIguais: 0,
  camposAdicionados: 0,
  conflitos: [],
};
const escritas = []; // {ref, dados, modo: 'set'|'merge'}

for (const [colecao, docs] of Object.entries(backup)) {
  const ids = Object.keys(docs);
  if (ids.length === 0) {
    resumo.colecoesVazias.push(colecao);
    continue;
  }
  resumo.colecoesProcessadas++;
  const colRef = db.collection(colecao);

  // Lê a coleção inteira de uma vez (menor coleção do backup tem <300 docs).
  const snap = await colRef.get();
  const existentes = new Map(snap.docs.map((d) => [d.id, d.data()]));

  {
    const loteIds = ids;

    for (const id of loteIds) {
      const docBackup = converter(docs[id]);
      const noFirebase = existentes.get(id);

      if (!noFirebase) {
        // Documento só existe no backup -> criar
        escritas.push({ colecao, id, dados: docBackup, modo: "set" });
        resumo.docsCriados++;
        continue;
      }

      // Documento existe -> adicionar apenas campos ausentes; detectar conflitos
      const ausentes = {};
      for (const [campo, valorBk] of Object.entries(docBackup)) {
        if (!(campo in noFirebase)) {
          ausentes[campo] = valorBk;
        } else {
          const fbNorm = normalizarFirestore(noFirebase[campo]);
          const bkNorm = normalizarBackup(docs[id][campo]);
          if (!iguais(fbNorm, bkNorm)) {
            resumo.conflitos.push({
              colecao,
              id,
              campo,
              firebase: JSON.stringify(fbNorm)?.slice(0, 120),
              backup: JSON.stringify(bkNorm)?.slice(0, 120),
            });
          }
        }
      }

      if (Object.keys(ausentes).length > 0) {
        escritas.push({ colecao, id, dados: ausentes, modo: "merge" });
        resumo.docsAtualizados++;
        resumo.camposAdicionados += Object.keys(ausentes).length;
      } else {
        resumo.docsIguais++;
      }
    }
  }
}

// ---- Relatório ----
console.log(`\n===== ${APPLY ? "APLICANDO" : "DRY-RUN"} =====`);
console.log(`Backup: ${backupPath}`);
console.log(`Coleções com dados: ${resumo.colecoesProcessadas}`);
if (resumo.colecoesVazias.length) {
  console.log(`Coleções vazias no backup (ignoradas): ${resumo.colecoesVazias.join(", ")}`);
}
console.log(`Documentos a criar:      ${resumo.docsCriados}`);
console.log(`Documentos a mesclar:   ${resumo.docsAtualizados} (+${resumo.camposAdicionados} campos)`);
console.log(`Documentos já iguais:   ${resumo.docsIguais}`);
console.log(`Conflitos de valor:     ${resumo.conflitos.length}`);
for (const c of resumo.conflitos.slice(0, 30)) {
  console.log(`  CONFLITO ${c.colecao}/${c.id}.${c.campo}`);
  console.log(`    firebase: ${c.firebase}`);
  console.log(`    backup:   ${c.backup}`);
}
if (resumo.conflitos.length > 30) {
  console.log(`  ... e mais ${resumo.conflitos.length - 30} conflitos`);
}

if (!APPLY) {
  console.log(`\nDry-run: nada foi gravado. Rode com --apply para aplicar.`);
  process.exit(0);
}

// ---- Aplicar em lotes ----
let gravados = 0;
for (let i = 0; i < escritas.length; i += TAMANHO_LOTE) {
  const lote = escritas.slice(i, i + TAMANHO_LOTE);
  const batch = db.batch();
  for (const e of lote) {
    const ref = db.collection(e.colecao).doc(e.id);
    if (e.modo === "set") batch.set(ref, e.dados);
    else batch.set(ref, e.dados, { merge: true });
  }
  await batch.commit();
  gravados += lote.length;
  process.stdout.write(`\rGravados: ${gravados}/${escritas.length}`);
}
console.log(`\n\nConcluído: ${gravados} documentos gravados (${resumo.docsCriados} criados, ${resumo.docsAtualizados} mesclados).`);
process.exit(0);
