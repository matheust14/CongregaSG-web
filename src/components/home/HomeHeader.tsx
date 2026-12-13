import type { RefObject } from "react";
import { X } from "lucide-react";

interface HomeHeaderProps {
  aberto: boolean;
  onAbrirMenu: () => void;
  menuButtonRef?: RefObject<HTMLButtonElement | null>;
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
}: HomeHeaderProps) {
  return (
    <header className="fixed inset-x-0 top-0 z-30 border-b border-line bg-white/80 backdrop-blur-md">
      <div className="relative mx-auto flex h-16 max-w-[520px] items-center justify-center px-4">
        <button
          ref={menuButtonRef}
          type="button"
          onClick={onAbrirMenu}
          aria-label="Abrir menu"
          aria-expanded={aberto}
          aria-controls="menu-lateral"
          className="absolute left-4 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-[14px] border border-line bg-page text-ink transition-all duration-200 ease-out hover:border-brand-tint hover:bg-brand-tint hover:text-brand-hover focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35 active:scale-[0.96]"
        >
          {aberto ? (
            <X
              size={20}
              strokeWidth={1.75}
              className="animate-fade-in"
              aria-hidden="true"
            />
          ) : (
            <IconeMenu />
          )}
        </button>
        <h1 className="text-xl font-semibold tracking-tight text-ink">
          Congregação Sul Guará
        </h1>
      </div>
    </header>
  );
}
