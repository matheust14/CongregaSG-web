import { Lock, LockOpen, Pencil } from "lucide-react";
import type { Tema } from "../types/tema";
import UltimasDatas from "./UltimasDatas";

export function StatusBadge({ bloqueado }: { bloqueado: boolean }) {
  return bloqueado ? (
    <span className="inline-flex items-center rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
      Bloqueado
    </span>
  ) : (
    <span className="inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
      Disponível
    </span>
  );
}

interface AcoesTemaProps {
  tema: Tema;
  desabilitado: boolean;
  onEditar: () => void;
  onToggleBloqueio: () => void;
}

export function AcoesTema({
  tema,
  desabilitado,
  onEditar,
  onToggleBloqueio,
}: AcoesTemaProps) {
  const acaoClasse =
    "inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 transition-all duration-300 ease-smooth hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50";

  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        onClick={onEditar}
        disabled={desabilitado}
        aria-label={`Editar tema ${tema.numero}`}
        title="Editar tema"
        className={acaoClasse}
      >
        <Pencil className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={onToggleBloqueio}
        disabled={desabilitado}
        aria-label={
          tema.bloqueado
            ? `Desbloquear tema ${tema.numero}`
            : `Bloquear tema ${tema.numero}`
        }
        title={tema.bloqueado ? "Desbloquear" : "Bloquear"}
        className={acaoClasse}
      >
        {tema.bloqueado ? (
          <LockOpen className="h-4 w-4" />
        ) : (
          <Lock className="h-4 w-4" />
        )}
      </button>
    </div>
  );
}

interface TemaItemProps {
  tema: Tema;
  acaoPendente: boolean;
  onEditar: () => void;
  onToggleBloqueio: () => void;
}

/** Cartão de tema para a listagem mobile. */
export default function TemaItem({
  tema,
  acaoPendente,
  onEditar,
  onToggleBloqueio,
}: TemaItemProps) {
  return (
    <li
      className={`rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-opacity duration-300 ${
        tema.bloqueado ? "opacity-60" : ""
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-sm font-extrabold text-blue-700">
            {tema.numero}
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-900">{tema.tema}</p>
            <div className="mt-1 flex items-center gap-2">
              <StatusBadge bloqueado={tema.bloqueado} />
            </div>
          </div>
        </div>
        <AcoesTema
          tema={tema}
          desabilitado={acaoPendente}
          onEditar={onEditar}
          onToggleBloqueio={onToggleBloqueio}
        />
      </div>
      <div className="mt-3 border-t border-slate-100 pt-3">
        <p className="text-xs font-medium text-slate-500">Últimas datas</p>
        <div className="mt-0.5 text-sm">
          <UltimasDatas numero={tema.numero} />
        </div>
      </div>
    </li>
  );
}
