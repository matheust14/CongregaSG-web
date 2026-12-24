import { Lock, X } from "lucide-react";
import BottomSheet from "./BottomSheet";
import type { Tema } from "../types/tema";

interface TemaDetalheSheetProps {
  aberto: boolean;
  tema: Tema | null;
  onFechar: () => void;
}

export default function TemaDetalheSheet({
  aberto,
  tema,
  onFechar,
}: TemaDetalheSheetProps) {
  return (
    <BottomSheet
      aberto={aberto}
      onFechar={onFechar}
      rotulo={tema ? `Tema ${tema.numero}` : "Detalhes do tema"}
      className="h-auto! max-w-[560px] justify-center p-6"
    >
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-extrabold tracking-tight text-ink">
            Detalhes do tema
          </h2>
          <p className="mt-1 text-sm font-medium text-ink-soft">
            Informações do discurso selecionado.
          </p>
        </div>
        <button
          type="button"
          onClick={onFechar}
          aria-label="Fechar"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-ink-faint transition-colors hover:bg-slate-200 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35"
        >
          <X size={20} />
        </button>
      </div>

      {tema && (
        <div className="rounded-3xl border border-line bg-page/60 p-5">
          <div className="flex items-center gap-4">
            <span
              aria-hidden="true"
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-brand-tint text-xl font-extrabold text-brand"
            >
              {tema.numero}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold uppercase tracking-wide text-ink-faint">
                Tema do discurso
              </p>
              <p className="mt-0.5 text-lg font-bold leading-snug text-ink">
                {tema.tema}
              </p>
            </div>
          </div>
          {tema.bloqueado && (
            <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-slate-200/70 px-3 py-1 text-xs font-bold text-slate-500">
              <Lock size={12} strokeWidth={2.5} />
              Bloqueado
            </p>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={onFechar}
        className="mt-5 flex h-12 w-full items-center justify-center rounded-full bg-brand text-[15px] font-bold text-white shadow-sm transition-[background-color,transform] duration-(--dur-fast) ease-(--ease-out) hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35 active:scale-[0.97]"
      >
        Fechar
      </button>
    </BottomSheet>
  );
}
