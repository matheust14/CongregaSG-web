import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
  type DocumentData,
} from "firebase/firestore";
import { db } from "../firebase";
import type { OradorLocal } from "../types/oradorLocal";

export const ORADORES_COLECAO = "oradores_locais";

function docParaOrador(id: string, data: DocumentData): OradorLocal {
  return {
    id,
    publicadorId: typeof data.publicadorId === "string" ? data.publicadorId : "",
    nome: typeof data.nome === "string" ? data.nome : "",
    temasIds: Array.isArray(data.temasIds)
      ? data.temasIds.map(String)
      : [],
    criadoEm: data.criadoEm ?? null,
    atualizadoEm: data.atualizadoEm ?? null,
  };
}

/** Lista oradores locais ordenados por nome. */
export async function listarOradores(): Promise<OradorLocal[]> {
  const q = query(
    collection(db, ORADORES_COLECAO),
    orderBy("nome", "asc"),
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => docParaOrador(d.id, d.data()));
}

/** Retorna o orador local vinculado a um publicadorId, ou null. */
export async function buscarOradorPorPublicadorId(
  publicadorId: string,
): Promise<OradorLocal | null> {
  const q = query(
    collection(db, ORADORES_COLECAO),
    where("publicadorId", "==", publicadorId),
    limit(1),
  );
  const snap = await getDocs(q);
  const d = snap.docs[0];
  return d ? docParaOrador(d.id, d.data()) : null;
}

/** true se já existe outro orador local com o mesmo publicadorId. */
export async function publicadorJaCadastrado(
  publicadorId: string,
  ignorarId?: string,
): Promise<boolean> {
  const q = query(
    collection(db, ORADORES_COLECAO),
    where("publicadorId", "==", publicadorId),
    limit(10),
  );
  const snap = await getDocs(q);
  return snap.docs.some((d) => d.id !== ignorarId);
}

export async function criarOrador(dados: {
  publicadorId: string;
  nome: string;
  temasIds: string[];
}): Promise<void> {
  await addDoc(collection(db, ORADORES_COLECAO), {
    ...dados,
    criadoEm: serverTimestamp(),
    atualizadoEm: serverTimestamp(),
  });
}

/** Edição: apenas temasIds e atualizadoEm (o irmão não pode mudar). */
export async function atualizarTemasOrador(
  id: string,
  temasIds: string[],
): Promise<void> {
  await updateDoc(doc(db, ORADORES_COLECAO, id), {
    temasIds,
    atualizadoEm: serverTimestamp(),
  });
}

export async function excluirOrador(id: string): Promise<void> {
  await deleteDoc(doc(db, ORADORES_COLECAO, id));
}
