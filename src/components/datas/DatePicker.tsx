import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import MonthYearPicker from "./MonthYearPicker";
import {
  DIAS_SEMANA_CURTOS,
  NOMES_MESES,
  dataLocalDeRaw,
  formatarDataPorExtenso,
  gradeDoMes,
  hojeRaw,
  rawDeDataLocal,
  tituloMesAno,
} from "../../utils/datas";

export interface DatePickerProps {
  /** Data selecionada "AAAA-MM-DD" ("" = nenhuma). */
  value: string;
  onChange: (raw: string) => void;
  /** Mostra o atalho "Limpar". */
  opcional?: boolean;
  /** Datas marcadas como ocupadas/indisponíveis (marcação visual). */
  ocupadas?: ReadonlySet<string>;
  /** Datas destacadas (ex.: datas com programação). */
  destacadas?: ReadonlySet<string>;
  /** Função extra de bloqueio — data desativada não pode ser escolhida. */
  desabilitar?: (raw: string) => boolean;
  /** Rótulo acessível do calendário. */
  rotulo?: string;
  /** Chamado após seleção ou "Hoje"/"Limpar" (para fechar o painel). */
  onFechar?: () => void;
}

const CLASSE_CELULA =
  "relative flex h-10 w-10 items-center justify-center rounded-full text-sm transition-[background-color,color] duration-(--dur-fast) focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50 disabled:cursor-not-allowed";

function rotuloCelula(raw: string): string {
  const d = dataLocalDeRaw(raw);
  const base = `${d.getDate()} de ${NOMES_MESES[d.getMonth()].toLowerCase()} de ${d.getFullYear()}`;
  const partes = [base];
  if (raw === hojeRaw()) partes.push("hoje");
  return partes.join(", ");
}

/**
 * Calendário de escolha de dia: grade Dom–Sáb, estados distintos
 * (hoje, selecionado, ocupado, destacado, desativado, outro mês),
 * atalhos "Hoje"/"Limpar" e navegação por teclado completa.
 */
export default function DatePicker({
  value,
  onChange,
  opcional = false,
  ocupadas,
  destacadas,
  desabilitar,
  rotulo = "Selecionar data",
  onFechar,
}: DatePickerProps) {
  const hoje = hojeRaw();
  const inicial = useMemo(() => {
    const d = value ? dataLocalDeRaw(value) : new Date();
    return { ano: d.getFullYear(), mes: d.getMonth() + 1 };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [view, setView] = useState(inicial);
  const [modo, setModo] = useState<"dias" | "meses">("dias");
  const [focoRaw, setFocoRaw] = useState(value || hoje);
  const gradeRef = useRef<HTMLDivElement>(null);
  const focoPendente = useRef<string | null>(null);

  const celulas = useMemo(
    () => gradeDoMes(view.ano, view.mes),
    [view.ano, view.mes],
  );
  const rawsDaGrade = useMemo(
    () => new Set(celulas.map((c) => c.raw)),
    [celulas],
  );

  const mudarMes = (delta: number) => {
    setView((v) => {
      const d = new Date(v.ano, v.mes - 1 + delta, 1);
      return { ano: d.getFullYear(), mes: d.getMonth() + 1 };
    });
  };

  const selecionar = (raw: string) => {
    onChange(raw);
    onFechar?.();
  };

  /* ---------- Teclado ---------- */

  const focarCelula = (raw: string) => {
    focoPendente.current = raw;
    requestAnimationFrame(() => {
      gradeRef.current
        ?.querySelector<HTMLButtonElement>(`[data-dia="${raw}"]`)
        ?.focus();
    });
  };

  // Após trocar de mês, foca a célula pendente (se existir na nova grade)
  useEffect(() => {
    const alvo = focoPendente.current;
    if (!alvo) return;
    focoPendente.current = null;
    if (!rawsDaGrade.has(alvo)) return;
    gradeRef.current
      ?.querySelector<HTMLButtonElement>(`[data-dia="${alvo}"]`)
      ?.focus();
  }, [celulas, rawsDaGrade]);

  const moverFoco = (novoRaw: string) => {
    setFocoRaw(novoRaw);
    if (!rawsDaGrade.has(novoRaw)) {
      const d = dataLocalDeRaw(novoRaw);
      setView({ ano: d.getFullYear(), mes: d.getMonth() + 1 });
    }
    focarCelula(novoRaw);
  };

  const aoTeclar = (e: React.KeyboardEvent) => {
    const base = focoRaw || value || hoje;
    const d = dataLocalDeRaw(base);
    let alvo: string | null = null;

    switch (e.key) {
      case "ArrowLeft":
        alvo = rawDeDataLocal(new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1));
        break;
      case "ArrowRight":
        alvo = rawDeDataLocal(new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1));
        break;
      case "ArrowUp":
        alvo = rawDeDataLocal(new Date(d.getFullYear(), d.getMonth(), d.getDate() - 7));
        break;
      case "ArrowDown":
        alvo = rawDeDataLocal(new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7));
        break;
      case "Home": {
        const ini = new Date(d);
        ini.setDate(d.getDate() - d.getDay());
        alvo = rawDeDataLocal(ini);
        break;
      }
      case "End": {
        const fim = new Date(d);
        fim.setDate(d.getDate() + (6 - d.getDay()));
        alvo = rawDeDataLocal(fim);
        break;
      }
      case "PageUp": {
        const nd = new Date(view.ano, view.mes - 2, 1);
        const ultimo = new Date(nd.getFullYear(), nd.getMonth() + 1, 0).getDate();
        const alvo = rawDeDataLocal(
          new Date(nd.getFullYear(), nd.getMonth(), Math.min(d.getDate(), ultimo)),
        );
        setFocoRaw(alvo);
        setView({ ano: nd.getFullYear(), mes: nd.getMonth() + 1 });
        e.preventDefault();
        return;
      }
      case "PageDown": {
        const nd = new Date(view.ano, view.mes, 1);
        const ultimo = new Date(nd.getFullYear(), nd.getMonth() + 1, 0).getDate();
        const alvo = rawDeDataLocal(
          new Date(nd.getFullYear(), nd.getMonth(), Math.min(d.getDate(), ultimo)),
        );
        setFocoRaw(alvo);
        setView({ ano: nd.getFullYear(), mes: nd.getMonth() + 1 });
        e.preventDefault();
        return;
      }
      default:
        return;
    }
    e.preventDefault();
    if (alvo) moverFoco(alvo);
  };

  /* ---------- Render ---------- */

  return (
    <div className="w-full select-none" role="group" aria-label={rotulo}>
      {modo === "meses" ? (
        <MonthYearPicker
          ano={view.ano}
          mesAtualVisivel={view.mes}
          mesSelecionado={value ? dataLocalDeRaw(value).getMonth() + 1 : undefined}
          onSelecionar={(a, m) => {
            setView({ ano: a, mes: m });
            setModo("dias");
          }}
          onVoltar={() => setModo("dias")}
        />
      ) : (
        <>
          {/* Cabeçalho: navegação + título clicável */}
          <div className="mb-2 flex items-center justify-between">
            <button
              type="button"
              onClick={() => mudarMes(-1)}
              aria-label="Mês anterior"
              className="flex h-10 w-10 items-center justify-center rounded-full text-brand transition-colors hover:bg-brand-tint focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35"
            >
              <ChevronLeft size={20} />
            </button>
            <button
              type="button"
              onClick={() => setModo("meses")}
              aria-label={`Escolher mês e ano — ${tituloMesAno(view.ano, view.mes)}`}
              className="rounded-xl px-3 py-1.5 text-sm font-bold text-ink transition-colors hover:bg-brand-tint focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35"
            >
              {tituloMesAno(view.ano, view.mes)}
            </button>
            <button
              type="button"
              onClick={() => mudarMes(1)}
              aria-label="Próximo mês"
              className="flex h-10 w-10 items-center justify-center rounded-full text-brand transition-colors hover:bg-brand-tint focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35"
            >
              <ChevronRight size={20} />
            </button>
          </div>

          {/* Dias da semana */}
          <div className="mb-1 grid grid-cols-7" aria-hidden="true">
            {DIAS_SEMANA_CURTOS.map((d) => (
              <span
                key={d}
                className="flex h-8 items-center justify-center text-[11px] font-bold uppercase tracking-wide text-ink-faint"
              >
                {d}
              </span>
            ))}
          </div>

          {/* Grade de dias */}
          <div
            ref={gradeRef}
            role="grid"
            aria-label={tituloMesAno(view.ano, view.mes)}
            onKeyDown={aoTeclar}
            className="grid grid-cols-7 gap-y-0.5"
          >
            {(() => {
              const tabStopRaw =
                celulas.find((c) => c.raw === focoRaw && !(desabilitar?.(c.raw) ?? false))?.raw ??
                celulas.find((c) => c.raw === value)?.raw ??
                celulas.find((c) => !(desabilitar?.(c.raw) ?? false))?.raw;
              return celulas.map((c) => {
              const selecionado = c.raw === value;
              const ehHoje = c.raw === hoje;
              const ocupado = ocupadas?.has(c.raw) ?? false;
              const destacado = destacadas?.has(c.raw) ?? false;
              const desativado = desabilitar?.(c.raw) ?? false;

              return (
                <div
                  key={c.raw}
                  role="gridcell"
                  aria-selected={selecionado}
                  aria-disabled={desativado || undefined}
                  className="flex items-center justify-center"
                >
                  <button
                    type="button"
                    data-dia={c.raw}
                    tabIndex={c.raw === tabStopRaw ? 0 : -1}
                    disabled={desativado}
                    aria-label={rotuloCelula(c.raw)}
                    onClick={() => !desativado && selecionar(c.raw)}
                    onFocus={() => setFocoRaw(c.raw)}
                    className={`${CLASSE_CELULA} ${
                      selecionado
                        ? "bg-brand font-bold text-white"
                        : desativado
                          ? "text-slate-300 line-through"
                          : !c.doMes
                            ? "text-slate-300"
                            : ocupado
                              ? "font-semibold text-ink-soft line-through"
                              : destacado
                                ? "font-bold text-brand ring-2 ring-inset ring-brand/40"
                                : "text-ink-body hover:bg-brand-tint"
                    } ${ehHoje && !selecionado && !desativado ? "font-extrabold text-brand" : ""}`}
                  >
                    {c.dia}
                    {ehHoje && !selecionado && !desativado && (
                      <span
                        aria-hidden="true"
                        className="absolute bottom-1 h-1 w-1 rounded-full bg-brand"
                      />
                    )}
                  </button>
                </div>
              );
              });
            })()}
          </div>

          {/* Atalhos */}
          <div className="mt-2 flex items-center justify-between">
            <button
              type="button"
              onClick={() => selecionar(hoje)}
              className="flex h-9 items-center rounded-full px-3 text-xs font-bold text-brand transition-colors hover:bg-brand-tint focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35"
            >
              Hoje
            </button>
            {opcional ? (
              <button
                type="button"
                onClick={() => selecionar("")}
                className="flex h-9 items-center rounded-full px-3 text-xs font-bold text-ink-soft transition-colors hover:bg-slate-200 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35"
              >
                Limpar
              </button>
            ) : (
              <span className="text-[11px] text-ink-faint">
                {formatarDataPorExtenso(value) || "Nenhuma data"}
              </span>
            )}
          </div>
        </>
      )}
    </div>
  );
}
