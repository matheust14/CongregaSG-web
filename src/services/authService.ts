import {
  signInWithEmailAndPassword,
  signOut,
  type User,
} from "firebase/auth";
import { doc, getDoc, serverTimestamp, updateDoc } from "firebase/firestore";
import { auth, db } from "../firebase";
import {
  MSG_ACESSO_NEGADO,
  USUARIOS_COLLECTION,
  normalizarEmail,
  validarAcessoUsuario,
} from "./usuarioAccess";

export {
  MSG_ACESSO_NEGADO,
  USUARIOS_COLLECTION,
  normalizarEmail,
  validarAcessoUsuario,
};

const AUTH_ERRORS: Record<string, string> = {
  "auth/email-already-in-use": "Este e-mail já está cadastrado.",
  "auth/weak-password": "A senha deve ter pelo menos 8 caracteres.",
  "auth/invalid-email": "E-mail inválido.",
  "auth/invalid-credential": "E-mail ou senha incorretos.",
  "auth/wrong-password": "E-mail ou senha incorretos.",
  "auth/user-not-found": "E-mail ou senha incorretos.",
  "auth/invalid-login-credentials": "E-mail ou senha incorretos.",
  "auth/user-disabled": "Esta conta foi desativada.",
  "auth/too-many-requests": "Muitas tentativas. Tente novamente em alguns minutos.",
  "auth/network-request-failed": "Sem conexão. Verifique sua internet.",
  "auth/operation-not-allowed":
    "Este método de login não está habilitado. Verifique a configuração do Firebase.",
  "auth/unauthorized-domain":
    "Este domínio não está autorizado no Firebase. Adicione-o em Authentication > Settings > Authorized domains.",
  "auth/invalid-api-key":
    "Configuração do Firebase ausente ou inválida. Verifique as variáveis de ambiente.",
  "permission-denied": "Permissão negada. Verifique as regras do Firestore.",
};

/**
 * Traduz erros do Firebase Auth para português.
 * Para erros sem código mapeado, retorna a mensagem original do erro.
 */
export function translateAuthError(error: unknown): string | null {
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String((error as { code: unknown }).code)
      : "";

  if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") {
    return null;
  }

  if (code in AUTH_ERRORS) return AUTH_ERRORS[code];

  if (error instanceof Error && error.message) return error.message;
  return "Ocorreu um erro inesperado. Tente novamente.";
}

/**
 * Login do SPA: autentica no Firebase Auth e valida as regras de acesso
 * no documento "usuarios/{emailNormalizado}".
 *
 * Se qualquer regra falhar: executa signOut e lança erro com a mensagem padrão.
 * Em caso de sucesso, atualiza apenas "ultimoAcesso" (falha de permissão
 * nesse update não bloqueia o login).
 */
export async function login(email: string, senha: string): Promise<User> {
  const emailNorm = normalizarEmail(email);

  const cred = await signInWithEmailAndPassword(auth, emailNorm, senha);

  const ref = doc(db, USUARIOS_COLLECTION, emailNorm);
  const snap = await getDoc(ref);

  if (!snap.exists() || !validarAcessoUsuario(snap.data())) {
    await signOut(auth);
    throw new Error(MSG_ACESSO_NEGADO);
  }

  try {
    await updateDoc(ref, { ultimoAcesso: serverTimestamp() });
  } catch (e) {
    console.error("Falha ao atualizar ultimoAcesso:", e);
  }

  return cred.user;
}
