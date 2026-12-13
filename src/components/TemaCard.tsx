import { Pencil, Trash2 } from "lucide-react";
import type { Tema } from "../types/tema";

interface TemaCardProps {
  tema: Tema;
  desabilitado: boolean;
  onEditar: () => void;
  onExcluir: () => void;
  onToggleBloqueio: () => void;
}

export default function TemaCard({
  tema,
  desabilitado,
  onEditar,
  onExcluir,
  onToggleBloqueio,
}: TemaCardProps) {
  return (
    <li
      className={`flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm transition-opacity duration-300 ${
        tema.bloqueado ? "opacity-60" : ""
      }`}
    >
      <span
        aria-hidden="true"
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-tint text-base font-extrabold text-brand"
      >
        {tema.numero}
      </span>

      <p className="min-w-0 flex-1 text-[15px] font-semibold leading-snug text-ink">
        {tema.tema}
        {tema.bloqueado && (
          <span className="ml-2 align-middle text-xs font-bold text-slate-400">
            Bloqueado
          </span>
        )}
      </p>

      {/* Switch bloqueado */}
      <button
        type="button"
        role="switch"
        aria-checked={tema.bloqueado}
        aria-label={
          tema.bloqueado
            ? `Desbloquear tema ${tema.numero}`
            : `Bloquear tema ${tema.numero}`
        }
        onClick={onToggleBloqueio}
        disabled={desabilitado}
        className={`relative h-7 w-12 shrink-0 rounded-full transition-colors duration-200 ease-smooth focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-active/40 disabled:opacity-50 ${
          tema.bloqueado ? "bg-slate-300" : "bg-emerald-500"
        }`}
      >
        <span
          aria-hidden="true"
          className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all duration-200 ease-smooth ${
            tema.bloqueado ? "left-0.5" : "left-[22px]"
          }`}
        />
      </button>

      <div className="flex shrink-0 items-center gap-0.5">
        <button
          type="button"
          onClick={onEditar}
          disabled={desabilitado}
          aria-label={`Editar tema ${tema.numero}`}
          className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-active/40 active:scale-95 disabled:opacity-50"
        >
          <Pencil size={17} />
        </button>
        <button
          type="button"
          onClick={onExcluir}
          disabled={desabilitado}
          aria-label={`Excluir tema ${tema.numero}`}
          className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-red-50 hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger/40 active:scale-95 disabled:opacity-50"
        >
          <Trash2 size={17} />
        </button>
      </div>
    </li>
  );
}
