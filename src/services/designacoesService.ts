import {
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
  type DocumentData,
  type Unsubscribe,
} from "firebase/firestore";
import { db } from "../firebase";
import type { Designacao } from "../types/designacao";

export const DESIGNACOES_COLLECTION = "designacoes";

function docParaDesignacao(id: string, data: DocumentData): Designacao | null {
  const tipo =
    (typeof data.tipo === "string" && data.tipo) ||
    (typeof data.designacao === "string" && data.designacao) ||
    (typeof data.titulo === "string" && data.titulo) ||
    (typeof data.nome === "string" && data.nome) ||
    "Designação";
  return {
    ...data,
    id,
    tipo,
    data: data.data ?? null,
    status: typeof data.status === "string" ? data.status : "pendente",
  } as Designacao;
}

/**
 * Assina as designações do publicador em tempo real,
 * ordenadas por data asc.
 */
export function assinarDesignacoes(
  publicadorId: string,
  onDados: (designacoes: Designacao[]) => void,
  onErro: (erro: unknown) => void,
): Unsubscribe {
  const q = query(
    collection(db, DESIGNACOES_COLLECTION),
    where("publicadorId", "==", publicadorId),
    orderBy("data", "asc"),
  );
  return onSnapshot(
    q,
    (snap) =>
      onDados(
        snap.docs
          .map((d) => docParaDesignacao(d.id, d.data()))
          .filter((d): d is Designacao => d !== null),
      ),
    onErro,
  );
}

/** Registra aceite ou recusa da designação. */
export async function responderDesignacao(
  id: string,
  status: "aceito" | "recusado",
): Promise<void> {
  await updateDoc(doc(db, DESIGNACOES_COLLECTION, id), {
    status,
    respondidoEm: serverTimestamp(),
  });
}
