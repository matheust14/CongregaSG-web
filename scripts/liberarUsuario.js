#!/usr/bin/env node
/**
 * Libera um usuário para login no site Congregação Sul Guará.
 *
 * Uso:
 *   node scripts/liberarUsuario.js <email> [publicadorId] [nome]
 *
 * Exemplo:
 *   node scripts/liberarUsuario.js membro@gmail.com pub-123 "João Silva"
 *
 * Pré-requisito: variável de ambiente GOOGLE_APPLICATION_CREDENTIALS
 * apontando para o JSON da service account do projeto congregasg-web.
 *
 * O script NÃO cria o usuário no Authentication — apenas libera o
 * documento em "usuarios/{email}" para o login do SPA.
 */

import { initializeApp, cert } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { existsSync, readFileSync } from "node:fs";

const USO =
  "Uso: node scripts/liberarUsuario.js <email> [publicadorId] [nome]";

function falhar(mensagem) {
  console.error(`Erro: ${mensagem}`);
  process.exit(1);
}

function tipoDoValor(valor) {
  if (valor instanceof Timestamp) return "timestamp";
  if (Array.isArray(valor)) return "array";
  if (valor === null) return "null";
  return typeof valor;
}

async function main() {
  const [, , argEmail, argPublicadorId, ...restoNome] = process.argv;

  if (!argEmail) {
    console.error(USO);
    process.exit(1);
  }

  // 2. Normalizar e-mail: trim + minúsculo
  const email = argEmail.trim().toLowerCase();
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!EMAIL_RE.test(email)) {
    falhar(`E-mail inválido: "${argEmail}"`);
  }

  const publicadorId = (argPublicadorId ?? "").trim() || "pub-teste";
  const nome = restoNome.join(" ").trim();

  // 3. Inicializar firebase-admin com a service account do env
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

  const auth = getAuth();
  const db = getFirestore();
  const ref = db.collection("usuarios").doc(email);

  // 4. Verificar se o e-mail existe no Firebase Authentication
  try {
    await auth.getUserByEmail(email);
  } catch (e) {
    if (e.code === "auth/user-not-found") {
      falhar(
        `O e-mail ${email} não existe no Firebase Authentication. ` +
          "Crie o usuário no app ou no console antes de liberar.",
      );
    }
    if (e.code === "auth/invalid-email") {
      falhar(`E-mail inválido para o Firebase Auth: ${email}`);
    }
    throw e;
  }

  // 5. Criar/atualizar (merge) o documento em "usuarios"
  const snap = await ref.get();
  const agora = Timestamp.now();

  const dados = {
    email,
    nome,
    status: "aprovado",
    lgpdAgreed: true,
    primeiroAcesso: false,
    publicadorId,
    dataAprovacao: agora,
    ...(snap.exists ? {} : { criadoEm: agora }),
  };

  await ref.set(dados, { merge: true });

  // 6. Ler de volta e imprimir campos + tipos
  const final = await ref.get();
  const data = final.data() ?? {};

  console.log(`\nUsuário liberado: ${email}`);
  console.log(`Ação: ${snap.exists ? "atualizado" : "criado"}\n`);
  console.log("Campos do documento:");
  for (const [chave, valor] of Object.entries(data).sort()) {
    console.log(`  ${chave}: ${JSON.stringify(valor)} (${tipoDoValor(valor)})`);
  }

  // Confirmação das regras de login do SPA
  const ok =
    data.status === "aprovado" &&
    data.lgpdAgreed === true &&
    data.primeiroAcesso === false &&
    typeof data.publicadorId === "string" &&
    data.publicadorId.trim().length > 0;

  console.log(
    ok
      ? "\nLogin liberado: o documento atende às 5 regras do SPA."
      : "\nATENÇÃO: o documento NÃO atende às regras de login do SPA.",
  );
}

main().catch((e) => {
  if (e.code === "app/invalid-credential" || /Unable to detect a Project Id/.test(e.message)) {
    falhar("Credencial inválida ou projeto não identificado na chave.");
  }
  if (e.code === "PERMISSION_DENIED" || /Missing or insufficient permissions/.test(e.message)) {
    falhar(
      "Permissão negada: a service account não tem acesso ao Firestore/Auth do projeto congregasg-web.",
    );
  }
  falhar(e.message || String(e));
});
