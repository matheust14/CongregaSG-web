#!/usr/bin/env node
/**
 * Diagnóstico somente-leitura do Firestore do projeto congregasg-web.
 * Lista coleções raiz e uma amostra de campos de cada uma.
 *
 * Uso:
 *   GOOGLE_APPLICATION_CREDENTIALS=caminho/para/service-account.json \
 *     node scripts/diagnostico-firestore.js [--detalhes]
 *
 * - --detalhes: mostra também 1 documento de exemplo por coleção (campos/tipos).
 */

import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { existsSync, readFileSync } from "node:fs";

const keyPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
if (!keyPath || !existsSync(keyPath)) {
  console.error(
    "Erro: GOOGLE_APPLICATION_CREDENTIALS não definida ou arquivo inexistente.",
  );
  process.exit(1);
}

initializeApp({
  credential: cert(JSON.parse(readFileSync(keyPath, "utf8"))),
});
const db = getFirestore();

const detalhar = process.argv.includes("--detalhes");

function tipoDe(v) {
  if (v === null) return "null";
  if (Array.isArray(v)) return `array[${v.length}]`;
  if (typeof v === "object") {
    const t = v.constructor?.name;
    if (t === "Timestamp") return "Timestamp";
    if (t === "GeoPoint") return "GeoPoint";
    if (t === "DocumentReference") return `ref(${v.path})`;
    if (t === "Bytes") return "Bytes";
    return "map";
  }
  return typeof v;
}

const cols = await db.listCollections();
console.log(`Coleções raiz encontradas: ${cols.length}\n`);

for (const col of cols) {
  const snap = await col.limit(3).get();
  const total = await col.count().get();
  console.log(`== ${col.id}  (~${total.data().count} docs)`);
  if (detalhar && snap.docs.length > 0) {
    const d = snap.docs[0];
    const campos = Object.entries(d.data()).map(
      ([k, v]) => `   ${k}: ${tipoDe(v)}`,
    );
    console.log(`   doc exemplo "${d.id}":`);
    console.log(campos.join("\n") || "   (vazio)");
  } else {
    console.log(`   ids: ${snap.docs.map((d) => d.id).join(", ") || "(vazio)"}`);
  }
  console.log();
}
