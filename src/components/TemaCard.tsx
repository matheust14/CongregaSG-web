import { Pencil, Trash2 } from "lucide-react";
import type { Tema } from "../types/tema";

interface TemaCardProps {
  tema: Tema;
  desabilitado: boolean;
  destaque?: string;
  flash?: boolean;
  /** Atraso em ms para a animação de entrada em cascata. */
  atrasoMs?: number;
  onEditar: () => void;
  onExcluir: () => void;
  onToggleBloqueio: () => void;
  onAbrir?: () => void;
}

/** Envolve a primeira ocorrência (case-insensitive) do termo em <mark>. */
function TextoDestaque({ texto, termo }: { texto: string; termo?: string }) {
  if (!termo) return <>{texto}</>;
  const idx = texto.toLowerCase().indexOf(termo.toLowerCase());
  if (idx === -1) return <>{texto}</>;
  return (
    <>
      {texto.slice(0, idx)}
      <mark className="rounded bg-brand-tint px-0.5 text-brand">
        {texto.slice(idx, idx + termo.length)}
      </mark>
      {texto.slice(idx + termo.length)}
    </>
  );
}

export default function TemaCard({
  tema,
  desabilitado,
  destaque,
  flash,
  atrasoMs = 0,
  onEditar,
  onExcluir,
  onToggleBloqueio,
  onAbrir,
}: TemaCardProps) {
  return (
    <li
      data-numero={tema.numero}
      style={atrasoMs > 0 ? { animationDelay: `${atrasoMs}ms` } : undefined}
      onClick={onAbrir}
      onKeyDown={(e) => {
        if (!onAbrir || e.target !== e.currentTarget) return;
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onAbrir();
        }
      }}
      role={onAbrir ? "button" : undefined}
      tabIndex={onAbrir ? 0 : undefined}
      aria-label={onAbrir ? `Ver detalhes do tema ${tema.numero}` : undefined}
      className={`flex animate-fade-up items-center gap-3 rounded-2xl border bg-white p-3.5 shadow-sm transition-[border-color,background-color,box-shadow,opacity] duration-(--dur-base) ease-(--ease-out) ${
        tema.bloqueado ? "border-slate-200 opacity-60" : "border-slate-200"
      } ${flash ? "border-brand/50 bg-brand-tint/70 ring-2 ring-brand/30" : ""} ${
        onAbrir ? "cursor-pointer hover:border-brand/40" : ""
      }`}
    >
      <span
        aria-hidden="true"
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-tint text-base font-extrabold text-brand"
      >
        {tema.numero}
      </span>

      <p className="min-w-0 flex-1 text-[15px] font-semibold leading-snug text-ink">
        <TextoDestaque texto={tema.tema} termo={destaque} />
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
        onClick={(e) => {
          e.stopPropagation();
          onToggleBloqueio();
        }}
        disabled={desabilitado}
        className={`relative h-7 w-12 shrink-0 rounded-full transition-colors duration-(--dur-fast) ease-(--ease-out) focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35 disabled:opacity-50 ${
          tema.bloqueado ? "bg-slate-300" : "bg-emerald-500"
        }`}
      >
        <span
          aria-hidden="true"
          className={`absolute left-0.5 top-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform duration-(--dur-fast) ease-(--ease-spring) ${
            tema.bloqueado ? "translate-x-0" : "translate-x-5"
          }`}
        />
      </button>

      <div className="flex shrink-0 items-center gap-0.5">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onEditar();
          }}
          disabled={desabilitado}
          aria-label={`Editar tema ${tema.numero}`}
          className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 transition-[color,background-color,transform] duration-(--dur-fast) ease-(--ease-out) hover:bg-slate-100 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-active/40 active:scale-[0.96] disabled:opacity-50"
        >
          <Pencil size={17} />
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onExcluir();
          }}
          disabled={desabilitado}
          aria-label={`Excluir tema ${tema.numero}`}
          className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 transition-[color,background-color,transform] duration-(--dur-fast) ease-(--ease-out) hover:bg-red-50 hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger/40 active:scale-[0.96] disabled:opacity-50"
        >
          <Trash2 size={17} />
        </button>
      </div>
    </li>
  );
}
