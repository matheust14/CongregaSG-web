import type { Timestamp } from "firebase/firestore";
import { BookOpen, ChevronRight, FileText, Mic } from "lucide-react";
import type { Designacao } from "../../types/designacao";

interface DesignacaoItemProps {
  designacao: Designacao;
  onAbrir: () => void;
}

function formatarData(data: Timestamp | null): string {
  if (!data) return "—";
  const d =
    typeof data.toDate === "function"
      ? data.toDate()
      : new Date((data as { seconds?: number }).seconds! * 1000);
  if (Number.isNaN(d.getTime())) return "—";
  const dataStr = d.toLocaleDateString("pt-BR");
  const dia = d.toLocaleDateString("pt-BR", { weekday: "long" });
  return `${dataStr} (${dia.charAt(0).toUpperCase() + dia.slice(1)})`;
}

function iconeParaTipo(tipo: string) {
  const t = tipo.toLowerCase();
  if (t.includes("leitor")) return BookOpen;
  if (t.includes("orador") || t.includes("discurs")) return Mic;
  return FileText;
}

function StatusBadge({ status }: { status: string }) {
  const s = status.toLowerCase();
  if (s === "pendente") {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm font-bold text-accent-orange">
        <span className="h-2 w-2 rounded-full bg-accent-orange" />
        Aceite pendente
      </span>
    );
  }
  if (s === "aceito" || s === "aceita" || s === "aprovado") {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-green-600">
        <span className="h-2 w-2 rounded-full bg-green-500" />
        Aceita
      </span>
    );
  }
  if (s === "recusado" || s === "recusada") {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500">
        <span className="h-2 w-2 rounded-full bg-slate-400" />
        Recusada
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-soft">
      <span className="h-2 w-2 rounded-full bg-slate-400" />
      {status}
    </span>
  );
}

export default function DesignacaoItem({ designacao, onAbrir }: DesignacaoItemProps) {
  const pendente = designacao.status.toLowerCase() === "pendente";
  const Icone = iconeParaTipo(designacao.tipo);

  return (
    <button
      type="button"
      onClick={onAbrir}
      className={`group relative flex w-full items-center gap-3 overflow-hidden rounded-[20px] border border-dashed border-accent-orange bg-white p-3.5 pl-4 text-left transition-all duration-200 ease-smooth hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-active/40 active:scale-[0.99] ${
        pendente ? "" : "opacity-70"
      }`}
    >
      {pendente && (
        <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1.5 bg-accent-orange" />
      )}
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-tint">
        <Icone size={20} className="text-brand" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-bold text-ink">
          {designacao.tipo}
        </span>
        <span className="block text-sm font-medium text-brand">
          {formatarData(designacao.data)}
        </span>
        <span className="mt-1 block">
          <StatusBadge status={designacao.status} />
        </span>
      </span>
      <ChevronRight
        size={18}
        className="shrink-0 text-slate-300 transition-transform duration-200 group-hover:translate-x-0.5"
      />
    </button>
  );
}
