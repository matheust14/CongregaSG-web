import { useEffect, useMemo, useRef, useState, type ComponentType } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeftRight,
  BarChart3,
  Building2,
  FileText,
  Home,
  Search,
  SearchX,
  Settings,
  Users,
  X,
} from "lucide-react";
import DesignacaoIcon from "../DesignacaoIcon";
import OradorVisitanteIcon from "../OradorVisitanteIcon";
import { normalizarTexto } from "../../utils/normalizarTexto";

type IconeItem = ComponentType<{
  size?: number;
  strokeWidth?: number;
  className?: string;
  "aria-hidden"?: boolean | "true" | "false";
}>;

interface Destino {
  label: string;
  descricao: string;
  rota: string;
  Icon: IconeItem;
  palavras: string;
}

const DESTINOS: Destino[] = [
  {
    label: "Início",
    descricao: "Página principal",
    rota: "/",
    Icon: Home,
    palavras: "home inicio principal",
  },
  {
    label: "Temas de discursos",
    descricao: "Arranjo de Oradores",
    rota: "/arranjo-oradores/temas",
    Icon: FileText,
    palavras: "temas discursos textos",
  },
  {
    label: "Oradores locais",
    descricao: "Arranjo de Oradores",
    rota: "/arranjo-oradores/oradores",
    Icon: Users,
    palavras: "oradores locais irmaos publicadores",
  },
  {
    label: "Oradores visitantes",
    descricao: "Arranjo de Oradores",
    rota: "/arranjo-oradores/visitantes",
    Icon: OradorVisitanteIcon,
    palavras: "oradores visitantes externos congregacao",
  },
  {
    label: "Designação de discursos públicos",
    descricao: "Arranjo de Oradores",
    rota: "/arranjo-oradores/designacao",
    Icon: DesignacaoIcon,
    palavras: "designacao programacao discursos publicos data tema",
  },
  {
    label: "Controle de discursos",
    descricao: "Arranjo de Oradores",
    rota: "/arranjo-oradores/controle-discursos",
    Icon: BarChart3,
    palavras: "controle estatisticas historico discursos oradores temas",
  },
  {
    label: "Programação de Intercâmbio",
    descricao: "Arranjo de Oradores",
    rota: "/arranjo-oradores/intercambio",
    Icon: ArrowLeftRight,
    palavras: "intercambio programacao outra congregacao destino horario",
  },
  {
    label: "Configurações",
    descricao: "Preferências da conta",
    rota: "/configuracoes",
    Icon: Settings,
    palavras: "configuracoes ajustes conta perfil",
  },
  {
    label: "Configurações da Congregação",
    descricao: "Dados e horários",
    rota: "/configuracoes/congregacao",
    Icon: Building2,
    palavras: "configuracoes congregacao dados horarios reuniao cidade estado",
  },
];

/**
 * Lupa de pesquisa da Home: mostra só o ícone; ao clicar, expande uma
 * barra de busca (mesmo estilo das demais) que filtra as abas/seções
 * do app. Esc, X ou clique fora fecham.
 */
export default function HomeSearch() {
  const [aberto, setAberto] = useState(false);
  const [busca, setBusca] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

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
    if (!termo) return [];
    return DESTINOS.filter(
      (d) =>
        normalizarTexto(d.label).includes(termo) ||
        normalizarTexto(d.palavras).includes(termo),
    );
  }, [termo]);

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
        className={`glass flex h-10 w-10 items-center justify-center rounded-xl text-ink-soft transition-[color,transform] duration-(--dur-fast) ease-(--ease-out) hover:text-ink focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35 active:scale-95 ${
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
                      placeholder="Buscar página ou seção..."
                      aria-label="Buscar página ou seção"
                      className="h-[52px] w-full rounded-2xl border border-slate-200 bg-slate-50 pl-11 pr-11 text-sm text-ink placeholder:text-slate-400 transition-[border-color,background-color,box-shadow] duration-200 focus:border-brand focus:bg-white focus:outline-none focus:ring-4 focus:ring-brand/10"
                    />
                    <button
                      type="button"
                      onClick={() => (busca ? setBusca("") : setAberto(false))}
                      aria-label={busca ? "Limpar busca" : "Fechar busca"}
                      className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-200 hover:text-slate-600 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35"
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
                        Pesquisar páginas
                      </p>
                      <p className="mt-1 text-xs text-ink-soft">
                        Digite o nome de uma seção para ir até ela.
                      </p>
                    </div>
                  ) : resultados.length === 0 ? (
                    <div className="flex flex-col items-center px-6 py-8 text-center">
                      <SearchX size={30} className="mb-2 text-slate-300" />
                      <p className="text-sm font-semibold text-ink">
                        Nenhuma página encontrada
                      </p>
                      <p className="mt-1 text-xs text-ink-soft">
                        Tente outro termo de busca.
                      </p>
                    </div>
                  ) : (
                    <ul>
                      {resultados.map((d) => (
                        <li key={d.rota}>
                          <button
                            type="button"
                            onClick={() => irPara(d.rota)}
                            className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition-colors hover:bg-slate-200 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35"
                          >
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-tint text-brand">
                              <d.Icon size={18} strokeWidth={1.75} />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-semibold text-ink">
                                {d.label}
                              </span>
                              <span className="block truncate text-xs text-ink-faint">
                                {d.descricao}
                              </span>
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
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
