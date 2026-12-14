import { useEffect, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  ChevronDown,
  ChevronsLeft,
  ChevronsRight,
  FileText,
  Home,
  LogOut,
  Mic,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../Toast";
import ConfirmDialog from "../ConfirmDialog";

interface ItemFilho {
  label: string;
  to: string;
  Icon: LucideIcon;
}

interface ItemMenu {
  label: string;
  to?: string;
  Icon: LucideIcon;
  children?: ItemFilho[];
}

const ITENS: ItemMenu[] = [
  { label: "Início", to: "/", Icon: Home },
  {
    label: "Arranjo de Oradores",
    Icon: Mic,
    children: [
      { label: "Temas de discursos", to: "/arranjo-oradores/temas", Icon: FileText },
    ],
  },
];

const CHAVE_ACORDEAO = "sidebar-expandido";

interface AppSidebarProps {
  /** true = modo tablet recolhido (só ícones). Desktop sempre expandido. */
  recolhida: boolean;
  /** true em telas >= 1200px (desktop). */
  ehDesktop: boolean;
  onAlternar: () => void;
}

export default function AppSidebar({
  recolhida,
  ehDesktop,
  onAlternar,
}: AppSidebarProps) {
  const { user, dadosUsuario, logout } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [expandido, setExpandidoState] = useState<string | null>(() => {
    try {
      return sessionStorage.getItem(CHAVE_ACORDEAO);
    } catch {
      return null;
    }
  });
  const [confirmarSair, setConfirmarSair] = useState(false);
  // No tablet recolhido, passar o mouse expande temporariamente
  const [hoverExpand, setHoverExpand] = useState(false);
  const expandida = !recolhida || hoverExpand;

  const setExpandido = (v: string | null) => {
    setExpandidoState(v);
    try {
      if (v) sessionStorage.setItem(CHAVE_ACORDEAO, v);
      else sessionStorage.removeItem(CHAVE_ACORDEAO);
    } catch {
      /* storage indisponível */
    }
  };

  const nome =
    (dadosUsuario?.nome as string | undefined) ??
    user?.displayName ??
    user?.email ??
    "";
  const email =
    (dadosUsuario?.email as string | undefined) ?? user?.email ?? "";
  const fotoUrl =
    user?.photoURL ?? (dadosUsuario?.fotoUrl as string | undefined) ?? null;
  const inicial = nome.trim().charAt(0).toUpperCase() || "?";

  // Abre o acordeão automaticamente em rotas filhas
  useEffect(() => {
    if (location.pathname.startsWith("/arranjo-oradores")) {
      setExpandido("Arranjo de Oradores");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  const handleSair = async () => {
    setConfirmarSair(false);
    await logout();
    toast("info", "Sessão encerrada.");
    navigate("/login");
  };

  const emRotaArranjo = location.pathname.startsWith("/arranjo-oradores");

  const classesItem =
    "relative flex min-h-12 w-full items-center gap-3 rounded-[14px] px-3 text-left text-[14px] font-semibold transition-colors duration-(--dur-fast) ease-(--ease-out)";

  const avatar = (tam: string, fonte: string) => (
    <div
      className={`flex ${tam} shrink-0 items-center justify-center overflow-hidden rounded-full bg-[linear-gradient(135deg,#3B9BE8,#1E6FC0)] ${fonte}`}
    >
      {fotoUrl ? (
        <img src={fotoUrl} alt="" className="h-full w-full object-cover" />
      ) : (
        <span className="font-semibold text-white">{inicial}</span>
      )}
    </div>
  );

  const barraAtiva = (ativo: boolean) => (
    <span
      aria-hidden="true"
      className={`absolute left-0 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-full bg-brand transition-[opacity,scale] duration-[280ms] ease-(--ease-out) ${
        ativo ? "scale-y-100 opacity-100" : "scale-y-50 opacity-0"
      }`}
    />
  );

  return (
    <aside
      onMouseEnter={() => recolhida && setHoverExpand(true)}
      onMouseLeave={() => setHoverExpand(false)}
      className={`hidden h-dvh shrink-0 flex-col border-r border-line bg-white transition-[width] duration-300 ease-(--ease-out) md:flex ${
        expandida ? "w-[272px]" : "w-[76px]"
      }`}
    >
      {/* Marca */}
      <div
        className={`flex h-16 shrink-0 items-center border-b border-line ${
          expandida ? "gap-3 px-4" : "justify-center px-2"
        }`}
      >
        <img src="/icon.svg" alt="" className="h-9 w-9 shrink-0 rounded-xl" />
        {expandida && (
          <span className="truncate text-[15px] font-bold tracking-tight text-ink">
            Congregação Sul Guará
          </span>
        )}
      </div>

      {/* Perfil */}
      {!expandida ? (
        <div className="flex justify-center border-b border-line px-2 py-4">
          <div title={`${nome} — ${email}`}>
            {avatar("h-12 w-12 text-base", "")}
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-3 border-b border-line px-4 py-4">
          {avatar("h-12 w-12 text-base", "")}
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-semibold text-ink">{nome}</p>
            <p className="truncate text-xs text-ink-soft">{email}</p>
          </div>
        </div>
      )}

      {/* Alternar (tablet) */}
      {!ehDesktop && (
        <button
          type="button"
          onClick={onAlternar}
          aria-label={recolhida ? "Expandir menu" : "Recolher menu"}
          className={`mx-3 mt-3 flex h-9 items-center justify-center gap-2 rounded-[12px] text-xs font-semibold text-ink-soft transition-colors duration-(--dur-fast) hover:bg-page focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35 ${
            recolhida ? "px-0" : "px-3"
          }`}
        >
          {recolhida ? (
            <ChevronsRight size={16} />
          ) : (
            <>
              <ChevronsLeft size={16} />
              Recolher
              <kbd className="rounded border border-line bg-page px-1 text-[10px] font-bold text-ink-faint">
                [
              </kbd>
            </>
          )}
        </button>
      )}

      {/* Navegação */}
      {!expandida ? (
        <nav
          aria-label="Menu lateral"
          className="flex flex-1 flex-col items-center gap-1 overflow-y-auto px-2 py-3"
        >
          {ITENS.map((item) => {
            if (item.children) {
              const aberto = expandido === item.label;
              return (
                <div key={item.label} className="flex flex-col items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setExpandido(aberto ? null : item.label)}
                    aria-expanded={aberto}
                    aria-label={item.label}
                    title={item.label}
                    className={`relative flex h-11 w-11 items-center justify-center rounded-[14px] transition-colors duration-(--dur-fast) ${
                      emRotaArranjo
                        ? "bg-brand-tint text-brand-hover"
                        : "text-ink-body hover:bg-page"
                    }`}
                  >
                    {barraAtiva(emRotaArranjo)}
                    <item.Icon size={22} strokeWidth={1.75} />
                  </button>
                  {aberto &&
                    item.children.map((filho) => (
                      <NavLink
                        key={filho.to}
                        to={filho.to}
                        aria-label={filho.label}
                        title={filho.label}
                        className={({ isActive }) =>
                          `relative flex h-10 w-10 items-center justify-center rounded-[12px] transition-colors duration-(--dur-fast) ${
                            isActive
                              ? "bg-brand-tint text-brand-hover"
                              : "text-ink-soft hover:bg-page hover:text-ink"
                          }`
                        }
                      >
                        {({ isActive }) => (
                          <>
                            {barraAtiva(isActive)}
                            <filho.Icon size={18} strokeWidth={1.75} />
                          </>
                        )}
                      </NavLink>
                    ))}
                </div>
              );
            }
            return (
              <NavLink
                key={item.label}
                to={item.to!}
                end
                aria-label={item.label}
                title={item.label}
                className={({ isActive }) =>
                  `relative flex h-11 w-11 items-center justify-center rounded-[14px] transition-colors duration-(--dur-fast) ${
                    isActive
                      ? "bg-brand-tint text-brand-hover"
                      : "text-ink-body hover:bg-page"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {barraAtiva(isActive)}
                    <item.Icon size={22} strokeWidth={1.75} />
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>
      ) : (
        <nav
          aria-label="Menu lateral"
          className="mt-3 flex-1 overflow-y-auto px-3 pb-3"
        >
          {ITENS.map((item) => {
            if (item.children) {
              const abertoAcordeao = expandido === item.label;
              return (
                <div key={item.label} className="mb-1">
                  <button
                    type="button"
                    onClick={() =>
                      setExpandido(abertoAcordeao ? null : item.label)
                    }
                    aria-expanded={abertoAcordeao}
                    className={`${classesItem} ${
                      emRotaArranjo
                        ? "bg-brand-tint text-brand-hover"
                        : "text-ink-body hover:bg-page"
                    }`}
                  >
                    {barraAtiva(emRotaArranjo)}
                    <item.Icon
                      size={22}
                      strokeWidth={1.75}
                      className="shrink-0"
                    />
                    <span className="flex-1">{item.label}</span>
                    <ChevronDown
                      size={18}
                      strokeWidth={2}
                      className={`text-ink-faint transition-transform duration-(--dur-base) ease-(--ease-in-out) ${
                        abertoAcordeao ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  <div
                    className={`grid transition-[grid-template-rows,opacity] duration-(--dur-base) ease-(--ease-in-out) ${
                      abertoAcordeao
                        ? "grid-rows-[1fr] opacity-100"
                        : "grid-rows-[0fr] opacity-0"
                    }`}
                  >
                    <div className="overflow-hidden">
                      <div className="mb-1 ml-8 mt-1 flex flex-col gap-0.5 border-l border-line pl-3">
                        {item.children.map((filho) => (
                          <NavLink
                            key={filho.to}
                            to={filho.to}
                            className={({ isActive }) =>
                              `relative flex min-h-11 items-center rounded-lg px-3 text-sm transition-colors duration-(--dur-fast) ${
                                isActive
                                  ? "bg-brand-tint font-semibold text-brand-hover"
                                  : "font-medium text-ink-body hover:bg-page"
                              }`
                            }
                          >
                            {({ isActive }) => (
                              <>
                                {barraAtiva(isActive)}
                                <filho.Icon
                                  size={17}
                                  strokeWidth={1.75}
                                  className="mr-2 shrink-0"
                                />
                                {filho.label}
                              </>
                            )}
                          </NavLink>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              );
            }

            return (
              <NavLink
                key={item.label}
                to={item.to!}
                end
                className={({ isActive }) =>
                  `${classesItem} mb-1 ${
                    isActive
                      ? "bg-brand-tint text-brand-hover"
                      : "text-ink-body hover:bg-page"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {barraAtiva(isActive)}
                    <item.Icon size={22} strokeWidth={1.75} className="shrink-0" />
                    <span className="flex-1">{item.label}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>
      )}

      {/* Sair */}
      <div className="shrink-0 border-t border-line p-3">
        {!expandida ? (
          <button
            type="button"
            onClick={() => setConfirmarSair(true)}
            aria-label="Sair"
            title="Sair"
            className="mx-auto flex h-11 w-11 items-center justify-center rounded-[14px] border border-danger-line bg-danger-soft text-danger transition-[background-color,border-color,color,transform] duration-(--dur-fast) ease-(--ease-out) hover:bg-danger-hover focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-danger/35 active:scale-[0.97]"
          >
            <LogOut size={19} />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmarSair(true)}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-[14px] border border-danger-line bg-danger-soft px-4 text-[14px] font-semibold text-danger transition-[background-color,border-color,color,transform] duration-(--dur-fast) ease-(--ease-out) hover:bg-danger-hover focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-danger/35 active:scale-[0.97]"
          >
            <LogOut size={18} />
            Sair
          </button>
        )}
      </div>

      <ConfirmDialog
        aberto={confirmarSair}
        titulo="Deseja sair?"
        mensagem="Sua sessão será encerrada neste dispositivo."
        textoConfirmar="Sair"
        onConfirmar={() => void handleSair()}
        onCancelar={() => setConfirmarSair(false)}
      />
    </aside>
  );
}
