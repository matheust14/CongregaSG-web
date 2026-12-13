/**
 * Normaliza texto para busca: minúsculas, sem acentos e com aspas
 * tipográficas (‘ ’ “ ”) convertidas para as retas (" ' ").
 */
export function normalizarTexto(texto: string): string {
  return texto
    .normalize("NFD")
    .split("")
    .filter((ch) => {
      const cp = ch.codePointAt(0) ?? 0;
      return cp < 0x300 || cp > 0x36f;
    })
    .join("")
    .replace(/[‘’‚‛]/g, "'")
    .replace(/[“”„‟]/g, '"')
    .toLowerCase();
}
