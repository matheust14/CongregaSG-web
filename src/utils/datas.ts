/* ---------- Datas civis em pt-BR ----------
 * Tudo em fuso local — nunca usar toISOString()/getUTC* para gerar "o dia".
 * Formatos salvos no Firestore não mudam: "AAAA-MM-DD" (dataRaw) e "AAAA-MM".
 */

export const RE_RAW = /^\d{4}-\d{2}-\d{2}$/;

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
 * Dia seguinte à dataRaw, calculado em data local.
 * Cobre viradas de mês, ano e anos bissextos (31/12 -> 01/01,
 * 28/02 -> 01/03 ou 29/02 -> 01/03).
 */
export function calcularExpiracao(dataRaw: string): string {
  const d = dataLocalDeRaw(dataRaw);
  d.setDate(d.getDate() + 1);
  return rawDeDataLocal(d);
}

/** "AAAA-MM" -> { inicio: "AAAA-MM-01", fim: "AAAA-MM-<último dia>" }. */
export function faixaDoMes(mesAno: string): { inicio: string; fim: string } {
  const [a, m] = mesAno.split("-").map(Number);
  const ultimoDia = new Date(a, m, 0).getDate();
  const mm = String(m).padStart(2, "0");
  return {
    inicio: `${a}-${mm}-01`,
    fim: `${a}-${mm}-${String(ultimoDia).padStart(2, "0")}`,
  };
}

/* ---------- Helpers de calendário (seletores) ---------- */

export const NOMES_MESES = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
] as const;

export const DIAS_SEMANA_CURTOS = [
  "Dom",
  "Seg",
  "Ter",
  "Qua",
  "Qui",
  "Sex",
  "Sáb",
] as const;

/** "Dezembro 2026" — título do cabeçalho do calendário. */
export function tituloMesAno(ano: number, mes: number): string {
  return `${NOMES_MESES[mes - 1]} ${ano}`;
}

/** "AAAA-MM" a partir de ano+mês (1-12). */
export function mesAnoRaw(ano: number, mes: number): string {
  return `${ano}-${String(mes).padStart(2, "0")}`;
}

export function hojeRaw(): string {
  return rawDeDataLocal(new Date());
}

export function mesAnoAtual(): { ano: number; mes: number } {
  const h = new Date();
  return { ano: h.getFullYear(), mes: h.getMonth() + 1 };
}

/**
 * "sexta-feira, 1 de dezembro de 2026" — data por extenso em pt-BR.
 * Retorna "" para raw inválida.
 */
export function formatarDataPorExtenso(raw: string): string {
  const d = dataOpcionalDeRaw(raw);
  if (!d) return "";
  return new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(d);
}

export interface CelulaMes {
  /** "AAAA-MM-DD" da célula. */
  raw: string;
  /** Dia do mês (1-31). */
  dia: number;
  /** true se a célula pertence ao mês exibido. */
  doMes: boolean;
}

/**
 * Grade do mês em semanas completas começando no domingo.
 * Sempre 42 células (6 semanas) para altura estável do calendário.
 */
export function gradeDoMes(ano: number, mes: number): CelulaMes[] {
  const primeiro = new Date(ano, mes - 1, 1);
  const inicio = new Date(ano, mes - 1, 1 - primeiro.getDay());
  const celulas: CelulaMes[] = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(inicio);
    d.setDate(inicio.getDate() + i);
    celulas.push({
      raw: rawDeDataLocal(d),
      dia: d.getDate(),
      doMes: d.getMonth() === mes - 1,
    });
  }
  return celulas;
}
