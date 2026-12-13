import type { Designacao } from "../../types/designacao";
import DesignacaoItem from "./DesignacaoItem";

interface CardDesignacoesProps {
  designacoes: Designacao[];
  carregando: boolean;
  erro: string | null;
  onTentarNovamente: () => void;
  onAbrirDetalhe: (d: Designacao) => void;
}

export default function CardDesignacoes({
  designacoes,
  carregando,
  erro,
  onTentarNovamente,
  onAbrirDetalhe,
}: CardDesignacoesProps) {
  return (
    <section
      aria-labelledby="titulo-designacoes"
      className="animate-card-in rounded-[24px] border border-brand bg-white p-4 shadow-sm"
    >
      <h2
        id="titulo-designacoes"
        className="mb-3 text-center text-base font-semibold text-ink"
      >
        Minhas Designações
      </h2>

      {carregando ? (
        <div className="flex flex-col gap-2.5" aria-label="Carregando designações">
          {[0, 1].map((i) => (
            <div
              key={i}
              className="h-20 animate-pulse rounded-[20px] border border-dashed border-slate-200 bg-slate-50"
            />
          ))}
        </div>
      ) : erro ? (
        <div className="flex flex-col items-center gap-3 py-4 text-center">
          <p className="text-sm text-slate-600">{erro}</p>
          <button
            type="button"
            onClick={onTentarNovamente}
            className="rounded-full bg-brand-tint px-5 py-2 text-sm font-semibold text-brand transition-all duration-200 ease-smooth hover:bg-blue-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-active/40 active:scale-[0.98]"
          >
            Tentar novamente
          </button>
        </div>
      ) : designacoes.length === 0 ? (
        <p className="py-3 text-center text-sm text-slate-500">
          Nenhuma designação no momento.
        </p>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {designacoes.map((d) => (
            <li key={d.id}>
              <DesignacaoItem designacao={d} onAbrir={() => onAbrirDetalhe(d)} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
