import { Menu } from "lucide-react";

interface HomeHeaderProps {
  onAbrirMenu: () => void;
}

export default function HomeHeader({ onAbrirMenu }: HomeHeaderProps) {
  return (
    <header className="fixed inset-x-0 top-0 z-30 border-b border-slate-200 bg-white">
      <div className="relative mx-auto flex h-14 max-w-md items-center justify-center px-4">
        <button
          type="button"
          onClick={onAbrirMenu}
          aria-label="Abrir menu"
          className="absolute left-4 flex h-11 w-11 items-center justify-center rounded-full text-ink transition-all duration-200 ease-smooth hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-active/40 active:scale-95"
        >
          <Menu size={24} strokeWidth={2.2} />
        </button>
        <h1 className="text-xl font-semibold text-ink">Congregação Sul Guará</h1>
      </div>
    </header>
  );
}
