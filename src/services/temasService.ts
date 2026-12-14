import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  type DocumentData,
  type Unsubscribe,
} from "firebase/firestore";
import { db } from "../firebase";
import type { Tema } from "../types/tema";

export const TEMAS_COLLECTION = "temas_discursos";

/** Cache em memória do último snapshot — a tela abre instantânea. */
let cacheTemas: Tema[] | null = null;

function erroSemConexao(): Error {
  return Object.assign(new Error("Sem conexão"), { code: "unavailable" });
}

function garantirConexao() {
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    throw erroSemConexao();
  }
}

/** Erro lançado quando já existe um tema com o número informado. */
export class TemaExistenteError extends Error {
  constructor() {
    super("Já existe um tema com este número.");
    this.name = "TemaExistenteError";
  }
}

function docParaTema(id: string, data: DocumentData): Tema | null {
  const numero = typeof data.numero === "number" ? data.numero : Number(id);
  if (!Number.isFinite(numero)) return null;
  return {
    numero,
    tema: typeof data.tema === "string" ? data.tema : "",
    bloqueado: data.bloqueado === true,
    atualizadoEm: data.atualizadoEm ?? null,
  };
}

/**
 * Traduz erros do Firestore para mensagens amigáveis em português.
 */
export function mensagemErroFirestore(erro: unknown): string {
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return "Sem conexão com a internet. Verifique sua rede e tente novamente.";
  }
  const code =
    typeof erro === "object" && erro !== null && "code" in erro
      ? String((erro as { code: unknown }).code)
      : "";

  if (code === "permission-denied") {
    return "Você não tem permissão para acessar os temas. Tente sair e entrar novamente.";
  }
  if (
    code === "unavailable" ||
    code === "deadline-exceeded" ||
    code === "failed-precondition" ||
    code === "aborted"
  ) {
    return "Falha de conexão com o servidor. Verifique sua internet e tente novamente.";
  }
  return "Ocorreu um erro inesperado. Tente novamente.";
}

/**
 * Assina a coleção "temas_discursos" em tempo real, ordenada por numero asc.
 * O ID do documento é string — por isso a ordenação é sempre pelo campo numero.
 */
export function assinarTemas(
  onDados: (temas: Tema[]) => void,
  onErro: (erro: unknown) => void,
): Unsubscribe {
  // Emite o cache imediatamente; o snapshot em tempo real corrige em seguida.
  if (cacheTemas) onDados(cacheTemas);

  const q = query(
    collection(db, TEMAS_COLLECTION),
    orderBy("numero", "asc"),
  );
  return onSnapshot(
    q,
    (snap) => {
      const lista = snap.docs
        .map((d) => docParaTema(d.id, d.data()))
        .filter((t): t is Tema => t !== null);
      cacheTemas = lista;
      onDados(lista);
    },
    onErro,
  );
}

async function temaExiste(numero: number): Promise<boolean> {
  const snap = await getDoc(doc(db, TEMAS_COLLECTION, String(numero)));
  return snap.exists();
}

/**
 * Cria um novo tema. Verifica a existência antes para não sobrescrever.
 * Lança TemaExistenteError se o número já estiver em uso.
 */
export async function criarTema(numero: number, tema: string): Promise<void> {
  garantirConexao();
  if (await temaExiste(numero)) throw new TemaExistenteError();
  await setDoc(doc(db, TEMAS_COLLECTION, String(numero)), {
    numero,
    tema,
    bloqueado: false,
    atualizadoEm: serverTimestamp(),
  });
}

/** Edita apenas o texto do tema. O número é o ID e não pode mudar. */
export async function editarTema(numero: number, tema: string): Promise<void> {
  garantirConexao();
  await updateDoc(doc(db, TEMAS_COLLECTION, String(numero)), {
    tema,
    atualizadoEm: serverTimestamp(),
  });
}

/** Alterna bloqueado do tema e atualiza atualizadoEm. */
export async function alternarBloqueio(tema: Tema): Promise<void> {
  garantirConexao();
  await updateDoc(doc(db, TEMAS_COLLECTION, String(tema.numero)), {
    bloqueado: !tema.bloqueado,
    atualizadoEm: serverTimestamp(),
  });
}

/** Exclui o tema pelo número (ID do documento). */
export async function excluirTema(numero: number): Promise<void> {
  garantirConexao();
  await deleteDoc(doc(db, TEMAS_COLLECTION, String(numero)));
}

/** Restaura um tema excluído (usado pelo "Desfazer"), revertendo ao estado original. */
export async function restaurarTema(tema: Tema): Promise<void> {
  garantirConexao();
  await setDoc(doc(db, TEMAS_COLLECTION, String(tema.numero)), {
    numero: tema.numero,
    tema: tema.tema,
    bloqueado: tema.bloqueado,
    atualizadoEm: tema.atualizadoEm ?? serverTimestamp(),
  });
}
