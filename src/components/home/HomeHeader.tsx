import { Menu } from "lucide-react";

interface HomeHeaderProps {
  onAbrirMenu: () => void;
}

export default function HomeHeader({ onAbrirMenu }: HomeHeaderProps) {
  return (
    <header className="fixed inset-x-0 top-0 z-30 border-b border-line bg-white/80 backdrop-blur-md">
      <div className="relative mx-auto flex h-16 max-w-[520px] items-center justify-center px-4">
        <button
          type="button"
          onClick={onAbrirMenu}
          aria-label="Abrir menu"
          className="absolute left-4 flex h-10 w-10 items-center justify-center rounded-full text-ink transition-all duration-200 ease-out hover:bg-[#f1f5f9] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35 active:scale-95"
        >
          <Menu size={22} strokeWidth={2.2} />
        </button>
        <h1 className="text-xl font-semibold tracking-tight text-ink">
          Congregação Sul Guará
        </h1>
      </div>
    </header>
  );
}
