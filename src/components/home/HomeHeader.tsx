import { useRef, type RefObject } from "react";
import { ChevronDown, X } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import ProfileMenu from "./ProfileMenu";

interface HomeHeaderProps {
  aberto: boolean;
  onAbrirMenu: () => void;
  menuButtonRef?: RefObject<HTMLButtonElement | null>;
  perfilAberto: boolean;
  onAlternarPerfil: () => void;
  onFecharPerfil: () => void;
}

function IconeMenu() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 22 22"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <line x1="3.5" y1="7" x2="18.5" y2="7" />
      <line x1="3.5" y1="15" x2="12" y2="15" />
    </svg>
  );
}

export default function HomeHeader({
  aberto,
  onAbrirMenu,
  menuButtonRef,
  perfilAberto,
  onAlternarPerfil,
  onFecharPerfil,
}: HomeHeaderProps) {
  const { user, dadosUsuario, loading } = useAuth();
  const botaoPerfilRef = useRef<HTMLButtonElement>(null);

  const nome =
    (dadosUsuario?.nome as string | undefined) ??
    user?.displayName ??
    user?.email ??
    "";
  const fotoUrl =
    user?.photoURL ?? (dadosUsuario?.fotoUrl as string | undefined) ?? null;
  const inicial = nome.trim().charAt(0).toUpperCase() || "?";

  return (
    <header className="fixed inset-x-0 top-0 z-30 border-b border-line bg-white/80 backdrop-blur-md">
      <button
        ref={menuButtonRef}
        type="button"
        onClick={onAbrirMenu}
        aria-label="Abrir menu"
        aria-expanded={aberto}
        aria-controls="menu-lateral"
        className="absolute left-4 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-[14px] text-ink transition-[background-color,color,transform] duration-(--dur-fast) ease-(--ease-out) hover:bg-brand-tint hover:text-brand-hover focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35 active:scale-[0.96]"
      >
        {aberto ? (
          <X size={20} strokeWidth={1.75} className="animate-fade-in" aria-hidden="true" />
        ) : (
          <IconeMenu />
        )}
      </button>

      {/* Avatar + menu de perfil */}
      <div className="absolute right-4 top-1/2 -translate-y-1/2">
        <div className="relative">
          <button
            ref={botaoPerfilRef}
            type="button"
            onClick={onAlternarPerfil}
            aria-label="Abrir menu do perfil"
            aria-haspopup="menu"
            aria-expanded={perfilAberto}
            className="flex h-10 items-center gap-1 rounded-full py-1 pl-1 pr-1.5 transition-colors duration-(--dur-fast) ease-(--ease-out) hover:bg-page focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35"
          >
            {loading ? (
              <span className="h-9 w-9 animate-pulse rounded-full bg-slate-200" />
            ) : (
              <span className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-[linear-gradient(135deg,#3B9BE8,#1E6FC0)] text-sm font-semibold text-white">
                {fotoUrl ? (
                  <img src={fotoUrl} alt="" className="h-full w-full object-cover" />
                ) : (
                  inicial
                )}
              </span>
            )}
            <ChevronDown
              size={15}
              strokeWidth={2.5}
              aria-hidden="true"
              className={`hidden text-ink-soft transition-transform duration-(--dur-fast) md:block ${
                perfilAberto ? "rotate-180" : ""
              }`}
            />
          </button>
          <ProfileMenu
            aberto={perfilAberto}
            onFechar={onFecharPerfil}
            botaoRef={botaoPerfilRef}
          />
        </div>
      </div>

      <div className="mx-auto flex h-16 max-w-[520px] items-center justify-center px-4">
        <h1 className="text-xl font-semibold tracking-tight text-ink focus:outline-none">
          Congregação Sul Guará
        </h1>
      </div>
    </header>
  );
}
