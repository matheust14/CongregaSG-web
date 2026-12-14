import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ChevronsLeft, ChevronsRight, LogOut, User } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../Toast";
import ConfirmDialog from "../ConfirmDialog";

interface AppHeaderProps {
  /** Exibe o botão de recolher/expandir (somente tablet). */
  mostrarToggle: boolean;
  recolhida: boolean;
  onAlternar: () => void;
}

function infoPagina(pathname: string): { titulo: string; breadcrumb: string } {
  if (pathname === "/") {
    return { titulo: "Início", breadcrumb: "Congregação Sul Guará / Início" };
  }
  if (pathname.startsWith("/arranjo-oradores")) {
    return {
      titulo: "Temas de discursos",
      breadcrumb:
        "Congregação Sul Guará / Arranjo de Oradores / Temas de discursos",
    };
  }
  if (pathname.startsWith("/diagnostico")) {
    return { titulo: "Diagnóstico", breadcrumb: "Congregação Sul Guará / Diagnóstico" };
  }
  return { titulo: "Congregação Sul Guará", breadcrumb: "Congregação Sul Guará" };
}

export default function AppHeader({
  mostrarToggle,
  recolhida,
  onAlternar,
}: AppHeaderProps) {
  const { user, dadosUsuario, logout } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuAberto, setMenuAberto] = useState(false);
  const [confirmarSair, setConfirmarSair] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const { titulo, breadcrumb } = infoPagina(location.pathname);

  const nome =
    (dadosUsuario?.nome as string | undefined) ??
    user?.displayName ??
    user?.email ??
    "";
  const primeiroNome = nome.trim().split(/\s+/)[0] ?? "";
  const fotoUrl =
    user?.photoURL ?? (dadosUsuario?.fotoUrl as string | undefined) ?? null;
  const inicial = nome.trim().charAt(0).toUpperCase() || "?";

  // Fecha o menu ao clicar fora ou pressionar ESC
  useEffect(() => {
    if (!menuAberto) return;
    const aoClicar = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuAberto(false);
      }
    };
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuAberto(false);
    };
    document.addEventListener("mousedown", aoClicar);
    document.addEventListener("keydown", aoTeclar);
    return () => {
      document.removeEventListener("mousedown", aoClicar);
      document.removeEventListener("keydown", aoTeclar);
    };
  }, [menuAberto]);

  const handleSair = async () => {
    setConfirmarSair(false);
    setMenuAberto(false);
    await logout();
    toast("info", "Sessão encerrada.");
    navigate("/login");
  };

  return (
    <header className="sticky top-0 z-20 hidden h-[72px] shrink-0 items-center gap-3 border-b border-line bg-white px-6 md:flex">
      {mostrarToggle && (
        <button
          type="button"
          onClick={onAlternar}
          aria-label={recolhida ? "Expandir menu" : "Recolher menu"}
          className="flex h-9 w-9 items-center justify-center rounded-[12px] text-ink-soft transition-[background-color,color,transform] duration-(--dur-fast) ease-(--ease-out) hover:bg-page hover:text-ink focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35 active:scale-95"
        >
          {recolhida ? (
            <ChevronsRight size={18} />
          ) : (
            <ChevronsLeft size={18} />
          )}
        </button>
      )}

      <div className="min-w-0">
        <h1 className="truncate text-[17px] font-bold tracking-tight text-ink">
          {titulo}
        </h1>
        <p className="truncate text-xs text-ink-faint">{breadcrumb}</p>
      </div>

      {/* Chip do usuário + menu suspenso */}
      <div ref={menuRef} className="relative ml-auto">
        <button
          type="button"
          onClick={() => setMenuAberto((v) => !v)}
          aria-haspopup="menu"
          aria-expanded={menuAberto}
          aria-label="Menu do usuário"
          className="flex h-11 items-center gap-2.5 rounded-full py-1 pl-1 pr-3 transition-colors duration-(--dur-fast) hover:bg-page focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35"
        >
          <span className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-[linear-gradient(135deg,#3B9BE8,#1E6FC0)] text-sm font-semibold text-white">
            {fotoUrl ? (
              <img src={fotoUrl} alt="" className="h-full w-full object-cover" />
            ) : (
              inicial
            )}
          </span>
          <span className="hidden max-w-[140px] truncate text-sm font-semibold text-ink sm:block">
            {primeiroNome || nome}
          </span>
        </button>

        {menuAberto && (
          <div
            role="menu"
            className="animate-scale-in absolute right-0 top-full z-30 mt-2 w-52 overflow-hidden rounded-2xl border border-line bg-white py-1.5 shadow-[0_8px_30px_rgba(16,24,40,0.12)]"
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMenuAberto(false);
                toast("info", "Em breve.");
              }}
              className="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-ink-body transition-colors duration-(--dur-fast) hover:bg-page"
            >
              <User size={16} className="text-ink-soft" />
              Meu perfil
            </button>
            <div className="my-1 border-t border-line" />
            <button
              type="button"
              role="menuitem"
              onClick={() => setConfirmarSair(true)}
              className="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm font-semibold text-danger transition-colors duration-(--dur-fast) hover:bg-danger-soft"
            >
              <LogOut size={16} />
              Sair
            </button>
          </div>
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
    </header>
  );
}
