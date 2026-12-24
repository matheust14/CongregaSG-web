import { useRef } from "react";
import { ChevronDown } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import ProfileMenu from "./ProfileMenu";
import HomeSearch from "./HomeSearch";

interface HomeHeaderProps {
  perfilAberto: boolean;
  onAlternarPerfil: () => void;
  onFecharPerfil: () => void;
}

export default function HomeHeader({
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
            className="glass flex h-10 items-center gap-1 rounded-xl py-1 pl-1 pr-1.5 transition-[color,transform] duration-(--dur-fast) ease-(--ease-out) hover:text-ink focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35"
          >
            {loading ? (
              <span className="h-9 w-9 animate-pulse rounded-xl bg-slate-200" />
            ) : (
              <span className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl bg-[linear-gradient(135deg,#3B9BE8,#1E6FC0)] text-sm font-semibold text-white">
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

      <div className="flex h-16 items-center gap-1 px-4">
        <h1 className="truncate text-lg font-semibold tracking-tight text-ink focus:outline-none sm:text-xl">
          Congregação Sul Guará
        </h1>
        <HomeSearch />
      </div>
    </header>
  );
}
