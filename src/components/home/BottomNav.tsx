import { useEffect, useRef, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeftRight, BarChart3, FileText, Home, Mic, Users } from "lucide-react";
import type { ComponentType } from "react";
import DesignacaoIcon from "../DesignacaoIcon";
import OradorVisitanteIcon from "../OradorVisitanteIcon";

type IconeItem = ComponentType<{
  size?: number;
  strokeWidth?: number;
  className?: string;
  "aria-hidden"?: boolean | "true" | "false";
}>;

interface SubItem {
  label: string;
  to: string;
  Icon: IconeItem;
}

const SUBITENS: SubItem[] = [
  {
    label: "Temas de discursos",
    to: "/arranjo-oradores/temas",
    Icon: FileText,
  },
  {
    label: "Oradores locais",
    to: "/arranjo-oradores/oradores",
    Icon: Users,
  },
  {
    label: "Oradores visitantes",
    to: "/arranjo-oradores/visitantes",
    Icon: OradorVisitanteIcon,
  },
  {
    label: "Desig. de discursos públicos",
    to: "/arranjo-oradores/designacao",
    Icon: DesignacaoIcon,
  },
  {
    label: "Controle de discursos",
    to: "/arranjo-oradores/controle-discursos",
    Icon: BarChart3,
  },
  {
    label: "Intercâmbio",
    to: "/arranjo-oradores/intercambio",
    Icon: ArrowLeftRight,
  },
];

const classeItem = (ativo: boolean) =>
  `flex h-14 w-[76px] flex-col items-center justify-center gap-1 rounded-2xl transition-[transform,translate,scale,background-color,color,box-shadow] duration-(--dur-base) ease-(--ease-out) active:scale-[0.97] ${
    ativo
      ? "-translate-y-1 bg-brand-tint text-[#2b7bd6] shadow-sm"
      : "text-ink-faint hover:bg-slate-200 hover:text-ink-soft"
  }`;

const classeIcone = "shrink-0";

export default function BottomNav() {
  const location = useLocation();
  const navigate = useNavigate();
  const [painelAberto, setPainelAberto] = useState(false);
  const [visivel, setVisivel] = useState(true);
  const navRef = useRef<HTMLDivElement>(null);
  const ultimoY = useRef(0);

  const emInicio = location.pathname === "/";
  const emArranjo = location.pathname.startsWith("/arranjo-oradores");

  // Um único item ativo por vez: submenu aberto > rota atual
  const itemAtivo: "inicio" | "oradores" | null = painelAberto
    ? "oradores"
    : emArranjo
      ? "oradores"
      : emInicio
        ? "inicio"
        : null;

  // Esconde ao rolar para baixo e reexibe ao rolar para cima.
  // Só em páginas com rolagem suficiente (a Início quase não rola).
  useEffect(() => {
    ultimoY.current = window.scrollY;
    const aoRolar = () => {
      const doc = document.documentElement;
      const scrollavel =
        doc.scrollHeight > window.innerHeight + 160;
      const y = window.scrollY;
      const delta = y - ultimoY.current;
      // Threshold de 6px evita que micro-movimentos fiquem alternando a barra
      if (!scrollavel || y <= 24) setVisivel(true);
      else if (delta > 6) setVisivel(false);
      else if (delta < -6) setVisivel(true);
      ultimoY.current = y;
    };
    window.addEventListener("scroll", aoRolar, { passive: true });
    return () => window.removeEventListener("scroll", aoRolar);
  }, []);

  // Ao trocar de página, volta ao topo lógico da barra
  useEffect(() => {
    ultimoY.current = window.scrollY;
    setVisivel(true);
  }, [location.pathname]);

  // Fecha o mini painel ao navegar
  useEffect(() => {
    setPainelAberto(false);
  }, [location.pathname]);

  // Fecha ao clicar fora e ao apertar Esc
  useEffect(() => {
    if (!painelAberto) return;
    const aoClicarFora = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setPainelAberto(false);
      }
    };
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPainelAberto(false);
    };
    document.addEventListener("mousedown", aoClicarFora);
    document.addEventListener("keydown", aoTeclar);
    return () => {
      document.removeEventListener("mousedown", aoClicarFora);
      document.removeEventListener("keydown", aoTeclar);
    };
  }, [painelAberto]);

  // Ícone da seção atual, exibido como indicador quando a barra se esconde
  const iconeAtual =
    itemAtivo === "inicio" ? Home : itemAtivo === "oradores" ? Mic : null;
  const destinoAtual =
    itemAtivo === "inicio"
      ? "/"
      : itemAtivo === "oradores"
        ? "/arranjo-oradores/temas"
        : null;
  const rotuloAtual =
    itemAtivo === "inicio" ? "Início" : itemAtivo === "oradores" ? "Oradores" : "";

  return (
    <>
      {/* Camada de proteção: bloqueia toques acidentais na faixa inferior */}
      <div
        aria-hidden="true"
        className={`pointer-events-auto fixed inset-x-0 bottom-0 z-30 h-[150px] bg-gradient-to-t from-page to-transparent transition-opacity duration-(--dur-base) ease-(--ease-out) ${
          visivel ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />
      <nav
        aria-label="Navegação principal"
        className={`pointer-events-none fixed inset-x-0 bottom-[calc(16px+env(safe-area-inset-bottom))] z-40 flex justify-center px-4 transition-[transform,translate,opacity] duration-(--dur-slow) ease-(--ease-out) ${
          visivel
            ? "translate-y-0 opacity-100"
            : "pointer-events-none -translate-y-24 opacity-0"
        }`}
      >
        <div
          ref={navRef}
          className={`${visivel ? "pointer-events-auto" : ""} relative flex items-center gap-1 rounded-[28px] border border-white/60 bg-white/70 p-1.5 shadow-[0_8px_30px_rgba(43,127,212,0.18),0_2px_8px_rgba(16,24,40,0.06)] backdrop-blur-xl`}
        >
        <NavLink
          to="/"
          end
          aria-current={itemAtivo === "inicio" ? "page" : undefined}
          className={classeItem(itemAtivo === "inicio")}
        >
          <Home size={22} strokeWidth={1.75} className={classeIcone} aria-hidden="true" />
          <span className="text-[11px] font-semibold leading-none">Início</span>
        </NavLink>

        <div className="relative">
          <button
            type="button"
            onClick={() => setPainelAberto((v) => !v)}
            aria-expanded={painelAberto}
            aria-haspopup="menu"
            className={classeItem(itemAtivo === "oradores")}
          >
            <Mic size={22} strokeWidth={1.75} className={classeIcone} aria-hidden="true" />
            <span className="text-[11px] font-semibold leading-none">Oradores</span>
          </button>

          {/* Mini painel flutuante acima do item */}
          {painelAberto && (
            <div
              role="menu"
              aria-label="Arranjo de Oradores"
              className="absolute bottom-[calc(100%+10px)] right-0 w-64 max-w-[calc(100vw-2rem)] origin-bottom-right animate-scale-in rounded-2xl border border-white/60 bg-white/90 p-1.5 shadow-[0_12px_40px_rgba(43,127,212,0.20),0_2px_8px_rgba(16,24,40,0.08)] backdrop-blur-xl"
            >
              {SUBITENS.map(({ label, to, Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  role="menuitem"
                  onClick={() => setPainelAberto(false)}
                  className={({ isActive }) =>
                    `flex min-h-11 items-center gap-3 whitespace-nowrap rounded-xl px-3.5 text-[13px] font-semibold transition-colors duration-(--dur-fast) ${
                      isActive
                        ? "bg-brand-tint text-[#2b7bd6]"
                        : "text-ink-body hover:bg-brand hover:text-white"
                    }`
                  }
                >
                  <Icon size={17} strokeWidth={1.75} aria-hidden="true" />
                  {label}
                </NavLink>
              ))}
            </div>
          )}
        </div>
      </div>
      </nav>

      {/* Indicador flutuante: aparece no lugar da barra ao rolar para baixo */}
      {iconeAtual && destinoAtual && (
        <button
          type="button"
          onClick={() => {
            setPainelAberto(false);
            navigate(destinoAtual);
          }}
          aria-label={`Ir para ${rotuloAtual}`}
          className={`fixed bottom-[calc(26px+env(safe-area-inset-bottom))] left-[max(16px,calc(50%-640px))] z-40 flex h-12 min-w-14 items-center justify-center rounded-[28px] border border-white/60 bg-white/70 px-4 text-[#2b7bd6] shadow-[0_8px_30px_rgba(43,127,212,0.18),0_2px_8px_rgba(16,24,40,0.06)] backdrop-blur-xl transition-[transform,translate,scale,opacity] duration-(--dur-slow) ease-(--ease-smooth) ${
            visivel
              ? "pointer-events-none translate-y-2 scale-90 opacity-0"
              : "translate-y-0 scale-100 opacity-100 [transition-delay:70ms]"
          }`}
        >
          {iconeAtual === Home ? (
            <Home size={22} strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <Mic size={22} strokeWidth={1.75} aria-hidden="true" />
          )}
        </button>
      )}
    </>
  );
}
