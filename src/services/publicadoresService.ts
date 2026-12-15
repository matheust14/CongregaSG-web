import { collection, getDocs } from "firebase/firestore";
import { db } from "../firebase";
import {
  ehMasculino,
  publicadorElegivel,
  type Publicador,
} from "../types/publicador";

/** Lista todos os publicadores (somente leitura). */
export async function listarPublicadores(): Promise<Publicador[]> {
  const snap = await getDocs(collection(db, "publicadores"));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Publicador);
}

/** Publicadores elegíveis: masculino + critérios de elegibilidade, por nome. */
export async function listarPublicadoresElegiveis(): Promise<Publicador[]> {
  const todos = await listarPublicadores();
  return todos
    .filter((p) => ehMasculino(p) && publicadorElegivel(p))
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}
