import { useNavigate } from "react-router-dom";
import { ArrowLeft, Settings } from "lucide-react";
import { usePageMeta } from "../hooks/usePageMeta";

export default function ConfiguracoesPage() {
  usePageMeta("Configurações");
  const navigate = useNavigate();

  const aoVoltar = () => {
    const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0;
    if (idx > 0) navigate(-1);
    else navigate("/");
  };

  return (
    <div className="animate-fade-up min-h-dvh bg-page">
      <header className="fixed inset-x-0 top-0 z-30 border-b border-line bg-white/80 backdrop-blur-md">
        <div className="relative mx-auto flex h-16 max-w-md items-center justify-center px-4">
          <button
            type="button"
            onClick={aoVoltar}
            aria-label="Voltar"
            className="absolute left-4 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-[14px] text-ink transition-[background-color,color,transform] duration-(--dur-fast) ease-(--ease-out) hover:bg-brand-tint hover:text-brand-hover focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35 active:scale-95"
          >
            <ArrowLeft size={20} strokeWidth={2} />
          </button>
          <h1 className="text-lg font-semibold tracking-tight text-ink focus:outline-none">
            Configurações
          </h1>
        </div>
      </header>

      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center gap-3 px-6 pt-16 text-center">
        <Settings size={36} className="text-slate-300" />
        <p className="text-base font-bold text-ink">Configurações</p>
        <p className="text-sm text-slate-500">
          Esta tela estará disponível em breve.
        </p>
      </main>
    </div>
  );
}
