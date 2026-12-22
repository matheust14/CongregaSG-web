import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  type DocumentData,
} from "firebase/firestore";
import { db } from "../firebase";
import type { OradorVisitante } from "../types/oradorVisitante";

export const ORADORES_VISITANTES_COLECAO = "oradores_visitantes";

function docParaVisitante(id: string, data: DocumentData): OradorVisitante {
  return {
    id,
    nome: typeof data.nome === "string" ? data.nome : "",
    congregacao: typeof data.congregacao === "string" ? data.congregacao : "",
    telefone: typeof data.telefone === "string" ? data.telefone : "",
    temasIds: Array.isArray(data.temasIds)
      ? data.temasIds.map(String)
      : [],
    criadoEm: data.criadoEm ?? null,
    atualizadoEm: data.atualizadoEm ?? null,
  };
}

/** Lista oradores visitantes ordenados por nome. */
export async function listarVisitantes(): Promise<OradorVisitante[]> {
  const q = query(
    collection(db, ORADORES_VISITANTES_COLECAO),
    orderBy("nome", "asc"),
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => docParaVisitante(d.id, d.data()));
}

export interface DadosVisitante {
  nome: string;
  congregacao: string;
  telefone: string;
  temasIds: string[];
}

export async function criarVisitante(dados: DadosVisitante): Promise<void> {
  await addDoc(collection(db, ORADORES_VISITANTES_COLECAO), {
    ...dados,
    criadoEm: serverTimestamp(),
    atualizadoEm: serverTimestamp(),
  });
}

/** Edição: atualiza todos os campos e atualizadoEm; criadoEm é preservado. */
export async function atualizarVisitante(
  id: string,
  dados: DadosVisitante,
): Promise<void> {
  await updateDoc(doc(db, ORADORES_VISITANTES_COLECAO, id), {
    ...dados,
    atualizadoEm: serverTimestamp(),
  });
}

export async function excluirVisitante(id: string): Promise<void> {
  await deleteDoc(doc(db, ORADORES_VISITANTES_COLECAO, id));
}
