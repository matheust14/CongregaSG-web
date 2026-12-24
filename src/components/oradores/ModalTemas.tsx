import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, FileText, Search, SearchX, X } from "lucide-react";
import { normalizarTexto } from "../../utils/normalizarTexto";
import { useFocusTrap } from "../../hooks/useFocusTrap";
import type { Tema } from "../../types/tema";

interface ModalTemasProps {
  aberto: boolean;
  /** Apenas temas não bloqueados. */
  temas: Tema[];
  selecionados: Tema[];
  onConfirmar: (temas: Tema[]) => void;
  onFechar: () => void;
}

const EASE = "cubic-bezier(0.32, 0.72, 0, 1)";

function duracaoMs(): number {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 300;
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
  const listaRef = useRef<HTMLUListElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const [fade, setFade] = useState({ topo: false, base: false });
  const [montado, setMontado] = useState(aberto);
  const [visivel, setVisivel] = useState(false);
  const dur = duracaoMs();

  useEffect(() => {
    if (aberto) {
      setBusca("");
      setSel(new Set(selecionados.map((t) => t.numero)));
    }
  }, [aberto, selecionados]);

  // Navegação por teclado: Tab cicla nos itens/botões do sheet,
  // Enter marca/desmarca ou aciona, Esc fecha. Também foca a busca ao abrir.
  useFocusTrap(sheetRef, montado, onFechar);

  // Montagem/saída animada: entra deslizando de baixo, sai descendo
  useEffect(() => {
    if (aberto) {
      setMontado(true);
      const raf = requestAnimationFrame(() =>
        requestAnimationFrame(() => setVisivel(true)),
      );
      return () => cancelAnimationFrame(raf);
    }
    if (!montado) return;
    setVisivel(false);
    const t = window.setTimeout(() => {
      setMontado(false);
      setVisivel(false);
    }, duracaoMs());
    return () => window.clearTimeout(t);
  }, [aberto, montado]);

  // Trava o scroll da página enquanto o sheet está montado
  useEffect(() => {
    if (!montado) return;
    const anterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = anterior;
    };
  }, [montado]);

  const filtrados = useMemo(() => {
    const termo = normalizarTexto(busca.trim());
    if (!termo) return temas;
    return temas.filter(
      (t) =>
        normalizarTexto(String(t.numero)).includes(termo) ||
        normalizarTexto(t.tema).includes(termo),
    );
  }, [temas, busca]);

  const atualizarFade = () => {
    const el = listaRef.current;
    if (!el) return;
    setFade({
      topo: el.scrollTop > 4,
      base: el.scrollTop + el.clientHeight < el.scrollHeight - 4,
    });
  };

  // Recalcula os fades de scroll ao abrir e quando a lista muda
  useEffect(() => {
    if (!aberto) return;
    const id = requestAnimationFrame(atualizarFade);
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aberto, filtrados]);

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

  if (!montado) return null;

  return createPortal(
    <div className="sheet-overlay" onClick={onFechar}>
      <div
        ref={sheetRef}
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-label="Selecionar temas"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        style={{
          transform: visivel
            ? "translateY(0) scale(1)"
            : "translateY(102%) scale(0.985)",
          opacity: visivel ? 1 : 0,
          transition: `transform ${dur}ms ${EASE}, opacity ${dur}ms ease-out`,
        }}
      >
        <header className="sheet-header">
          <div className="sheet-grip" aria-hidden="true" />
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-lg font-extrabold tracking-tight text-ink">
                Selecionar temas
              </h2>
              <p className="mt-0.5 text-sm text-ink-soft">
                {sel.size === 1
                  ? "1 tema selecionado"
                  : `${sel.size} temas selecionados`}
              </p>
            </div>
            <button
              type="button"
              onClick={onFechar}
              aria-label="Fechar"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-ink-faint transition-colors hover:bg-slate-200 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35"
            >
              <X size={20} />
            </button>
          </div>

          <div className="relative mt-3">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar por número ou tema..."
              aria-label="Buscar temas"
              autoFocus
              className="h-[52px] w-full rounded-2xl border border-slate-200 bg-slate-50 pl-11 pr-11 text-sm text-ink placeholder:text-slate-400 transition-[border-color,background-color,box-shadow] duration-200 focus:border-brand focus:bg-white focus:outline-none focus:ring-4 focus:ring-brand/10"
            />
            {busca && (
              <button
                type="button"
                onClick={() => setBusca("")}
                aria-label="Limpar busca"
                className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-200 hover:text-slate-600 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35"
              >
                <X size={16} />
              </button>
            )}
          </div>
        </header>

        <div className="sheet-list">
          <ul
            ref={listaRef}
            onScroll={atualizarFade}
            className="scrollbar-fina"
          >
            {filtrados.length === 0 ? (
              <li className="flex min-h-full flex-col items-center justify-center px-6 py-10 text-center">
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
                  <li key={t.numero} className="mb-2 last:mb-0">
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={marcado}
                      onClick={() => alternar(t)}
                      className={`flex min-h-16 w-full items-center gap-3 rounded-2xl border px-4 py-3.5 text-left transition-[background-color,border-color] duration-200 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35 ${
                        marcado
                          ? "border-brand/50 bg-brand-tint"
                          : "border-slate-200 bg-white hover:bg-slate-100"
                      }`}
                    >
                      <span
                        className={`flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-lg border-2 transition-[background-color,border-color] duration-200 ${
                          marcado
                            ? "border-brand bg-brand"
                            : "border-slate-300 bg-white"
                        }`}
                      >
                        {marcado && (
                          <Check
                            size={15}
                            strokeWidth={3.5}
                            className="animate-scale-in text-white"
                          />
                        )}
                      </span>
                      <span className="flex h-9 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-tint text-sm font-bold text-brand">
                        {t.numero}.
                      </span>
                      <span className="min-w-0 flex-1 text-base font-medium leading-[1.35] text-ink-body">
                        {t.tema}
                      </span>
                    </button>
                  </li>
                );
              })
            )}
          </ul>
          {fade.topo && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 z-10 h-8 bg-gradient-to-b from-white to-transparent"
            />
          )}
          {fade.base && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-8 bg-gradient-to-t from-white to-transparent"
            />
          )}
        </div>

        <footer className="sheet-footer">
          <button
            type="button"
            onClick={confirmar}
            className={`sheet-confirm${sel.size === 0 ? " is-empty" : ""}`}
          >
            <FileText size={18} />
            Concluir
            {sel.size > 0 && (
              <span key={sel.size} className="animate-scale-in">
                ({sel.size})
              </span>
            )}
          </button>
        </footer>
      </div>
    </div>,
    document.body,
  );
}
