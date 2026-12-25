#!/usr/bin/env node
/**
 * Comparação somente-leitura: backup JSON x Firestore atual.
 * Uso:
 *   GOOGLE_APPLICATION_CREDENTIALS=... node scripts/comparar-backup-firestore.js [colecao ...]
 */
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { existsSync, readFileSync } from "node:fs";

const keyPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
const backupPath = process.argv.find((a) => a.endsWith(".json") && !a.startsWith("--"))
  ?? "firebase-backup-2026-12-20/backup_congregacao_2026-12-20.json";
const filtro = process.argv.slice(2).filter((a) => !a.endsWith(".json"));

if (!keyPath || !existsSync(keyPath)) {
  console.error("GOOGLE_APPLICATION_CREDENTIALS ausente/inválida.");
  process.exit(1);
}
initializeApp({ credential: cert(JSON.parse(readFileSync(keyPath, "utf8"))) });
const db = getFirestore();
const backup = JSON.parse(readFileSync(backupPath, "utf8")).colecoes;

const alvos = filtro.length
  ? filtro
  : ["oradores_locais", "oradores_visitantes", "temas_discursos", "publicadores", "usuarios"];

for (const nome of alvos) {
  const bDocs = backup[nome] ?? {};
  const bIds = new Set(Object.keys(bDocs));
  const snap = await db.collection(nome).get();
  const fIds = new Set(snap.docs.map((d) => d.id));

  const soBackup = [...bIds].filter((id) => !fIds.has(id));
  const soFirebase = [...fIds].filter((id) => !bIds.has(id));
  const comuns = [...bIds].filter((id) => fIds.has(id));

  // diffs de campos nos docs comuns (compara chaves presentes)
  let diffs = [];
  for (const id of comuns.slice(0, 500)) {
    const bd = bDocs[id];
    const fd = snap.docs.find((d) => d.id === id).data();
    const bk = new Set(Object.keys(bd));
    const fk = new Set(Object.keys(fd));
    const faltaNoFb = [...bk].filter((k) => !fk.has(k));
    const faltaNoBk = [...fk].filter((k) => !bk.has(k));
    if (faltaNoFb.length || faltaNoBk.length) {
      diffs.push({ id, faltaNoFb, faltaNoBk });
    }
  }

  console.log(`\n=== ${nome} ===`);
  console.log(`backup: ${bIds.size} | firebase: ${fIds.size} | comuns: ${comuns.length}`);
  console.log(`só no backup: ${soBackup.length}${soBackup.length <= 10 ? " -> " + soBackup.join(", ") : ""}`);
  console.log(`só no firebase: ${soFirebase.length}${soFirebase.length <= 10 ? " -> " + soFirebase.join(", ") : ""}`);
  console.log(`docs com diferença de campos: ${diffs.length}`);
  for (const d of diffs.slice(0, 5)) {
    console.log(`  ${d.id}: faltaNoFirebase=[${d.faltaNoFb}] faltaNoBackup=[${d.faltaNoBk}]`);
  }
}
