import { useEffect, useMemo, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  BarChart3,
  CalendarDays,
  ChevronDown,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { usePageMeta } from "../hooks/usePageMeta";
import BottomSheet from "../components/BottomSheet";
import MonthYearPicker from "../components/datas/MonthYearPicker";
import {
  assinarDesignacoes,
  assinarHistorico,
} from "../services/designacaoService";
import { mensagemErroFirestore } from "../services/temasService";
import { mesAnoAtual, mesAnoRaw, tituloMesAno } from "../utils/datas";
import type { Designacao, HistoricoDiscurso } from "../types/designacao";

function rotuloMesAno(mesAno: string): string {
  const [a, m] = mesAno.split("-").map(Number);
  const texto = new Intl.DateTimeFormat("pt-BR", {
    month: "long",
    year: "numeric",
  }).format(new Date(a, m - 1, 1));
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/** "AAAA-MM" no fuso local a partir de um Date. */
function mesAnoDeData(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

/** "AAAA-MM" -> "Dezembro 2026". */
function rotuloMesFiltro(mesAno: string): string {
  const [a, m] = mesAno.split("-").map(Number);
  return tituloMesAno(a, m);
}

/** "dd/mm/aaaa às hh:mm" no fuso local. */
function formatarAtualizadoEm(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} às ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}


/**
 * Controle de discursos: estatísticas do histórico de designações
 * (últimas designações por orador e última utilização dos temas).
 * Somente leitura — os dados vêm de historico_discursos em tempo real.
 */
export default function ControleDiscursosPage() {
  usePageMeta("Controle de discursos");
  const navigate = useNavigate();

  const [historicos, setHistoricos] = useState<HistoricoDiscurso[] | null>(
    null,
  );
  const [designacoes, setDesignacoes] = useState<Designacao[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [mesFiltro, setMesFiltro] = useState(""); // "AAAA-MM" ou "" = todos
  const [sheetMes, setSheetMes] = useState(false);
  const hoje = mesAnoAtual();
  const [aba, setAba] = useState<"discursos" | "atualizacoes">("discursos");
  const [mesesAbertos, setMesesAbertos] = useState<Set<string>>(new Set());
  const [mesesFechados, setMesesFechados] = useState<Set<string>>(new Set());

  useEffect(() => {
    const unsub = assinarHistorico(
      (lista) => {
        setHistoricos(lista);
        setErro(null);
      },
      (e) => {
        console.error("Erro ao ler historico_discursos:", e);
        setErro(mensagemErroFirestore(e));
        setHistoricos([]);
      },
    );
    return unsub;
  }, []);

  useEffect(() => {
    const unsub = assinarDesignacoes(
      (lista) => setDesignacoes(lista),
      (e) => {
        console.error("Erro ao ler programacao_discursos:", e);
        setErro(mensagemErroFirestore(e));
      },
    );
    return unsub;
  }, []);

  /* Aba "Últimos discursos": todos os discursos do histórico (realizados
     e futuros), agrupados pelo mês/ano da data do discurso. */
  const gruposUltimosDiscursos = useMemo(() => {
    const filtrados = (historicos ?? [])
      .filter((h) => !mesFiltro || h.dataRaw.slice(0, 7) === mesFiltro)
      .sort((a, b) => b.dataRaw.localeCompare(a.dataRaw));
    const mapa = new Map<string, HistoricoDiscurso[]>();
    for (const h of filtrados) {
      const chave = h.dataRaw.slice(0, 7);
      mapa.set(chave, [...(mapa.get(chave) ?? []), h]);
    }
    return [...mapa.entries()]
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([chave, itens]) => ({ chave, itens, rotulo: rotuloMesAno(chave) }));
  }, [historicos, mesFiltro]);

  /* Aba "Últimas atualizações": designações com atualizadoEm, agrupadas
     pelo mês/ano local da atualização. Registros sem o campo não entram. */
  const gruposAtualizacoes = useMemo(() => {
    const filtrados = (designacoes ?? []).flatMap((d) => {
      const ts = d.atualizadoEm;
      if (!ts || typeof ts.toDate !== "function") return [];
      const dt = ts.toDate();
      const mesAno = mesAnoDeData(dt);
      if (mesFiltro && mesAno !== mesFiltro) return [];
      return [{ d, dt, mesAno }];
    });
    filtrados.sort((a, b) => b.dt.getTime() - a.dt.getTime());
    const mapa = new Map<string, typeof filtrados>();
    for (const item of filtrados) {
      mapa.set(item.mesAno, [...(mapa.get(item.mesAno) ?? []), item]);
    }
    return [...mapa.entries()]
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([chave, lista]) => ({
        chave,
        itens: lista,
        rotulo: rotuloMesAno(chave),
      }));
  }, [designacoes, mesFiltro]);

  const carregando = historicos === null || designacoes === null;

  const alternarMes = (chave: string, primeiro: boolean) => {
    if (primeiro) {
      setMesesFechados((s) => {
        const n = new Set(s);
        if (n.has(chave)) n.delete(chave);
        else n.add(chave);
        return n;
      });
    } else {
      setMesesAbertos((s) => {
        const n = new Set(s);
        if (n.has(chave)) n.delete(chave);
        else n.add(chave);
        return n;
      });
    }
  };

  const aoVoltar = () => {
    const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0;
    if (idx > 0) navigate(-1);
    else navigate("/arranjo-oradores/designacao");
  };

  return (
    <div className="animate-fade-up min-h-dvh bg-page">
      <header className="fixed inset-x-0 top-0 z-30 border-b border-line bg-white/80 backdrop-blur-md">
        <div className="flex h-16 w-full items-center gap-3 px-4">
          <button
            type="button"
            onClick={aoVoltar}
            aria-label="Voltar"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] text-ink transition-[background-color,color,transform] duration-(--dur-fast) ease-(--ease-out) hover:bg-brand hover:text-white focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35 active:scale-95"
          >
            <ArrowLeft size={20} strokeWidth={2} />
          </button>
          <h1 className="text-lg font-semibold tracking-tight text-ink focus:outline-none">
            Controle de discursos
          </h1>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-col gap-4 px-4 pb-[140px] pt-24">
        {erro && (
          <div className="flex flex-col items-center rounded-3xl border border-red-100 bg-red-50/60 px-6 py-10 text-center">
            <p className="text-sm font-medium text-red-700">{erro}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 inline-flex h-10 items-center gap-2 rounded-full border border-red-200 bg-white px-4 text-sm font-semibold text-red-700 transition-colors hover:bg-danger hover:text-white focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-danger/35"
            >
              <RefreshCw size={15} />
              Tentar novamente
            </button>
          </div>
        )}

        {!erro && !carregando &&
          ((historicos ?? []).length > 0 ||
            (designacoes ?? []).length > 0) && (
          <div className="animate-fade-up rounded-3xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_rgba(16,24,40,0.06)]">
            <p className="text-sm font-bold text-ink">Filtrar por mês</p>
            <button
              type="button"
              onClick={() => setSheetMes(true)}
              aria-haspopup="dialog"
              className="mt-3 flex h-12 w-full items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 text-left text-[15px] transition-[border-color,background-color,box-shadow] duration-200 hover:border-brand/40 focus:outline-none focus:ring-4 focus:ring-brand/10"
            >
              <CalendarDays
                size={18}
                className={mesFiltro ? "shrink-0 text-brand" : "shrink-0 text-ink-faint"}
                aria-hidden="true"
              />
              <span
                className={`min-w-0 flex-1 truncate ${mesFiltro ? "font-medium text-ink" : "text-ink-faint"}`}
              >
                {mesFiltro ? rotuloMesFiltro(mesFiltro) : "Todos os meses"}
              </span>
            </button>
            {mesFiltro && (
              <button
                type="button"
                onClick={() => setMesFiltro("")}
                className="mt-3 flex h-9 w-full items-center justify-center rounded-full border border-line bg-white text-xs font-bold text-ink-soft transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35"
              >
                Limpar filtro
              </button>
            )}
          </div>
        )}

        {carregando ? (
          <div className="flex items-center justify-center gap-2 rounded-3xl border border-line bg-white px-6 py-12 text-sm font-medium text-ink-faint">
            <Loader2 size={16} className="animate-spin" />
            Carregando estatísticas...
          </div>
        ) : !erro &&
          (historicos ?? []).length === 0 &&
          (designacoes ?? []).length === 0 ? (
          <div className="flex flex-col items-center rounded-3xl border border-line bg-white px-6 py-12 text-center">
            <BarChart3 size={30} className="mb-2 text-slate-300" />
            <p className="text-sm font-semibold text-ink">
              Nenhum registro no histórico
            </p>
            <p className="mt-1 text-xs text-ink-faint">
              Os registros aparecem após a primeira designação de discurso.
            </p>
          </div>
        ) : !erro ? (
          <>
          {/* Abas */}
          <div
            role="tablist"
            aria-label="Listas de discursos"
            className="flex gap-1 rounded-full border border-line bg-white/70 p-1 shadow-sm backdrop-blur"
          >
            {(
              [
                { id: "discursos", label: "Últimos discursos" },
                { id: "atualizacoes", label: "Últimas atualizações" },
              ] as const
            ).map(({ id, label }) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={aba === id}
                onClick={() => setAba(id)}
                className={`h-10 flex-1 rounded-full px-2 text-xs font-semibold transition-[background-color,color,box-shadow] duration-(--dur-fast) ease-(--ease-out) sm:text-sm ${
                  aba === id
                    ? "bg-white text-brand shadow-sm"
                    : "text-ink-soft hover:text-ink"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {aba === "discursos" ? (
            gruposUltimosDiscursos.length === 0 ? (
              <div className="flex flex-col items-center rounded-3xl border border-line bg-white px-6 py-10 text-center">
                <BarChart3 size={28} className="mb-2 text-slate-300" />
                <p className="text-sm font-semibold text-ink">
                  Nenhum discurso no período
                </p>
                <p className="mt-1 text-xs text-ink-faint">
                  Ajuste as datas do filtro ou limpe para ver todo o histórico.
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {gruposUltimosDiscursos.map((g, idx) => {
                  const aberto = idx === 0
                    ? !mesesFechados.has(g.chave)
                    : mesesAbertos.has(g.chave);
                  return (
                    <CartaoGrupoMes
                      key={g.chave}
                      titulo={g.rotulo}
                      quantidade={g.itens.length}
                      aberto={aberto}
                      onAlternar={() => alternarMes(g.chave, idx === 0)}
                    >
                      <ul className="flex flex-col">
                        {g.itens.map((h) => (
                          <li
                            key={`${h.oradorId}-${h.dataRaw}`}
                            className="flex items-center gap-3 border-b border-line/60 px-4 py-3 last:border-b-0"
                          >
                            <span className="w-20 shrink-0 text-sm font-bold text-ink">
                              {h.dataExibicao}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-semibold text-ink">
                                {h.oradorNome}
                              </span>
                              <span className="block truncate text-xs text-ink-faint">
                                {h.temaNumero != null && `${h.temaNumero}. `}
                                {h.temaTitulo}
                              </span>
                            </span>
                          </li>
                        ))}
                      </ul>
                    </CartaoGrupoMes>
                  );
                })}
              </div>
            )
          ) : gruposAtualizacoes.length === 0 ? (
            <div className="flex flex-col items-center rounded-3xl border border-line bg-white px-6 py-10 text-center">
              <BarChart3 size={28} className="mb-2 text-slate-300" />
              <p className="text-sm font-semibold text-ink">
                Nenhuma atualização no período
              </p>
              <p className="mt-1 text-xs text-ink-faint">
                As designações criadas ou editadas aparecem aqui.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {gruposAtualizacoes.map((g, idx) => {
                const aberto = idx === 0
                  ? !mesesFechados.has(g.chave)
                  : mesesAbertos.has(g.chave);
                return (
                  <CartaoGrupoMes
                    key={g.chave}
                    titulo={g.rotulo}
                    quantidade={g.itens.length}
                    aberto={aberto}
                    onAlternar={() => alternarMes(g.chave, idx === 0)}
                  >
                    <ul className="flex flex-col">
                      {g.itens.map(({ d, dt }) => (
                        <li
                          key={d.id}
                          className="border-b border-line/60 px-4 py-3 last:border-b-0"
                        >
                          <p className="truncate text-sm font-semibold text-ink">
                            {d.oradorNome}
                          </p>
                          <p className="mt-0.5 text-xs text-ink-faint">
                            Discurso em {d.dataExibicao} · Atualizado em{" "}
                            {formatarAtualizadoEm(dt)}
                          </p>
                        </li>
                      ))}
                    </ul>
                  </CartaoGrupoMes>
                );
              })}
            </div>
          )}

          </>
          ) : null}
      </main>

      {createPortal(
        <BottomSheet
          aberto={sheetMes}
          onFechar={() => setSheetMes(false)}
          rotulo="Filtrar por mês"
        >
          <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-6 pt-1">
            <MonthYearPicker
              ano={mesFiltro ? Number(mesFiltro.slice(0, 4)) : hoje.ano}
              mesSelecionado={
                mesFiltro ? Number(mesFiltro.slice(5, 7)) : undefined
              }
              mesAtualVisivel={
                mesFiltro ? Number(mesFiltro.slice(5, 7)) : hoje.mes
              }
              onSelecionar={(a, m) => {
                setMesFiltro(mesAnoRaw(a, m));
                setSheetMes(false);
              }}
              onVoltar={() => setSheetMes(false)}
              mostrarVoltar={false}
            />
          </div>
        </BottomSheet>,
        document.body,
      )}
    </div>
  );
}

function CartaoGrupoMes({
  titulo,
  quantidade,
  aberto,
  onAlternar,
  children,
}: {
  titulo: string;
  quantidade: number;
  aberto: boolean;
  onAlternar: () => void;
  children: ReactNode;
}) {
  return (
    <div className="overflow-hidden rounded-3xl border border-line bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_rgba(16,24,40,0.06)]">
      <button
        type="button"
        onClick={onAlternar}
        aria-expanded={aberto}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-brand/35"
      >
        <p className="text-sm font-bold text-[#1e4a7a]">{titulo}</p>
        <span className="flex shrink-0 items-center gap-2">
          <span className="text-xs font-semibold text-ink-faint">
            {quantidade} {quantidade === 1 ? "item" : "itens"}
          </span>
          <ChevronDown
            size={16}
            className={`text-slate-400 transition-transform duration-200 ${aberto ? "rotate-180" : ""}`}
            aria-hidden="true"
          />
        </span>
      </button>
      {aberto && (
        <div className="animate-fade-up border-t border-line">{children}</div>
      )}
    </div>
  );
}
