import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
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
import type {
  Ausencia,
  Designacao,
  HistoricoDiscurso,
  ReuniaoInfo,
  StatusDesignacao,
  TipoOrador,
} from "../types/designacao";
import type { AusenciaPeriodo, DocConflito } from "../utils/designacao";

export { mensagemErroFirestore };

export const COL_PROGRAMACAO = "programacao_discursos";
export const COL_PROGRAMACAO_LS = "programacao_discursos_ls";
export const COL_INTERCAMBIO = "programacao_intercambio";
export const COL_INTERCAMBIO_LS = "programacao_intercambio_ls";
export const COL_HISTORICO = "historico_discursos";
export const COL_AUSENCIAS = "ausencias";
export const COL_CONFIGURACOES = "configuracoes";

const TAMANHO_LOTE = 400;

/* ---------- Conversores ---------- */

function docParaDesignacao(id: string, d: DocumentData): Designacao {
  return {
    id,
    dataExibicao: typeof d.dataExibicao === "string" ? d.dataExibicao : "",
    dataRaw: typeof d.dataRaw === "string" ? d.dataRaw : "",
    dataExpiracao:
      typeof d.dataExpiracao === "string" ? d.dataExpiracao : "",
    tipoOrador: d.tipoOrador === "visitante" ? "visitante" : "local",
    oradorId: typeof d.oradorId === "string" ? d.oradorId : "",
    oradorNome: typeof d.oradorNome === "string" ? d.oradorNome : "",
    temaNumero: typeof d.temaNumero === "number" ? d.temaNumero : null,
    temaTitulo: typeof d.temaTitulo === "string" ? d.temaTitulo : "",
    temaId: typeof d.temaId === "string" ? d.temaId : "",
    congregacao: typeof d.congregacao === "string" ? d.congregacao : "",
    status:
      d.status === "aceito" || d.status === "recusado"
        ? (d.status as StatusDesignacao)
        : "pendente",
    concluido: d.concluido === true,
    criadoEm: d.criadoEm ?? null,
    atualizadoEm: d.atualizadoEm ?? null,
    colecao: typeof d.colecao === "string" ? d.colecao : COL_PROGRAMACAO,
  };
}

function docParaHistorico(id: string, d: DocumentData): HistoricoDiscurso {
  return {
    oradorNome: typeof d.oradorNome === "string" ? d.oradorNome : "",
    oradorId: typeof d.oradorId === "string" ? d.oradorId : "",
    dataRaw: typeof d.dataRaw === "string" ? d.dataRaw : id,
    dataExibicao: typeof d.dataExibicao === "string" ? d.dataExibicao : "",
    temaNumero: typeof d.temaNumero === "number" ? d.temaNumero : null,
    temaTitulo: typeof d.temaTitulo === "string" ? d.temaTitulo : "",
    temaId: typeof d.temaId === "string" ? d.temaId : "",
    tipoOrador: d.tipoOrador === "visitante" ? "visitante" : "local",
    congregacao: typeof d.congregacao === "string" ? d.congregacao : "",
    atualizadoEm: d.atualizadoEm ?? null,
  };
}

function docParaAusencia(id: string, d: DocumentData): Ausencia {
  return {
    id,
    publicadorId: typeof d.publicadorId === "string" ? d.publicadorId : "",
    inicio: d.inicio ?? null,
    fim: d.fim ?? null,
  };
}

/* ---------- Listeners em tempo real ---------- */

/** Assina programacao_discursos em tempo real. Retorna unsubscribe. */
export function assinarDesignacoes(
  onDados: (lista: Designacao[]) => void,
  onErro: (erro: unknown) => void,
): Unsubscribe {
  return onSnapshot(
    collection(db, COL_PROGRAMACAO),
    (snap) =>
      onDados(
        snap.docs
          .map((d) => docParaDesignacao(d.id, d.data()))
          .sort((a, b) => a.dataRaw.localeCompare(b.dataRaw)),
      ),
    onErro,
  );
}

/** Assina historico_discursos em tempo real. */
export function assinarHistorico(
  onDados: (lista: HistoricoDiscurso[]) => void,
  onErro: (erro: unknown) => void,
): Unsubscribe {
  return onSnapshot(
    collection(db, COL_HISTORICO),
    (snap) =>
      onDados(snap.docs.map((d) => docParaHistorico(d.id, d.data()))),
    onErro,
  );
}

export interface FontesExternas {
  intercambios: DocConflito[];
  programacaoLs: DocConflito[];
  ausencias: AusenciaPeriodo[];
}

/** Timestamp do Firestore -> Date local (ou null). */
function dataLocalOuNula(ts: unknown): Date | null {
  if (ts && typeof (ts as { toDate?: unknown }).toDate === "function") {
    return (ts as { toDate: () => Date }).toDate();
  }
  return null;
}

/**
 * Assina as fontes externas de conflito:
 * programacao_intercambio, programacao_intercambio_ls,
 * programacao_discursos_ls e ausencias. Coleções inexistentes/vazias
 * retornam snapshot vazio sem erro.
 */
export function assinarFontesConflito(
  onDados: (fontes: FontesExternas) => void,
  onErro: (erro: unknown) => void,
): Unsubscribe {
  const estado: FontesExternas = {
    intercambios: [],
    programacaoLs: [],
    ausencias: [],
  };
  let pendentes = 4;

  const emitir = () => {
    pendentes -= 1;
    if (pendentes === 0) onDados(estado);
  };

  const subs: Unsubscribe[] = [
    onSnapshot(
      collection(db, COL_INTERCAMBIO),
      (snap) => {
        estado.intercambios = snap.docs.map((d) => d.data() as DocConflito);
        emitir();
      },
      onErro,
    ),
    onSnapshot(
      collection(db, COL_INTERCAMBIO_LS),
      (snap) => {
        estado.intercambios.push(...snap.docs.map((d) => d.data() as DocConflito));
        emitir();
      },
      onErro,
    ),
    onSnapshot(
      collection(db, COL_PROGRAMACAO_LS),
      (snap) => {
        estado.programacaoLs = snap.docs.map((d) => d.data() as DocConflito);
        emitir();
      },
      onErro,
    ),
    onSnapshot(
      collection(db, COL_AUSENCIAS),
      (snap) => {
        estado.ausencias = snap.docs.map((d) => {
          const a = docParaAusencia(d.id, d.data());
          return {
            publicadorId: a.publicadorId,
            inicio: dataLocalOuNula(a.inicio),
            fim: dataLocalOuNula(a.fim),
          } satisfies AusenciaPeriodo;
        });
        emitir();
      },
      onErro,
    ),
  ];

  return () => subs.forEach((u) => u());
}

/** Lê configuracoes/reunioes (informações da reunião). */
export async function buscarReunioes(): Promise<ReuniaoInfo | null> {
  const snap = await getDoc(doc(db, COL_CONFIGURACOES, "reunioes"));
  return snap.exists() ? (snap.data() as ReuniaoInfo) : null;
}

/* ---------- Escrita ----------

 * Campos gravados em programacao_discursos (sem criadoEm, que só vai
 * na criação; status/concluido são forçados pela regra de salvar).
 */
export interface DadosDesignacao {
  dataExibicao: string;
  dataRaw: string;
  dataExpiracao: string;
  tipoOrador: TipoOrador;
  oradorId: string;
  oradorNome: string;
  temaNumero: number | null;
  temaTitulo: string;
  temaId: string;
  congregacao: string;
}

function dadosHistorico(d: DadosDesignacao) {
  return {
    oradorNome: d.oradorNome,
    oradorId: d.oradorId,
    dataRaw: d.dataRaw,
    dataExibicao: d.dataExibicao,
    temaNumero: d.temaNumero,
    temaTitulo: d.temaTitulo,
    temaId: d.temaId,
    tipoOrador: d.tipoOrador,
    congregacao: d.congregacao,
    atualizadoEm: serverTimestamp(),
  };
}

/**
 * Cria ou atualiza a designação garantindo no máximo uma por dataRaw:
 * - sem edição: se já existir doc com o mesmo dataRaw, atualiza esse
 *   mesmo documento; senão cria um novo.
 * - com edição: mantém o ID do documento; se a data mudou, remove o
 *   histórico da data antiga e grava na nova; se a nova data já tiver
 *   OUTRA designação, ela é substituída (doc removido).
 * - Na mesma transação grava historico_discursos/{dataRaw}.
 * Retorna o ID do documento gravado.
 */
export async function salvarDesignacao(
  dados: DadosDesignacao,
  editando: Designacao | null,
): Promise<string> {
  // O SDK cliente não aceita Query dentro de transação: a busca por
  // dataRaw é feita antes e a transação grava nos documentos conhecidos.
  const porData = query(
    collection(db, COL_PROGRAMACAO),
    where("dataRaw", "==", dados.dataRaw),
    limit(1),
  );
  const snapData = await getDocs(porData);
  const existente = snapData.docs[0] ?? null;

  const campos = {
    ...dados,
    status: "pendente" as const,
    concluido: false,
    atualizadoEm: serverTimestamp(),
    colecao: COL_PROGRAMACAO,
  };

  // Na edição com troca de data, a designação que já ocupa a nova data
  // é substituída (removida) — decisão confirmada com o usuário.
  const substituirRef =
    editando && existente && existente.id !== editando.id
      ? existente.ref
      : null;

  const alvoRef = editando
    ? doc(db, COL_PROGRAMACAO, editando.id)
    : existente
      ? existente.ref
      : doc(collection(db, COL_PROGRAMACAO));
  const criar = !editando && !existente;

  await runTransaction(db, async (tx) => {
    if (!(await tx.get(alvoRef)).exists() && !criar) {
      throw new Error("A designação foi removida por outro usuário. Recarregue e tente novamente.");
    }
    if (substituirRef) tx.delete(substituirRef);
    tx.set(
      alvoRef,
      criar ? { ...campos, criadoEm: serverTimestamp() } : campos,
      { merge: !criar },
    );

    if (editando && editando.dataRaw !== dados.dataRaw) {
      tx.delete(doc(db, COL_HISTORICO, editando.dataRaw));
    }
    tx.set(
      doc(collection(db, COL_HISTORICO), dados.dataRaw),
      dadosHistorico(dados),
    );
  });

  return alvoRef.id;
}

/** Altera manualmente o status para "aceito" ou "recusado". */
export async function alterarStatusDesignacao(
  id: string,
  status: "aceito" | "recusado",
): Promise<void> {
  await updateDoc(doc(db, COL_PROGRAMACAO, id), {
    status,
    atualizadoEm: serverTimestamp(),
  });
}

/**
 * Exclui a designação. Se manterHistorico=false, remove também
 * historico_discursos/{dataRaw}. Operação atômica via batch.
 */
export async function excluirDesignacao(
  designacao: Designacao,
  manterHistorico: boolean,
): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(db, COL_PROGRAMACAO, designacao.id));
  if (!manterHistorico) {
    batch.delete(doc(db, COL_HISTORICO, designacao.dataRaw));
  }
  await batch.commit();
}

/**
 * Limpeza mensal: exclui SOMENTE documentos de programacao_discursos
 * cujo dataRaw está dentro do mês informado (AAAA-MM). O histórico
 * nunca é tocado. Retorna quantos documentos foram excluídos.
 */
export async function limparMesProgramacao(mesAno: string): Promise<number> {
  const { inicio, fim } = faixaDoMes(mesAno);
  const q = query(
    collection(db, COL_PROGRAMACAO),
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

/** Lista designações de um mês (AAAA-MM), ordenadas por dataRaw. */
export async function listarDesignacoesDoMes(
  mesAno: string,
): Promise<Designacao[]> {
  const { inicio, fim } = faixaDoMes(mesAno);
  const q = query(
    collection(db, COL_PROGRAMACAO),
    where("dataRaw", ">=", inicio),
    where("dataRaw", "<=", fim),
    orderBy("dataRaw", "asc"),
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => docParaDesignacao(d.id, d.data()));
}

/** Busca designação por dataRaw exata (para conferência antes de salvar). */
export async function buscarPorDataRaw(
  dataRaw: string,
): Promise<Designacao | null> {
  const q = query(
    collection(db, COL_PROGRAMACAO),
    where("dataRaw", "==", dataRaw),
    limit(1),
  );
  const snap = await getDocs(q);
  const d = snap.docs[0];
  return d ? docParaDesignacao(d.id, d.data()) : null;
}
