import { useEffect, useMemo, useState } from "react";
import { Check, FileText, Search, SearchX, X } from "lucide-react";
import { normalizarTexto } from "../../utils/normalizarTexto";
import type { Tema } from "../../types/tema";

interface ModalTemasProps {
  aberto: boolean;
  /** Apenas temas não bloqueados. */
  temas: Tema[];
  selecionados: Tema[];
  onConfirmar: (temas: Tema[]) => void;
  onFechar: () => void;
}

export default function ModalTemas({
  aberto,
  temas,
  selecionados,
  onConfirmar,
  onFechar,
}: ModalTemasProps) {
  const [busca, setBusca] = useState("");
  const [sel, setSel] = useState<Set<number>>(new Set());

  useEffect(() => {
    if (aberto) {
      setBusca("");
      setSel(new Set(selecionados.map((t) => t.numero)));
    }
  }, [aberto, selecionados]);

  useEffect(() => {
    if (!aberto) return;
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === "Escape") onFechar();
    };
    document.addEventListener("keydown", aoTeclar);
    return () => document.removeEventListener("keydown", aoTeclar);
  }, [aberto, onFechar]);

  const filtrados = useMemo(() => {
    const termo = normalizarTexto(busca.trim());
    if (!termo) return temas;
    return temas.filter(
      (t) =>
        normalizarTexto(String(t.numero)).includes(termo) ||
        normalizarTexto(t.tema).includes(termo),
    );
  }, [temas, busca]);

  const alternar = (tema: Tema) => {
    setSel((prev) => {
      const next = new Set(prev);
      if (next.has(tema.numero)) next.delete(tema.numero);
      else next.add(tema.numero);
      return next;
    });
  };

  const confirmar = () => {
    onConfirmar(
      temas
        .filter((t) => sel.has(t.numero))
        .sort((a, b) => a.numero - b.numero),
    );
    onFechar();
  };

  if (!aberto) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      <div
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
        onClick={onFechar}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Selecionar temas"
        className="relative flex max-h-[80dvh] w-full max-w-md flex-col rounded-t-3xl bg-white p-5 shadow-2xl animate-scale-in sm:rounded-3xl"
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold tracking-tight text-ink">
              Selecionar temas
            </h2>
            <p className="mt-0.5 text-sm text-ink-soft">
              {sel.size} {sel.size === 1 ? "tema selecionado" : "temas selecionados"}
            </p>
          </div>
          <button
            type="button"
            onClick={onFechar}
            aria-label="Fechar"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-ink-faint transition-colors hover:bg-page focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35"
          >
            <X size={20} />
          </button>
        </div>

        <div className="relative mb-3">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por número ou tema..."
            aria-label="Buscar temas"
            autoFocus
            className="h-11 w-full rounded-2xl border border-slate-200 bg-slate-50 pl-11 pr-4 text-sm text-ink placeholder:text-slate-400 transition-[border-color,background-color,box-shadow] duration-200 focus:border-brand focus:bg-white focus:outline-none focus:ring-4 focus:ring-brand/10"
          />
        </div>

        <ul className="flex-1 overflow-y-auto">
          {filtrados.length === 0 ? (
            <li className="flex flex-col items-center px-6 py-10 text-center">
              <SearchX size={32} className="mb-2 text-slate-300" />
              <p className="text-sm font-semibold text-ink">
                Nenhum tema encontrado
              </p>
              <p className="mt-1 text-xs text-ink-soft">
                {busca.trim()
                  ? "Tente outro termo de busca."
                  : "Não há temas disponíveis."}
              </p>
            </li>
          ) : (
            filtrados.map((t) => {
              const marcado = sel.has(t.numero);
              return (
                <li key={t.numero}>
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={marcado}
                    onClick={() => alternar(t)}
                    className={`flex min-h-12 w-full items-center gap-3 rounded-2xl px-3 text-left transition-colors duration-(--dur-fast) focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35 ${
                      marcado ? "bg-brand-tint" : "hover:bg-page"
                    }`}
                  >
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                        marcado
                          ? "border-brand bg-brand text-white"
                          : "border-slate-300 bg-white"
                      }`}
                    >
                      {marcado && <Check size={13} strokeWidth={3} />}
                    </span>
                    <span className="w-9 shrink-0 text-sm font-bold text-brand">
                      {t.numero}.
                    </span>
                    <span className="min-w-0 flex-1 text-sm font-medium text-ink-body">
                      {t.tema}
                    </span>
                  </button>
                </li>
              );
            })
          )}
        </ul>

        <button
          type="button"
          onClick={confirmar}
          className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-brand text-[15px] font-bold text-white shadow-sm transition-[background-color,transform] duration-(--dur-fast) ease-(--ease-out) hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35 active:scale-[0.97]"
        >
          <FileText size={17} />
          Concluir ({sel.size})
        </button>
      </div>
    </div>
  );
}
