import { useEffect } from "react";
import { Loader2 } from "lucide-react";
import BottomSheet from "./BottomSheet";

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
      if (e.key === "Escape" && !processando) fechar(onCancelar);
    };
    document.addEventListener("keydown", aoTeclar);
    return () => document.removeEventListener("keydown", aoTeclar);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aberto, processando]);

  // O BottomSheet cuida da animação de saída; aqui só respeitamos o "processando"
  const fechar = (cb: () => void) => {
    if (processando) return;
    cb();
  };

  return (
    <BottomSheet
      aberto={aberto}
      onFechar={() => fechar(onCancelar)}
      rotulo={titulo}
      role="alertdialog"
      className="max-w-sm justify-center p-6"
    >
        <h2 className="text-lg font-bold text-ink">
          {titulo}
        </h2>
        <p className="mt-2 text-sm text-slate-600">{mensagem}</p>
        <div className="mt-6 flex gap-2.5">
          <button
            type="button"
            onClick={() => fechar(onCancelar)}
            disabled={processando}
            className="flex-1 rounded-full px-5 py-2.5 text-center text-sm font-semibold text-ink-soft transition-colors hover:bg-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-active/40 disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => fechar(onConfirmar)}
            disabled={processando}
            className="flex flex-1 items-center justify-center gap-2 rounded-full bg-danger px-5 py-2.5 text-sm font-bold text-white transition-[background-color,transform] duration-(--dur-fast) ease-(--ease-out) hover:bg-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger/50 active:scale-[0.97] disabled:opacity-60"
          >
            {processando && <Loader2 size={15} className="animate-spin" />}
            {textoConfirmar}
          </button>
        </div>
    </BottomSheet>
  );
}
