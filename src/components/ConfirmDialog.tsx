import { useEffect } from "react";
import { Loader2 } from "lucide-react";

interface ConfirmDialogProps {
  aberto: boolean;
  titulo: string;
  mensagem: string;
  textoConfirmar?: string;
  processando?: boolean;
  onConfirmar: () => void;
  onCancelar: () => void;
}

export default function ConfirmDialog({
  aberto,
  titulo,
  mensagem,
  textoConfirmar = "Confirmar",
  processando = false,
  onConfirmar,
  onCancelar,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!aberto) return;
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !processando) onCancelar();
    };
    document.addEventListener("keydown", aoTeclar);
    return () => document.removeEventListener("keydown", aoTeclar);
  }, [aberto, processando, onCancelar]);

  if (!aberto) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        aria-hidden="true"
        onClick={() => !processando && onCancelar()}
        className="absolute inset-0 bg-slate-900/50"
      />
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-titulo"
        className="animate-card-in relative w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl"
      >
        <h2 id="confirm-titulo" className="text-lg font-bold text-ink">
          {titulo}
        </h2>
        <p className="mt-2 text-sm text-slate-600">{mensagem}</p>
        <div className="mt-6 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancelar}
            disabled={processando}
            className="rounded-full px-5 py-2.5 text-sm font-semibold text-ink-soft transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-active/40 disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirmar}
            disabled={processando}
            className="flex items-center gap-2 rounded-full bg-danger px-5 py-2.5 text-sm font-bold text-white transition-all hover:bg-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger/50 active:scale-[0.98] disabled:opacity-60"
          >
            {processando && <Loader2 size={15} className="animate-spin" />}
            {textoConfirmar}
          </button>
        </div>
      </div>
    </div>
  );
}
