import { useEffect, useRef, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import {
  FileText,
  Home,
  Mic,
  type LucideIcon,
} from "lucide-react";

interface SubItem {
  label: string;
  to: string;
  Icon: LucideIcon;
}

const SUBITENS: SubItem[] = [
  { label: "Temas de discursos", to: "/arranjo-oradores/temas", Icon: FileText },
];

const classeItem = (ativo: boolean) =>
  `flex min-w-[76px] flex-col items-center gap-0.5 rounded-2xl px-3 py-1.5 text-[11px] font-semibold transition-[transform,background-color,color] duration-(--dur-base) ease-(--ease-out) ${
    ativo
      ? "-translate-y-1 bg-brand-tint text-[#2b7bd6]"
      : "text-ink-faint hover:text-ink-soft"
  }`;

export default function BottomNav() {
  const location = useLocation();
  const [painelAberto, setPainelAberto] = useState(false);
  const navRef = useRef<HTMLDivElement>(null);

  const emInicio = location.pathname === "/";
  const emArranjo = location.pathname.startsWith("/arranjo-oradores");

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

  return (
    <nav
      aria-label="Navegação principal"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(16px+env(safe-area-inset-bottom))] z-40 flex justify-center px-4"
    >
      <div
        ref={navRef}
        className="pointer-events-auto relative flex items-center gap-1 rounded-[28px] border border-white/60 bg-white/70 px-2 py-2 shadow-[0_8px_30px_rgba(43,127,212,0.18),0_2px_8px_rgba(16,24,40,0.06)] backdrop-blur-xl"
      >
        <NavLink
          to="/"
          end
          aria-current={emInicio ? "page" : undefined}
          className={classeItem(emInicio)}
        >
          <Home size={20} strokeWidth={1.75} aria-hidden="true" />
          Início
        </NavLink>

        <button
          type="button"
          onClick={() => setPainelAberto((v) => !v)}
          aria-expanded={painelAberto}
          aria-haspopup="menu"
          className={classeItem(emArranjo || painelAberto)}
        >
          <Mic size={20} strokeWidth={1.75} aria-hidden="true" />
          Oradores
        </button>

        {/* Mini painel flutuante acima da barra */}
        {painelAberto && (
          <div
            role="menu"
            aria-label="Arranjo de Oradores"
            className="absolute bottom-[calc(100%+12px)] left-1/2 w-max min-w-[200px] -translate-x-1/2 animate-scale-in rounded-2xl border border-white/60 bg-white/85 p-1.5 shadow-[0_12px_40px_rgba(43,127,212,0.20),0_2px_8px_rgba(16,24,40,0.08)] backdrop-blur-xl"
          >
            {SUBITENS.map(({ label, to, Icon }) => (
              <NavLink
                key={to}
                to={to}
                role="menuitem"
                onClick={() => setPainelAberto(false)}
                className={({ isActive }) =>
                  `flex min-h-11 items-center gap-3 rounded-xl px-3.5 text-sm font-semibold transition-colors duration-(--dur-fast) ${
                    isActive
                      ? "bg-brand-tint text-[#2b7bd6]"
                      : "text-ink-body hover:bg-page"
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
    </nav>
  );
}
