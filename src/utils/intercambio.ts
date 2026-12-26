import type { DocumentData } from "firebase/firestore";
import { rawDeDataLocal, rawValido } from "./datas.ts";
import type { AusenciaPeriodo, DocConflito } from "./designacao.ts";
import type { Intercambio } from "../types/intercambio.ts";
import type { StatusDesignacao } from "../types/designacao.ts";

export const COL_INTERCAMBIO = "programacao_intercambio";

function str(v: unknown): string {
  return typeof v === "string" ? v : "";
}

function numOuNulo(v: unknown): number | null {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim() !== "" && !Number.isNaN(Number(v))) {
    return Number(v);
  }
  return null;
}

function statusValido(v: unknown): StatusDesignacao {
  return v === "aceito" || v === "recusado" ? v : "pendente";
}

/**
 * Normaliza um documento de programacao_intercambio (ou formato
 * alternativo vindo de sincronizações) para o modelo Intercambio.
 * Campos alternativos aceitos:
 *   publicadorId -> oradorId | nome -> oradorNome
 *   numeroTema|numero -> temaNumero | tema -> temaTitulo
 *   destino -> congregacao | localHorario -> horario
 */
export function normalizarDesignacaoIntercambio(
  id: string,
  d: DocumentData,
): Intercambio {
  const temaNumero = numOuNulo(d.temaNumero ?? d.numeroTema ?? d.numero);
  return {
    id,
    dataExibicao: str(d.dataExibicao),
    dataRaw: str(d.dataRaw),
    dataExpiracao: str(d.dataExpiracao),
    oradorId: str(d.oradorId ?? d.publicadorId),
    oradorNome: str(d.oradorNome ?? d.nome),
    temaId: str(d.temaId) || (temaNumero != null ? String(temaNumero) : ""),
    temaNumero,
    temaTitulo: str(d.temaTitulo ?? d.tema),
    congregacao: str(d.congregacao ?? d.destino),
    horario: str(d.horario ?? d.localHorario),
    detalhes: str(d.detalhes),
    status: statusValido(d.status),
    statusAnterior:
      d.statusAnterior === "aceito" ||
      d.statusAnterior === "recusado" ||
      d.statusAnterior === "pendente"
        ? d.statusAnterior
        : null,
    concluido: d.concluido === true,
    criadoEm: d.criadoEm ?? null,
    atualizadoEm: d.atualizadoEm ?? null,
    colecao: str(d.colecao) || COL_INTERCAMBIO,
  };
}

/* ---------- Conflitos de disponibilidade do orador ---------- */

export interface FontesIntercambio {
  /** Documentos de programacao_intercambio (exceto o que está em edição). */
  intercambios: Intercambio[];
  /** programacao_discursos (discurso local). */
  discursos: DocConflito[];
  /** programacao_intercambio_ls. */
  intercambiosLs: DocConflito[];
  /** programacao_discursos_ls. */
  discursosLs: DocConflito[];
  /** ausencias com inicio/fim já em Date local. */
  ausencias: AusenciaPeriodo[];
}

function docBloqueia(doc: DocConflito, oradorId: string, dataRaw: string): boolean {
  return (
    String(doc.oradorId ?? "") === oradorId &&
    doc.status !== "recusado" &&
    String(doc.dataRaw ?? "") === dataRaw
  );
}

/**
 * true se o orador está indisponível em dataRaw:
 * - intercâmbio próprio na mesma data (ignorando o doc em edição,
 *   status "recusado" não bloqueia);
 * - discurso local, intercâmbio LS ou discurso LS com status
 *   diferente de "recusado" na mesma data;
 * - ausência cobrindo a data (inicio/fim inclusivos, data local).
 */
export function oradorIndisponivelIntercambio(
  oradorId: string,
  dataRaw: string,
  fontes: FontesIntercambio,
  ignorarId?: string,
): boolean {
  if (!rawValido(dataRaw)) return false;

  for (const i of fontes.intercambios) {
    if (
      i.id !== ignorarId &&
      i.oradorId === oradorId &&
      i.dataRaw === dataRaw &&
      i.status !== "recusado"
    ) {
      return true;
    }
  }
  for (const lista of [fontes.discursos, fontes.intercambiosLs, fontes.discursosLs]) {
    for (const doc of lista) {
      if (docBloqueia(doc, oradorId, dataRaw)) return true;
    }
  }
  for (const a of fontes.ausencias) {
    if (a.publicadorId !== oradorId || !a.inicio || !a.fim) continue;
    const ini = rawDeDataLocal(a.inicio);
    const fim = rawDeDataLocal(a.fim);
    if (dataRaw >= ini && dataRaw <= fim) return true;
  }
  return false;
}

/** Agrupa intercâmbios por mês "AAAA-MM" a partir do dataRaw. */
export function intercambiosPorMes(
  lista: Intercambio[],
  ano: number,
): Map<string, Intercambio[]> {
  const mapa = new Map<string, Intercambio[]>();
  const prefixo = `${ano}-`;
  for (const i of lista) {
    if (!i.dataRaw.startsWith(prefixo)) continue;
    const mm = i.dataRaw.slice(5, 7);
    const grupo = mapa.get(mm) ?? [];
    grupo.push(i);
    mapa.set(mm, grupo);
  }
  for (const grupo of mapa.values()) {
    grupo.sort((a, b) => a.dataRaw.localeCompare(b.dataRaw));
  }
  return mapa;
}

/** Sugestões de congregação destino: valores distintos já usados. */
export function sugestoesCongregacao(lista: Intercambio[]): string[] {
  const set = new Set<string>();
  for (const i of lista) {
    const c = i.congregacao.trim();
    if (c) set.add(c);
  }
  return [...set].sort((a, b) => a.localeCompare(b, "pt-BR"));
}
