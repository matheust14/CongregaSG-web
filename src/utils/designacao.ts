import { normalizarTexto } from "./normalizarTexto.ts";
import type { OradorOpcao } from "../types/designacao.ts";
import type { OradorLocal } from "../types/oradorLocal.ts";
import type { OradorVisitante } from "../types/oradorVisitante.ts";
import type { Tema } from "../types/tema.ts";

/* ---------- Datas (sempre em horário local, sem conversão UTC) ---------- */

const RE_RAW = /^\d{4}-\d{2}-\d{2}$/;

/** "AAAA-MM-DD" a partir de um Date usando componentes locais. */
export function rawDeDataLocal(d: Date): string {
  const a = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const dia = String(d.getDate()).padStart(2, "0");
  return `${a}-${m}-${dia}`;
}

/** Date local à meia-noite a partir de "AAAA-MM-DD". */
export function dataLocalDeRaw(raw: string): Date {
  const [a, m, d] = raw.split("-").map(Number);
  return new Date(a, m - 1, d);
}

export function rawValido(raw: string): boolean {
  return RE_RAW.test(raw);
}

/** "DD/MM/AAAA" a partir de "AAAA-MM-DD". */
export function exibicaoDeRaw(raw: string): string {
  const [a, m, d] = raw.split("-");
  return `${d}/${m}/${a}`;
}

/** "AAAA-MM-DD" -> Date local; null se inválida. */
export function dataOpcionalDeRaw(raw: string): Date | null {
  if (!rawValido(raw)) return null;
  const d = dataLocalDeRaw(raw);
  return Number.isNaN(d.getTime()) ? null : d;
}

/**
 * dataExpiracao = dia seguinte à dataRaw, calculado em data local.
 * Cobre viradas de mês, ano e anos bissextos (ex.: 31/12 -> 01/01,
 * 28/02 -> 01/03 ou 29/02 -> 01/03).
 */
export function calcularExpiracao(dataRaw: string): string {
  const d = dataLocalDeRaw(dataRaw);
  d.setDate(d.getDate() + 1);
  return rawDeDataLocal(d);
}

/** "AAAA-MM" (input type=month) -> { inicio: "AAAA-MM-01", fim: "AAAA-MM-31" }. */
export function faixaDoMes(mesAno: string): { inicio: string; fim: string } {
  const [a, m] = mesAno.split("-").map(Number);
  const ultimoDia = new Date(a, m, 0).getDate();
  const mm = String(m).padStart(2, "0");
  return { inicio: `${a}-${mm}-01`, fim: `${a}-${mm}-${String(ultimoDia).padStart(2, "0")}` };
}

/* ---------- Oradores ---------- */

/** Unifica oradores locais e visitantes numa lista de opções. */
export function montarOradores(
  locais: OradorLocal[],
  visitantes: OradorVisitante[],
): OradorOpcao[] {
  const loc: OradorOpcao[] = locais.map((o) => ({
    oradorId: o.publicadorId,
    nome: o.nome,
    congregacao: "Local",
    temasIds: o.temasIds,
    tipo: "local",
  }));
  const vis: OradorOpcao[] = visitantes.map((v) => ({
    oradorId: v.id,
    nome: v.nome,
    congregacao: v.congregacao,
    temasIds: v.temasIds,
    tipo: "visitante",
  }));
  return [...loc, ...vis].sort((a, b) =>
    a.nome.localeCompare(b.nome, "pt-BR"),
  );
}

/** Busca de orador por nome ou congregação, ignorando acentos/maiúsculas. */
export function filtrarOradores(
  oradores: OradorOpcao[],
  termo: string,
): OradorOpcao[] {
  const t = normalizarTexto(termo.trim());
  if (!t) return oradores;
  return oradores.filter(
    (o) =>
      normalizarTexto(o.nome).includes(t) ||
      normalizarTexto(o.congregacao).includes(t),
  );
}

/* ---------- Temas ---------- */

/**
 * Temas disponíveis para um orador: não bloqueados, em ordem crescente.
 * Se o orador tem temasIds vinculados, mostra somente esses
 * (comparação por String(tema.numero)). Sem vínculo: todos os não bloqueados.
 */
export function temasParaOrador(
  temas: Tema[],
  orador: OradorOpcao | null,
): Tema[] {
  const vinculos = orador?.temasIds ?? [];
  return temas
    .filter((t) => t.bloqueado !== true)
    .filter(
      (t) => vinculos.length === 0 || vinculos.includes(String(t.numero)),
    )
    .sort((a, b) => a.numero - b.numero);
}

/** Busca em número ou título, ignorando maiúsculas e acentos. */
export function filtrarTemas(temas: Tema[], termo: string): Tema[] {
  const t = normalizarTexto(termo.trim());
  if (!t) return temas;
  return temas.filter(
    (x) =>
      normalizarTexto(String(x.numero)).includes(t) ||
      normalizarTexto(x.tema).includes(t),
  );
}

/* ---------- Conflitos ---------- */

/** Documento de programação relevante para conflito de horário. */
export interface DocConflito {
  oradorId?: unknown;
  status?: unknown;
  /** "AAAA-MM-DD" — o conflito só vale quando coincide com a data consultada. */
  dataRaw?: unknown;
}

/** Ausência já convertida para Date local (inicio/fim). */
export interface AusenciaPeriodo {
  publicadorId: string;
  inicio: Date | null;
  fim: Date | null;
}

export interface FontesConflito {
  /** programacao_discursos + programacao_discursos_ls (exceto o doc em edição). */
  programacao: DocConflito[];
  /** programacao_intercambio + programacao_intercambio_ls. */
  intercambios: DocConflito[];
  /** ausencias — consultadas somente para orador local. */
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
 * - programacao/intercâmbio/_ls com mesmo oradorId, mesmo dataRaw
 *   e status != "recusado";
 * - ausências (somente orador local) cobrindo a data, comparando
 *   dataRaw com a data local de inicio e fim (ambos inclusivos).
 */
export function oradorConflita(
  oradorId: string,
  tipoOrador: "local" | "visitante",
  dataRaw: string,
  fontes: FontesConflito,
): boolean {
  if (!rawValido(dataRaw)) return false;
  for (const doc of fontes.programacao) {
    if (docBloqueia(doc, oradorId, dataRaw)) return true;
  }
  for (const doc of fontes.intercambios) {
    if (docBloqueia(doc, oradorId, dataRaw)) return true;
  }
  if (tipoOrador === "local") {
    for (const a of fontes.ausencias) {
      if (a.publicadorId !== oradorId || !a.inicio || !a.fim) continue;
      const ini = rawDeDataLocal(a.inicio);
      const fim = rawDeDataLocal(a.fim);
      if (dataRaw >= ini && dataRaw <= fim) return true;
    }
  }
  return false;
}

/* ---------- Estatísticas (a partir de historico_discursos) ---------- */

export interface ItemHistorico {
  oradorId: string;
  oradorNome: string;
  dataRaw: string;
  temaId: string;
  temaNumero: number | null;
  temaTitulo?: string;
  tipoOrador: string;
}

export interface UltimaDesignacao {
  oradorId: string;
  oradorNome: string;
  dataRaw: string;
  dataExibicao: string;
}

/**
 * Últimas designações: ordena por dataRaw desc, agrupa por oradorId,
 * mantém as 3 mais recentes de cada um e retorna em ordem crescente.
 */
export function ultimasDesignacoesPorOrador(
  historicos: ItemHistorico[],
): UltimaDesignacao[] {
  const ordenados = [...historicos].sort((a, b) =>
    b.dataRaw.localeCompare(a.dataRaw),
  );
  const porOrador = new Map<string, ItemHistorico[]>();
  for (const h of ordenados) {
    const lista = porOrador.get(h.oradorId) ?? [];
    if (lista.length < 3) {
      lista.push(h);
      porOrador.set(h.oradorId, lista);
    }
  }
  const resultado: UltimaDesignacao[] = [];
  for (const lista of porOrador.values()) {
    for (const h of [...lista].reverse()) {
      resultado.push({
        oradorId: h.oradorId,
        oradorNome: h.oradorNome,
        dataRaw: h.dataRaw,
        dataExibicao: exibicaoDeRaw(h.dataRaw),
      });
    }
  }
  return resultado.sort((a, b) => a.dataRaw.localeCompare(b.dataRaw));
}

export interface UsoTema {
  /** Chave do tema: temaId, com fallback para String(temaNumero). */
  temaChave: string;
  temaNumero: number | null;
  temaTitulo?: string;
  ultimaDataRaw: string;
}

/** Última utilização de cada tema (dataRaw mais recente). */
export function ultimaUtilizacaoPorTema(
  historicos: ItemHistorico[],
): UsoTema[] {
  const mapa = new Map<string, UsoTema>();
  for (const h of historicos) {
    const chave = h.temaId || (h.temaNumero != null ? String(h.temaNumero) : "");
    if (!chave) continue;
    const atual = mapa.get(chave);
    if (!atual || h.dataRaw > atual.ultimaDataRaw) {
      mapa.set(chave, {
        temaChave: chave,
        temaNumero: h.temaNumero,
        temaTitulo: h.temaTitulo,
        ultimaDataRaw: h.dataRaw,
      });
    }
  }
  return [...mapa.values()].sort((a, b) =>
    b.ultimaDataRaw.localeCompare(a.ultimaDataRaw),
  );
}

/* ---------- Reuniões ---------- */

const DIAS_SEMANA = [
  "domingo",
  "segunda-feira",
  "terça-feira",
  "quarta-feira",
  "quinta-feira",
  "sexta-feira",
  "sábado",
];

/** "19:00" + dia 0..6 -> "domingo às 19:00". */
export function formatarReuniao(
  info?: { horario?: string; dia?: number } | null,
): string | null {
  if (!info?.horario) return null;
  const dia =
    typeof info.dia === "number" && info.dia >= 0 && info.dia <= 6
      ? DIAS_SEMANA[info.dia]
      : null;
  return dia ? `${dia} às ${info.horario}` : `às ${info.horario}`;
}
