export interface Publicador {
  /** ID do documento no Firestore. */
  id: string;
  nome: string;
  sexo?: string;
  tipo?: string | string[];
  desativado?: boolean;
  removido?: boolean;
  restritoPartes?: boolean;
}

/** true quando o campo sexo indica masculino (tolera "M", "Masculino", variações de caixa). */
export function ehMasculino(p: Publicador): boolean {
  const s = String(p.sexo ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim()
    .toLowerCase();
  return s === "m" || s.includes("masc");
}

/** Normaliza o campo tipo (string ou array) para lista maiúscula sem espaços. */
export function tiposDoPublicador(p: Publicador): string[] {
  const bruto = Array.isArray(p.tipo) ? p.tipo : [p.tipo];
  return bruto
    .map((t) => String(t ?? "").trim().toUpperCase())
    .filter(Boolean);
}

/**
 * Elegível para ser orador local:
 * não desativado, não removido, sem restrição a partes e tipo "A" ou "SM".
 */
export function publicadorElegivel(p: Publicador): boolean {
  if (p.desativado || p.removido || p.restritoPartes) return false;
  return tiposDoPublicador(p).some((t) => t === "A" || t === "SM");
}
