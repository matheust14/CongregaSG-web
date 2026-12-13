import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Construction } from "lucide-react";

interface PlaceholderPageProps {
  titulo: string;
}

export default function PlaceholderPage({ titulo }: PlaceholderPageProps) {
  const navigate = useNavigate();

  useEffect(() => {
    document.title = `${titulo} — Congregação Sul Guará`;
  }, [titulo]);

  return (
    <div className="flex min-h-dvh flex-col bg-page">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-14 max-w-md items-center px-4">
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label="Voltar"
            className="flex h-11 w-11 items-center justify-center rounded-full text-ink transition-colors hover:bg-slate-100"
          >
            <ArrowLeft size={22} />
          </button>
          <h1 className="flex-1 text-center text-lg font-semibold text-ink">
            {titulo}
          </h1>
          <span className="w-11" />
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
        <Construction size={40} className="text-slate-300" />
        <p className="text-base font-semibold text-ink">
          Esta seção está em construção
        </p>
        <p className="text-sm text-slate-500">
          Em breve você poderá gerenciar {titulo.toLowerCase()} por aqui.
        </p>
      </main>
    </div>
  );
}
