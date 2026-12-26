import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
  type Unsubscribe,
} from "firebase/firestore";
import { db } from "../firebase";
import { mensagemErroFirestore } from "./temasService";
import { faixaDoMes } from "../utils/designacao";
import {
  COL_INTERCAMBIO,
  normalizarDesignacaoIntercambio,
} from "../utils/intercambio";
import type { AusenciaPeriodo, DocConflito } from "../utils/designacao";
import type { Intercambio } from "../types/intercambio";

export { mensagemErroFirestore };

export const COL_PROGRAMACAO = "programacao_discursos";
export const COL_PROGRAMACAO_LS = "programacao_discursos_ls";
export const COL_INTERCAMBIO_LS = "programacao_intercambio_ls";
export const COL_AUSENCIAS = "ausencias";
export const COL_USUARIOS = "usuarios";

const TAMANHO_LOTE = 400;

/* ---------- Conversores ---------- */

function docParaIntercambio(id: string, d: DocumentData): Intercambio {
  return normalizarDesignacaoIntercambio(id, d);
}

function docParaAusencia(d: DocumentData): AusenciaPeriodo {
  const toDate = (ts: unknown): Date | null =>
    ts && typeof (ts as { toDate?: unknown }).toDate === "function"
      ? (ts as { toDate: () => Date }).toDate()
      : null;
  return {
    publicadorId: typeof d.publicadorId === "string" ? d.publicadorId : "",
    inicio: toDate(d.inicio),
    fim: toDate(d.fim),
  };
}

/* ---------- Listeners em tempo real ---------- */

/** Assina programacao_intercambio em tempo real. */
export function assinarIntercambios(
  onDados: (lista: Intercambio[]) => void,
  onErro: (erro: unknown) => void,
): Unsubscribe {
  return onSnapshot(
    collection(db, COL_INTERCAMBIO),
    (snap) =>
      onDados(
        snap.docs
          .map((d) => docParaIntercambio(d.id, d.data()))
          .sort((a, b) => a.dataRaw.localeCompare(b.dataRaw)),
      ),
    onErro,
  );
}

/** Assina programacao_discursos (fonte de conflito "discurso local"). */
export function assinarDiscussoesConflito(
  onDados: (lista: DocConflito[]) => void,
  onErro: (erro: unknown) => void,
): Unsubscribe {
  return onSnapshot(
    collection(db, COL_PROGRAMACAO),
    (snap) => onDados(snap.docs.map((d) => d.data() as DocConflito)),
    onErro,
  );
}

export interface FontesIntercambioSnap {
  intercambiosLs: DocConflito[];
  discursosLs: DocConflito[];
  ausencias: AusenciaPeriodo[];
}

/**
 * Assina programacao_intercambio_ls, programacao_discursos_ls e
 * ausencias. Coleções inexistentes/vazias retornam snapshot vazio.
 */
export function assinarFontesIntercambio(
  onDados: (fontes: FontesIntercambioSnap) => void,
  onErro: (erro: unknown) => void,
): Unsubscribe {
  const estado: FontesIntercambioSnap = {
    intercambiosLs: [],
    discursosLs: [],
    ausencias: [],
  };
  let pendentes = 3;
  const emitir = () => {
    pendentes -= 1;
    if (pendentes === 0) onDados(estado);
  };
  const subs: Unsubscribe[] = [
    onSnapshot(
      collection(db, COL_INTERCAMBIO_LS),
      (snap) => {
        estado.intercambiosLs = snap.docs.map((d) => d.data() as DocConflito);
        emitir();
      },
      onErro,
    ),
    onSnapshot(
      collection(db, COL_PROGRAMACAO_LS),
      (snap) => {
        estado.discursosLs = snap.docs.map((d) => d.data() as DocConflito);
        emitir();
      },
      onErro,
    ),
    onSnapshot(
      collection(db, COL_AUSENCIAS),
      (snap) => {
        estado.ausencias = snap.docs.map((d) => docParaAusencia(d.data()));
        emitir();
      },
      onErro,
    ),
  ];
  return () => subs.forEach((u) => u());
}

/** Mapa publicadorId -> pushToken dos usuários (auxiliar). */
export function assinarTokensPush(
  onDados: (tokens: Map<string, string>) => void,
  onErro: (erro: unknown) => void,
): Unsubscribe {
  return onSnapshot(
    collection(db, COL_USUARIOS),
    (snap) => {
      const mapa = new Map<string, string>();
      for (const d of snap.docs) {
        const data = d.data();
        const pub = typeof data.publicadorId === "string" ? data.publicadorId : "";
        const token = typeof data.pushToken === "string" ? data.pushToken : "";
        if (pub && token) mapa.set(pub, token);
      }
      onDados(mapa);
    },
    onErro,
  );
}

/* ---------- Escrita ---------- */

export interface DadosIntercambio {
  dataExibicao: string;
  dataRaw: string;
  dataExpiracao: string;
  oradorId: string;
  oradorNome: string;
  temaNumero: number | null;
  temaTitulo: string;
  temaId: string;
  congregacao: string;
  horario: string;
  detalhes: string;
}

/**
 * Cria ou atualiza um intercâmbio.
 * - Criação: status "pendente", concluido false.
 * - Edição: mantém o ID; status volta para "pendente", concluido false
 *   e guarda o status original em statusAnterior (referência).
 */
export async function salvarIntercambio(
  dados: DadosIntercambio,
  editando: Intercambio | null,
): Promise<string> {
  if (editando) {
    const ref = doc(db, COL_INTERCAMBIO, editando.id);
    await updateDoc(ref, {
      ...dados,
      status: "pendente",
      statusAnterior: editando.status,
      concluido: false,
      atualizadoEm: serverTimestamp(),
    });
    return ref.id;
  }
  const ref = await addDoc(collection(db, COL_INTERCAMBIO), {
    ...dados,
    status: "pendente",
    concluido: false,
    criadoEm: serverTimestamp(),
    atualizadoEm: serverTimestamp(),
    colecao: COL_INTERCAMBIO,
  });
  return ref.id;
}

export async function excluirIntercambio(id: string): Promise<void> {
  await deleteDoc(doc(db, COL_INTERCAMBIO, id));
}

/**
 * Limpeza mensal: exclui TODOS os intercâmbios do mês (AAAA-MM),
 * localizados por dataRaw. Retorna a quantidade excluída.
 */
export async function limparMesIntercambio(mesAno: string): Promise<number> {
  const { inicio, fim } = faixaDoMes(mesAno);
  const q = query(
    collection(db, COL_INTERCAMBIO),
    where("dataRaw", ">=", inicio),
    where("dataRaw", "<=", fim),
    orderBy("dataRaw", "asc"),
  );
  const snap = await getDocs(q);
  const refs = snap.docs.map((d) => d.ref);
  for (let i = 0; i < refs.length; i += TAMANHO_LOTE) {
    const batch = writeBatch(db);
    refs.slice(i, i + TAMANHO_LOTE).forEach((r) => batch.delete(r));
    await batch.commit();
  }
  return refs.length;
}
