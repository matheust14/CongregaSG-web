import { useEffect, useState } from "react";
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
  const [saindo, setSaindo] = useState(false);

  useEffect(() => {
    if (aberto) setSaindo(false);
  }, [aberto]);

  useEffect(() => {
    if (!aberto) return;
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !processando && !saindo) fechar(onCancelar);
    };
    document.addEventListener("keydown", aoTeclar);
    return () => document.removeEventListener("keydown", aoTeclar);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aberto, processando, saindo]);

  if (!aberto) return null;

  // Anima a saída (fade + scale) antes de avisar o pai
  const fechar = (cb: () => void) => {
    if (saindo || processando) return;
    setSaindo(true);
    window.setTimeout(() => {
      setSaindo(false);
      cb();
    }, 160);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        aria-hidden="true"
        onClick={() => fechar(onCancelar)}
        className={`absolute inset-0 bg-slate-900/50 transition-opacity duration-(--dur-base) ease-(--ease-out) ${
          saindo ? "opacity-0" : "opacity-100"
        }`}
      />
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-titulo"
        className={`relative w-full max-w-sm will-change-transform rounded-3xl bg-white p-6 shadow-2xl transition-[transform,opacity] duration-(--dur-fast) ease-(--ease-out) ${
          saindo ? "scale-95 opacity-0" : "animate-scale-in"
        }`}
      >
        <h2 id="confirm-titulo" className="text-lg font-bold text-ink">
          {titulo}
        </h2>
        <p className="mt-2 text-sm text-slate-600">{mensagem}</p>
        <div className="mt-6 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={() => fechar(onCancelar)}
            disabled={processando}
            className="rounded-full px-5 py-2.5 text-sm font-semibold text-ink-soft transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-active/40 disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => fechar(onConfirmar)}
            disabled={processando}
            className="flex items-center gap-2 rounded-full bg-danger px-5 py-2.5 text-sm font-bold text-white transition-[background-color,transform] duration-(--dur-fast) ease-(--ease-out) hover:bg-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger/50 active:scale-[0.97] disabled:opacity-60"
          >
            {processando && <Loader2 size={15} className="animate-spin" />}
            {textoConfirmar}
          </button>
        </div>
      </div>
    </div>
  );
}
