import { useEffect, useState } from "react";
import { X } from "lucide-react";
import type { Designacao } from "../../types/designacao";

interface DesignacaoDetalheProps {
  designacao: Designacao | null;
  respondendo: boolean;
  onFechar: () => void;
  onResponder: (status: "aceito" | "recusado") => void;
}

function formatarData(data: Designacao["data"]): string {
  if (!data) return "—";
  const d =
    typeof data.toDate === "function"
      ? data.toDate()
      : new Date((data as { seconds?: number }).seconds! * 1000);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    weekday: "long",
  });
}

export default function DesignacaoDetalhe({
  designacao,
  respondendo,
  onFechar,
  onResponder,
}: DesignacaoDetalheProps) {
  const [montado, setMontado] = useState(false);

  useEffect(() => {
    if (designacao) {
      const id = requestAnimationFrame(() => setMontado(true));
      return () => cancelAnimationFrame(id);
    }
    setMontado(false);
  }, [designacao]);

  useEffect(() => {
    if (!designacao) return;
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === "Escape") onFechar();
    };
    document.addEventListener("keydown", aoTeclar);
    return () => document.removeEventListener("keydown", aoTeclar);
  }, [designacao, onFechar]);

  if (!designacao) return null;

  const pendente = designacao.status.toLowerCase() === "pendente";

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <div
        aria-hidden="true"
        onClick={onFechar}
        className={`absolute inset-0 bg-slate-900/50 transition-opacity duration-300 ease-smooth ${
          montado ? "opacity-100" : "opacity-0"
        }`}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Detalhes da designação ${designacao.tipo}`}
        className={`relative mx-4 w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl transition-all duration-300 ease-smooth ${
          montado ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
        }`}
      >
        <button
          type="button"
          onClick={onFechar}
          aria-label="Fechar"
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-100 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-active/40"
        >
          <X size={18} />
        </button>

        <h3 className="text-lg font-bold text-ink">{designacao.tipo}</h3>
        <p className="mt-1 text-sm font-medium text-brand">
          {formatarData(designacao.data)}
        </p>
        <p className="mt-3 text-sm text-slate-500">
          Status:{" "}
          <span className="font-semibold text-ink">
            {designacao.status === "pendente"
              ? "Aceite pendente"
              : designacao.status}
          </span>
        </p>

        {pendente && (
          <div className="mt-5 flex flex-col gap-2.5">
            <button
              type="button"
              disabled={respondendo}
              onClick={() => onResponder("aceito")}
              className="flex h-12 w-full items-center justify-center rounded-full bg-brand text-[15px] font-bold text-white transition-all duration-200 ease-smooth hover:bg-blue-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-active/50 active:scale-[0.98] disabled:opacity-60"
            >
              {respondendo ? "Salvando..." : "Aceitar"}
            </button>
            <button
              type="button"
              disabled={respondendo}
              onClick={() => onResponder("recusado")}
              className="flex h-12 w-full items-center justify-center rounded-full border border-slate-200 bg-white text-[15px] font-bold text-slate-600 transition-all duration-200 ease-smooth hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400/40 active:scale-[0.98] disabled:opacity-60"
            >
              Recusar
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
