import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  sendPasswordResetEmail,
  updateProfile,
  GoogleAuthProvider,
  type User,
} from "firebase/auth";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { auth, db } from "../lib/firebase";

export type Role = "admin" | "membro";

export interface UserProfile {
  uid: string;
  nome: string;
  email: string;
  role: Role;
  ativo: boolean;
  criadoEm?: unknown;
}

const AUTH_ERRORS: Record<string, string> = {
  "auth/email-already-in-use": "Este e-mail já está cadastrado.",
  "auth/weak-password": "A senha deve ter pelo menos 8 caracteres.",
  "auth/invalid-email": "E-mail inválido.",
  "auth/invalid-credential": "E-mail ou senha incorretos.",
  "auth/wrong-password": "E-mail ou senha incorretos.",
  "auth/user-not-found": "E-mail ou senha incorretos.",
  "auth/invalid-login-credentials": "E-mail ou senha incorretos.",
  "auth/user-disabled": "Esta conta foi desativada.",
  "auth/too-many-requests": "Muitas tentativas. Tente novamente mais tarde.",
  "auth/network-request-failed": "Falha de conexão. Verifique sua internet.",
  "auth/operation-not-allowed":
    "Este método de login não está habilitado. Verifique a configuração do Firebase.",
  "auth/account-exists-with-different-credential":
    "Já existe uma conta com este e-mail usando outro método de login.",
  "auth/invalid-api-key":
    "Configuração do Firebase ausente ou inválida. Preencha o arquivo .env com as credenciais do projeto.",
  "auth/popup-blocked":
    "O popup foi bloqueado pelo navegador. Libere os pop-ups para este site e tente novamente.",
  "auth/unauthorized-domain":
    "Este domínio não está autorizado no Firebase. Adicione-o em Authentication > Settings > Authorized domains.",
  "permission-denied": "Permissão negada. Verifique as regras do Firestore.",
};

/**
 * Traduz erros do Firebase para português.
 * Retorna null para erros que devem ser ignorados silenciosamente
 * (ex.: usuário fechou o popup do Google).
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

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const snap = await getDoc(doc(db, "users", uid));
  if (!snap.exists()) return null;
  return { uid: snap.id, ...(snap.data() as Omit<UserProfile, "uid">) };
}

async function createUserDoc(user: User, nome: string): Promise<void> {
  await setDoc(doc(db, "users", user.uid), {
    nome,
    email: user.email ?? "",
    role: "membro",
    ativo: true,
    criadoEm: serverTimestamp(),
  });
}

/** Cria o documento users/{uid} se ainda não existir (usado no login com Google). */
export async function ensureUserProfile(user: User): Promise<void> {
  const existing = await getUserProfile(user.uid);
  if (existing) return;

  const nome =
    user.displayName?.trim() ||
    user.email?.split("@")[0] ||
    "Membro";

  await createUserDoc(user, nome);
}

export async function registerWithEmail(
  nome: string,
  email: string,
  senha: string,
): Promise<User> {
  const cred = await createUserWithEmailAndPassword(auth, email, senha);
  await updateProfile(cred.user, { displayName: nome });
  await createUserDoc(cred.user, nome);
  return cred.user;
}

export async function signInWithEmail(email: string, senha: string): Promise<User> {
  const cred = await signInWithEmailAndPassword(auth, email, senha);
  return cred.user;
}

export async function sendPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email);
}

export async function signInWithGoogle(): Promise<User> {
  const provider = new GoogleAuthProvider();
  const cred = await signInWithPopup(auth, provider);
  await ensureUserProfile(cred.user);
  return cred.user;
}

export async function listUsers(): Promise<UserProfile[]> {
  const snap = await getDocs(collection(db, "users"));
  return snap.docs.map(
    (d) => ({ uid: d.id, ...(d.data() as Omit<UserProfile, "uid">) }) as UserProfile,
  );
}

export async function updateUserRole(uid: string, role: Role): Promise<void> {
  await updateDoc(doc(db, "users", uid), { role });
}

export async function setUserAtivo(uid: string, ativo: boolean): Promise<void> {
  await updateDoc(doc(db, "users", uid), { ativo });
}
