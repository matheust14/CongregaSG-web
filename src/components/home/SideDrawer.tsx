import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type RefObject,
  type TouchEvent,
} from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  Camera,
  ChevronDown,
  ChevronRight,
  Home,
  LogOut,
  Mic,
  X,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../Toast";
import ConfirmDialog from "../ConfirmDialog";

interface ItemMenu {
  label: string;
  to?: string;
  Icon: LucideIcon;
  children?: { label: string; to: string }[];
}

interface SideDrawerProps {
  aberto: boolean;
  onFechar: () => void;
  retornoFocoRef?: RefObject<HTMLButtonElement | null>;
}

const ITENS: ItemMenu[] = [
  { label: "Início", to: "/", Icon: Home },
  {
    label: "Arranjo de Oradores",
    Icon: Mic,
    children: [{ label: "Temas de discursos", to: "/arranjo-oradores/temas" }],
  },
];

export default function SideDrawer({
  aberto,
  onFechar,
  retornoFocoRef,
}: SideDrawerProps) {
  const { user, dadosUsuario, logout } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [expandido, setExpandidoState] = useState<string | null>(() => {
    try {
      return sessionStorage.getItem("drawer-expandido");
    } catch {
      return null;
    }
  });
  const setExpandido = (v: string | null) => {
    setExpandidoState(v);
    try {
      if (v) sessionStorage.setItem("drawer-expandido", v);
      else sessionStorage.removeItem("drawer-expandido");
    } catch {
      /* storage indisponível */
    }
  };
  const [confirmarSair, setConfirmarSair] = useState(false);
  const [fotoLocal, setFotoLocal] = useState<string | null>(null);
  const painelRef = useRef<HTMLElement>(null);
  const btnFecharRef = useRef<HTMLButtonElement>(null);
  const inputFotoRef = useRef<HTMLInputElement>(null);
  const touchStartX = useRef<number | null>(null);
  const estavaAberto = useRef(false);

  const nome =
    (dadosUsuario?.nome as string | undefined) ??
    user?.displayName ??
    user?.email ??
    "";
  const email =
    (dadosUsuario?.email as string | undefined) ?? user?.email ?? "";
  const fotoUrlBase =
    user?.photoURL ?? (dadosUsuario?.fotoUrl as string | undefined) ?? null;
  const fotoUrl = fotoLocal ?? fotoUrlBase;
  const inicial = nome.trim().charAt(0).toUpperCase() || "?";

  const aoEscolherFoto = (e: ChangeEvent<HTMLInputElement>) => {
    const arquivo = e.target.files?.[0];
    e.target.value = "";
    if (!arquivo || !arquivo.type.startsWith("image/")) return;
    setFotoLocal(URL.createObjectURL(arquivo));
  };

  useEffect(() => {
    if (!aberto) return;
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onFechar();
        return;
      }
      // Focus trap: mantém Tab/Shift+Tab dentro do painel
      if (e.key === "Tab" && painelRef.current) {
        const focaveis = painelRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        if (focaveis.length === 0) return;
        const primeiro = focaveis[0];
        const ultimo = focaveis[focaveis.length - 1];
        if (e.shiftKey && document.activeElement === primeiro) {
          e.preventDefault();
          ultimo.focus();
        } else if (!e.shiftKey && document.activeElement === ultimo) {
          e.preventDefault();
          primeiro.focus();
        }
      }
    };
    document.addEventListener("keydown", aoTeclar);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", aoTeclar);
      document.body.style.overflow = "";
    };
  }, [aberto, onFechar]);

  // Foco: ao abrir vai para o botão fechar; ao fechar volta ao hambúrguer
  useEffect(() => {
    if (aberto) {
      estavaAberto.current = true;
      btnFecharRef.current?.focus();
    } else if (estavaAberto.current) {
      estavaAberto.current = false;
      retornoFocoRef?.current?.focus();
    }
  }, [aberto, retornoFocoRef]);

  // Swipe para a esquerda fecha o drawer (mobile)
  const aoTocarInicio = (e: TouchEvent<HTMLElement>) => {
    touchStartX.current = e.touches[0].clientX;
  };
  const aoTocarFim = (e: TouchEvent<HTMLElement>) => {
    if (touchStartX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (dx < -50) onFechar();
  };

  // Abre o acordeão automaticamente quando já estamos numa rota filha
  useEffect(() => {
    if (location.pathname.startsWith("/arranjo-oradores")) {
      setExpandido("Arranjo de Oradores");
    }
  }, [location.pathname]);

  const handleSair = async () => {
    setConfirmarSair(false);
    onFechar();
    await logout();
    toast("info", "Sessão encerrada.");
    navigate("/login");
  };

  const emRotaArranjo = location.pathname.startsWith("/arranjo-oradores");

  const classesItem =
    "relative flex min-h-14 w-full items-center gap-3.5 rounded-[14px] px-4 text-left text-[15px] font-semibold transition-colors duration-(--dur-fast) ease-(--ease-out)";

  return (
    <>
      {/* Overlay */}
      <div
        aria-hidden="true"
        onClick={onFechar}
        className={`fixed inset-0 z-40 bg-slate-950/45 backdrop-blur-[2px] transition-opacity duration-(--dur-slow) ease-(--ease-out) ${
          aberto ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      {/* Painel */}
      <aside
        ref={painelRef}
        id="menu-lateral"
        role="dialog"
        aria-label="Menu"
        aria-hidden={!aberto}
        onTouchStart={aoTocarInicio}
        onTouchEnd={aoTocarFim}
        className={`fixed inset-y-0 left-0 z-50 flex w-[340px] max-w-[85vw] flex-col rounded-r-3xl bg-white will-change-transform transition-[transform,box-shadow] duration-(--dur-slow) ease-(--ease-out) ${
          aberto
            ? "translate-x-0 shadow-[8px_0_30px_rgba(16,24,40,0.08)]"
            : "-translate-x-full shadow-none"
        }`}
      >
        {/* Topo: perfil + fechar */}
        <div
          className={`relative flex items-center gap-3.5 border-b border-[#E5E7EB] pb-4 pl-7 pr-5 pt-[calc(20px+env(safe-area-inset-top))] ${
            aberto ? "animate-fade-up" : ""
          }`}
        >
          {/* Avatar com halo + badge de câmera */}
          <div className="relative h-[68px] w-[68px] shrink-0 rounded-full bg-white p-[2px] shadow-[0_4px_12px_rgba(43,127,212,0.25)] ring-2 ring-[#9CC8EE]">
            <button
              type="button"
              onClick={() => inputFotoRef.current?.click()}
              aria-label="Alterar foto de perfil"
              className="block h-full w-full overflow-hidden rounded-full bg-[linear-gradient(135deg,#3B9BE8,#1E6FC0)] transition-transform duration-(--dur-fast) focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35"
            >
              {fotoUrl ? (
                <img
                  src={fotoUrl}
                  alt=""
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="flex h-full w-full items-center justify-center text-[26px] font-semibold text-white">
                  {inicial}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => inputFotoRef.current?.click()}
              aria-label="Alterar foto de perfil"
              className="absolute -bottom-0.5 -right-0.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-white text-brand shadow-sm transition-transform duration-(--dur-fast) hover:scale-110 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35"
            >
              <Camera size={12} strokeWidth={2} />
            </button>
          </div>
          <input
            ref={inputFotoRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={aoEscolherFoto}
          />

          {/* Nome + e-mail */}
          <div className="flex min-w-0 flex-1 flex-col gap-[2px] pr-9">
            <p className="truncate text-base font-semibold text-ink">
              {nome}
            </p>
            <p className="truncate text-[13px] text-[#6B7280]">{email}</p>
          </div>

          <button
            ref={btnFecharRef}
            type="button"
            onClick={onFechar}
            aria-label="Fechar menu"
            className="absolute right-3 top-3 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#6B7280] transition-colors duration-(--dur-fast) hover:bg-[#F3F4F6] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35 active:scale-95"
          >
            <X size={18} strokeWidth={2} />
          </button>
        </div>

        {/* Itens */}
        <nav
          className="mt-3 flex-1 overflow-y-auto px-3 pb-4"
          aria-label="Menu lateral"
        >
          {ITENS.map((item, idx) => {
            const atraso = { animationDelay: `${Math.min(idx, 8) * 40}ms` };
            const anim = aberto ? "animate-slide-left" : "";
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
                    style={atraso}
                    className={`${classesItem} ${anim} ${
                      emRotaArranjo
                        ? "bg-brand-tint text-brand-hover"
                        : "text-ink-body hover:bg-page active:bg-line/60"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`absolute left-0 top-1/2 h-7 w-[3px] -translate-y-1/2 rounded-full bg-brand transition-[opacity,scale] duration-[280ms] ease-(--ease-out) ${
                        emRotaArranjo ? "scale-y-100 opacity-100" : "scale-y-50 opacity-0"
                      }`}
                    />
                    <item.Icon
                      size={22}
                      strokeWidth={1.75}
                      className={`shrink-0 ${emRotaArranjo ? "text-brand-hover" : "text-ink-soft"}`}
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

                  {/* Acordeão com animação de altura */}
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
                            onClick={onFechar}
                            className={({ isActive }) =>
                              `relative flex min-h-11 items-center rounded-lg px-3 text-sm transition-colors duration-(--dur-fast) ${
                                isActive
                                  ? "bg-brand-tint font-semibold text-brand-hover"
                                  : "font-medium text-ink-body hover:bg-page"
                              }`
                            }
                          >
                            {filho.label}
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
                onClick={onFechar}
                style={atraso}
                className={({ isActive }) =>
                  `${classesItem} ${anim} mb-1 ${
                    isActive
                      ? "bg-brand-tint text-brand-hover"
                      : "text-ink-body hover:bg-page active:bg-line/60"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      aria-hidden="true"
                      className={`absolute left-0 top-1/2 h-7 w-[3px] -translate-y-1/2 rounded-full bg-brand transition-[opacity,scale] duration-[280ms] ease-(--ease-out) ${
                        isActive ? "scale-y-100 opacity-100" : "scale-y-50 opacity-0"
                      }`}
                    />
                    <item.Icon
                      size={22}
                      strokeWidth={1.75}
                      className={`shrink-0 ${isActive ? "text-brand-hover" : "text-ink-soft"}`}
                    />
                    <span className="flex-1">{item.label}</span>
                    {isActive ? null : (
                      <ChevronRight
                        size={18}
                        strokeWidth={2}
                        className="text-ink-faint"
                      />
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Rodapé: Sair */}
        <div className="border-t border-line p-4">
          <button
            type="button"
            onClick={() => setConfirmarSair(true)}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-[14px] border border-danger-line bg-danger-soft px-4 text-[15px] font-semibold text-danger transition-[background-color,border-color,color,transform] duration-(--dur-fast) ease-(--ease-out) hover:bg-danger-hover focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-danger/35 active:scale-[0.97]"
          >
            <LogOut size={18} />
            Sair
          </button>
        </div>
      </aside>

      <ConfirmDialog
        aberto={confirmarSair}
        titulo="Deseja sair?"
        mensagem="Sua sessão será encerrada neste dispositivo."
        textoConfirmar="Sair"
        onConfirmar={() => void handleSair()}
        onCancelar={() => setConfirmarSair(false)}
      />
    </>
  );
}
