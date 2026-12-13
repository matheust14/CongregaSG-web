import { NavLink } from "react-router-dom";
import {
  CalendarCheck,
  CalendarDays,
  Home,
  Map,
  Newspaper,
} from "lucide-react";

interface BottomNavProps {
  designacoesPendentes: number;
}

const ITENS = [
  { to: "/", label: "Início", Icon: Home, end: true },
  { to: "/eventos", label: "Eventos", Icon: CalendarDays, end: false },
  { to: "/territorios", label: "Territórios", Icon: Map, end: false },
  { to: "/designacoes", label: "Designações", Icon: CalendarCheck, end: false, badge: true },
  { to: "/anuncios", label: "Anúncios", Icon: Newspaper, end: false },
];

export default function BottomNav({ designacoesPendentes }: BottomNavProps) {
  return (
    <nav
      aria-label="Navegação principal"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white"
    >
      <div className="mx-auto flex h-16 max-w-md items-stretch justify-around">
        {ITENS.map(({ to, label, Icon, end, badge }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `relative flex flex-1 flex-col items-center justify-center gap-0.5 text-[11px] transition-colors duration-200 ease-smooth ${
                isActive
                  ? "font-bold text-brand-active"
                  : "font-medium text-ink-soft"
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span className="relative">
                  <Icon
                    size={22}
                    strokeWidth={isActive ? 2.4 : 2}
                    className="transition-transform duration-200 ease-smooth"
                  />
                  {badge && designacoesPendentes > 0 && (
                    <span
                      aria-label={`${designacoesPendentes} designações pendentes`}
                      className="absolute -right-2.5 -top-1.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold leading-none text-white"
                    >
                      {designacoesPendentes > 9 ? "9+" : designacoesPendentes}
                    </span>
                  )}
                </span>
                {label}
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
