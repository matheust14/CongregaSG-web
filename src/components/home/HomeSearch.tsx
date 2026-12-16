import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { FileText, Search, SearchX, UserRound, X } from "lucide-react";
import { collection, getDocs } from "firebase/firestore";
import { db } from "../../firebase";
import { listarOradores } from "../../services/oradoresLocaisService";
import { normalizarTexto } from "../../utils/normalizarTexto";
import type { OradorLocal } from "../../types/oradorLocal";
import type { Tema } from "../../types/tema";

const LIMITE = 6;

/**
 * Lupa de pesquisa da Home: mostra só o ícone; ao clicar, expande uma
 * barra de busca (mesmo estilo das demais) com resultados de oradores
 * e temas. Esc, X ou clique fora fecham.
 */
export default function HomeSearch() {
  const [aberto, setAberto] = useState(false);
  const [busca, setBusca] = useState("");
  const [oradores, setOradores] = useState<OradorLocal[]>([]);
  const [temas, setTemas] = useState<Tema[]>([]);
  const [carregado, setCarregado] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  // Carrega os dados uma única vez, na primeira abertura
  useEffect(() => {
    if (!aberto || carregado) return;
    let vivo = true;
    Promise.all([
      listarOradores(),
      getDocs(collection(db, "temas_discursos")),
    ])
      .then(([ors, snap]) => {
        if (!vivo) return;
        setOradores(ors);
        setTemas(
          snap.docs
            .map((d) => {
              const data = d.data();
              const numero =
                typeof data.numero === "number" ? data.numero : Number(d.id);
              if (!Number.isFinite(numero)) return null;
              return {
                numero,
                tema: typeof data.tema === "string" ? data.tema : "",
                bloqueado: data.bloqueado === true,
                atualizadoEm: data.atualizadoEm ?? null,
              } as Tema;
            })
            .filter((t): t is Tema => t !== null && !t.bloqueado)
            .sort((a, b) => a.numero - b.numero),
        );
        setCarregado(true);
      })
      .catch((e) => console.error("Erro ao carregar busca:", e));
    return () => {
      vivo = false;
    };
  }, [aberto, carregado]);

  // Foca o input ao abrir e Esc fecha
  useEffect(() => {
    if (!aberto) return;
    inputRef.current?.focus();
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAberto(false);
    };
    document.addEventListener("keydown", aoTeclar);
    return () => document.removeEventListener("keydown", aoTeclar);
  }, [aberto]);

  const termo = normalizarTexto(busca.trim());
  const resultados = useMemo(() => {
    if (!termo) return { oradores: [], temas: [] };
    return {
      oradores: oradores
        .filter((o) => normalizarTexto(o.nome).includes(termo))
        .slice(0, LIMITE),
      temas: temas
        .filter(
          (t) =>
            normalizarTexto(String(t.numero)).includes(termo) ||
            normalizarTexto(t.tema).includes(termo),
        )
        .slice(0, LIMITE),
    };
  }, [termo, oradores, temas]);

  const total = resultados.oradores.length + resultados.temas.length;
  const mostrarPainel = aberto;

  const irPara = (rota: string) => {
    setAberto(false);
    setBusca("");
    navigate(rota);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setAberto((v) => !v)}
        aria-label="Pesquisar"
        aria-expanded={aberto}
        className={`flex h-10 w-10 items-center justify-center rounded-xl transition-[background-color,color,transform] duration-(--dur-fast) ease-(--ease-out) hover:bg-brand-tint hover:text-brand focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35 active:scale-95 ${
          aberto ? "bg-brand-tint text-brand" : "text-ink-soft"
        }`}
      >
        <Search size={20} strokeWidth={2} />
      </button>

      {mostrarPainel &&
        createPortal(
          <>
            {/* Clique fora fecha */}
            <div
              aria-hidden="true"
              className="fixed inset-0 z-40"
              onClick={() => setAberto(false)}
            />
            <div className="fixed inset-x-0 top-16 z-50 mx-auto w-full max-w-md px-4">
              <div className="animate-fade-up overflow-hidden rounded-3xl border border-line bg-white shadow-[0_12px_40px_rgba(16,24,40,0.14)]">
                {/* Campo (mesmo estilo da busca dos sheets) */}
                <div className="border-b border-line p-3">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-4 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-slate-400" />
                    <input
                      ref={inputRef}
                      type="search"
                      value={busca}
                      onChange={(e) => setBusca(e.target.value)}
                      placeholder="Buscar orador ou tema..."
                      aria-label="Buscar orador ou tema"
                      className="h-[52px] w-full rounded-2xl border border-slate-200 bg-slate-50 pl-11 pr-11 text-sm text-ink placeholder:text-slate-400 transition-[border-color,background-color,box-shadow] duration-200 focus:border-brand focus:bg-white focus:outline-none focus:ring-4 focus:ring-brand/10"
                    />
                    <button
                      type="button"
                      onClick={() => (busca ? setBusca("") : setAberto(false))}
                      aria-label={busca ? "Limpar busca" : "Fechar busca"}
                      className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-200/70 hover:text-slate-600 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35"
                    >
                      <X size={16} />
                    </button>
                  </div>
                </div>

                {/* Resultados */}
                <div className="scrollbar-fina max-h-[55dvh] overflow-y-auto p-2">
                  {!termo ? (
                    <div className="flex flex-col items-center px-6 py-8 text-center">
                      <Search size={30} className="mb-2 text-slate-300" />
                      <p className="text-sm font-semibold text-ink">
                        Pesquisar oradores e temas
                      </p>
                      <p className="mt-1 text-xs text-ink-soft">
                        Digite um nome ou número para buscar.
                      </p>
                    </div>
                  ) : total === 0 ? (
                    <div className="flex flex-col items-center px-6 py-8 text-center">
                      <SearchX size={30} className="mb-2 text-slate-300" />
                      <p className="text-sm font-semibold text-ink">
                        Nenhum resultado encontrado
                      </p>
                      <p className="mt-1 text-xs text-ink-soft">
                        Tente outro termo de busca.
                      </p>
                    </div>
                  ) : (
                    <>
                      {resultados.oradores.length > 0 && (
                        <>
                          <p className="px-3 pb-1 pt-2 text-[11px] font-bold uppercase tracking-wide text-ink-faint">
                            Oradores
                          </p>
                          <ul>
                            {resultados.oradores.map((o) => (
                              <li key={o.id}>
                                <button
                                  type="button"
                                  onClick={() => irPara("/arranjo-oradores/oradores")}
                                  className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition-colors hover:bg-page focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35"
                                >
                                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-tint text-brand">
                                    <UserRound size={16} strokeWidth={1.75} />
                                  </span>
                                  <span className="min-w-0 flex-1 truncate text-sm font-semibold text-ink">
                                    {o.nome}
                                  </span>
                                </button>
                              </li>
                            ))}
                          </ul>
                        </>
                      )}
                      {resultados.temas.length > 0 && (
                        <>
                          <p className="px-3 pb-1 pt-2 text-[11px] font-bold uppercase tracking-wide text-ink-faint">
                            Temas
                          </p>
                          <ul>
                            {resultados.temas.map((t) => (
                              <li key={t.numero}>
                                <button
                                  type="button"
                                  onClick={() => irPara("/arranjo-oradores/temas")}
                                  className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition-colors hover:bg-page focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35"
                                >
                                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-tint text-sm font-bold text-brand">
                                    {t.numero}.
                                  </span>
                                  <span className="min-w-0 flex-1 text-sm font-medium leading-snug text-ink-body">
                                    {t.tema}
                                  </span>
                                  <FileText
                                    size={14}
                                    className="shrink-0 text-ink-faint"
                                  />
                                </button>
                              </li>
                            ))}
                          </ul>
                        </>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>
          </>,
          document.body,
        )}
    </>
  );
}
