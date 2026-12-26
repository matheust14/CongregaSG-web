import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { NOMES_MESES, mesAnoAtual, tituloMesAno } from "../../utils/datas";

interface MonthYearPickerProps {
  /** Ano exibido na grade. */
  ano: number;
  /** Mês (1-12) atualmente selecionado/visualizado — recebe destaque. */
  mesAtualVisivel?: number;
  /** Mês (1-12) do valor selecionado — marca com anel. */
  mesSelecionado?: number;
  onSelecionar: (ano: number, mes: number) => void;
  /** Volta para a grade de dias. */
  onVoltar: () => void;
  /** Exibe o botão "Voltar aos dias" (usado dentro do DatePicker). */
  mostrarVoltar?: boolean;
}

/**
 * Grade de 12 meses para escolher mês e ano dentro do DatePicker.
 * Navegação por teclado nativa (botões); setas de ano mudam o ano.
 */
export default function MonthYearPicker({
  ano,
  mesAtualVisivel,
  mesSelecionado,
  onSelecionar,
  onVoltar,
  mostrarVoltar = true,
}: MonthYearPickerProps) {
  const [anoGrade, setAnoGrade] = useState(ano);
  const hoje = mesAnoAtual();

  return (
    <div className="animate-scale-in">
      {/* Navegação de ano */}
      <div className="mb-3 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setAnoGrade((a) => a - 1)}
          aria-label="Ano anterior"
          className="flex h-10 w-10 items-center justify-center rounded-full text-brand transition-colors hover:bg-brand-tint focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35"
        >
          <ChevronLeft size={20} />
        </button>
        <p className="text-sm font-bold text-ink">{anoGrade}</p>
        <button
          type="button"
          onClick={() => setAnoGrade((a) => a + 1)}
          aria-label="Próximo ano"
          className="flex h-10 w-10 items-center justify-center rounded-full text-brand transition-colors hover:bg-brand-tint focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35"
        >
          <ChevronRight size={20} />
        </button>
      </div>

      {/* Grade de meses */}
      <div
        role="grid"
        aria-label={`Escolher mês e ano — ${tituloMesAno(anoGrade, 1).split(" ")[1] ?? anoGrade}`}
        className="grid grid-cols-3 gap-2"
      >
        {NOMES_MESES.map((nome, i) => {
          const mes = i + 1;
          const ehHoje =
            anoGrade === hoje.ano && mes === hoje.mes;
          const ehSelecionado = mes === mesSelecionado;
          const ehVisualizado = mes === mesAtualVisivel;
          return (
            <button
              key={nome}
              type="button"
              role="gridcell"
              aria-selected={ehSelecionado}
              aria-label={`${nome}${ehHoje ? " (mês atual)" : ""}`}
              onClick={() => onSelecionar(anoGrade, mes)}
              className={`flex h-12 items-center justify-center rounded-2xl text-sm font-semibold transition-[background-color,color,box-shadow] duration-(--dur-fast) focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35 ${
                ehSelecionado
                  ? "bg-brand text-white"
                  : ehHoje
                    ? "bg-brand-tint font-bold text-brand ring-1 ring-inset ring-brand/40"
                    : "text-ink-body hover:bg-brand-tint"
              } ${ehVisualizado && !ehSelecionado && !ehHoje ? "ring-1 ring-inset ring-line" : ""}`}
            >
              {nome.slice(0, 3)}
            </button>
          );
        })}
      </div>

      {mostrarVoltar && (
        <button
          type="button"
          onClick={onVoltar}
          className="mt-3 flex h-10 w-full items-center justify-center rounded-full text-sm font-bold text-brand transition-colors hover:bg-brand-tint focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35"
        >
          Voltar aos dias
        </button>
      )}
    </div>
  );
}
