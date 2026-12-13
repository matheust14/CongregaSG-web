import { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  Camera,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  Church,
  ClipboardList,
  Home,
  LogOut,
  Map,
  Mic,
  ShieldCheck,
  User,
  Users,
  Video,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../Toast";

interface ItemMenu {
  label: string;
  to?: string;
  Icon: LucideIcon;
  children?: { label: string; to: string }[];
  somenteSe?: "secretario" | "admin";
}

interface SideDrawerProps {
  aberto: boolean;
  onFechar: () => void;
}

function temPerfil(perfilId: unknown, alvo: "secretario" | "admin"): boolean {
  if (!Array.isArray(perfilId)) return false;
  const ids = perfilId.map((p) => String(p).toLowerCase());
  if (alvo === "secretario") {
    return ids.some((p) => p.includes("secret"));
  }
  return ids.some((p) => p.includes("admin"));
}

export default function SideDrawer({ aberto, onFechar }: SideDrawerProps) {
  const { user, dadosUsuario, logout } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [expandido, setExpandido] = useState<string | null>(null);

  const nome =
    (dadosUsuario?.nome as string | undefined) ??
    user?.displayName ??
    user?.email ??
    "";
  const email =
    (dadosUsuario?.email as string | undefined) ?? user?.email ?? "";
  const fotoUrl =
    user?.photoURL ?? (dadosUsuario?.fotoUrl as string | undefined) ?? null;
  const perfilId = dadosUsuario?.perfilId;

  const itens: ItemMenu[] = [
    { label: "Início", to: "/", Icon: Home },
    { label: "Grupos de Serviço", to: "/grupos", Icon: Users },
    { label: "Territórios", to: "/territorios", Icon: Map },
    { label: "Congregação", to: "/congregacao", Icon: Church },
    {
      label: "Arranjo de Oradores",
      Icon: Mic,
      children: [{ label: "Temas de discursos", to: "/temas" }],
    },
    { label: "Reuniões", to: "/reunioes", Icon: Video },
    { label: "Secretário", to: "/secretario", Icon: ClipboardList, somenteSe: "secretario" },
    { label: "Administração", to: "/administracao", Icon: ShieldCheck, somenteSe: "admin" },
    { label: "Meu Perfil", to: "/perfil", Icon: User },
  ];

  useEffect(() => {
    if (!aberto) return;
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === "Escape") onFechar();
    };
    document.addEventListener("keydown", aoTeclar);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", aoTeclar);
      document.body.style.overflow = "";
    };
  }, [aberto, onFechar]);

  const handleSair = async () => {
    onFechar();
    await logout();
    toast("info", "Sessão encerrada.");
    navigate("/login");
  };

  const itemVisivel = (item: ItemMenu) =>
    !item.somenteSe || temPerfil(perfilId, item.somenteSe);

  return (
    <>
      {/* Overlay */}
      <div
        aria-hidden="true"
        onClick={onFechar}
        className={`fixed inset-0 z-40 bg-slate-900/50 transition-opacity duration-300 ease-smooth ${
          aberto ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      {/* Painel */}
      <aside
        role="dialog"
        aria-label="Menu"
        aria-hidden={!aberto}
        className={`fixed inset-y-0 left-0 z-50 flex w-[75%] max-w-xs flex-col rounded-tr-3xl bg-white shadow-2xl transition-transform duration-300 ease-smooth ${
          aberto ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Topo: fechar + perfil */}
        <div className="flex items-start justify-between px-5 pt-5">
          <div className="flex flex-col items-center gap-2">
            <div className="relative">
              <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-2 border-brand bg-brand-tint">
                {fotoUrl ? (
                  <img src={fotoUrl} alt="" className="h-full w-full object-cover" />
                ) : (
                  <User size={44} className="text-brand" />
                )}
              </div>
              <span
                aria-hidden="true"
                className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-brand text-white"
              >
                <Camera size={14} />
              </span>
            </div>
            <p className="max-w-full truncate text-center text-base font-bold text-ink">
              {nome}
            </p>
            <p className="max-w-full truncate text-center text-xs text-slate-500">
              {email}
            </p>
          </div>
          <button
            type="button"
            onClick={onFechar}
            aria-label="Fechar menu"
            className="flex h-11 w-11 items-center justify-center rounded-full text-ink-soft transition-all duration-200 ease-smooth hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-active/40 active:scale-95"
          >
            <ChevronLeft size={24} />
          </button>
        </div>

        <div className="mx-5 mt-4 border-t border-slate-100" />

        {/* Itens */}
        <nav className="mt-3 flex-1 overflow-y-auto px-3 pb-4" aria-label="Menu lateral">
          {itens.filter(itemVisivel).map((item) => {
            const classesBase =
              "flex min-h-16 w-full items-center gap-3 rounded-2xl px-4 text-left text-[15px] font-semibold transition-all duration-200 ease-smooth";

            if (item.children) {
              const abertoAcordeao = expandido === item.label;
              return (
                <div key={item.label}>
                  <button
                    type="button"
                    onClick={() => setExpandido(abertoAcordeao ? null : item.label)}
                    aria-expanded={abertoAcordeao}
                    className={`${classesBase} text-ink hover:bg-slate-50 active:bg-slate-100`}
                  >
                    <item.Icon size={20} className="shrink-0 text-ink-soft" />
                    <span className="flex-1">{item.label}</span>
                    <ChevronDown
                      size={18}
                      className={`text-slate-400 transition-transform duration-200 ease-smooth ${
                        abertoAcordeao ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {abertoAcordeao && (
                    <div className="ml-8 mt-1 flex flex-col gap-1">
                      {item.children.map((filho) => (
                        <NavLink
                          key={filho.to}
                          to={filho.to}
                          onClick={onFechar}
                          className="flex min-h-11 items-center rounded-xl px-4 text-sm font-medium text-ink-soft transition-colors hover:bg-slate-50 hover:text-ink"
                        >
                          {filho.label}
                        </NavLink>
                      ))}
                    </div>
                  )}
                </div>
              );
            }

            return (
              <NavLink
                key={item.label}
                to={item.to!}
                end={item.to === "/"}
                onClick={onFechar}
                className={({ isActive }) =>
                  `${classesBase} ${
                    isActive
                      ? "bg-brand-tint text-brand"
                      : "text-ink hover:bg-slate-50 active:bg-slate-100"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <item.Icon
                      size={20}
                      className={`shrink-0 ${isActive ? "text-brand" : "text-ink-soft"}`}
                    />
                    <span className="flex-1">{item.label}</span>
                    {isActive ? null : (
                      <ChevronRight size={18} className="text-slate-300" />
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Rodapé: Sair */}
        <div className="border-t border-slate-100 p-4">
          <button
            type="button"
            onClick={() => void handleSair()}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-danger-soft px-4 text-[15px] font-bold text-danger transition-all duration-200 ease-smooth hover:bg-red-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger/40 active:scale-[0.99]"
          >
            <LogOut size={18} />
            Sair
          </button>
        </div>
      </aside>
    </>
  );
}
