import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  BarChart3,
  ChevronDown,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { usePageMeta } from "../hooks/usePageMeta";
import DateField from "../components/datas/DateField";
import {
  assinarDesignacoes,
  assinarHistorico,
} from "../services/designacaoService";
import { mensagemErroFirestore } from "../services/temasService";
import { ultimaUtilizacaoPorTema } from "../utils/designacao";
import { exibicaoDeRaw, hojeRaw } from "../utils/datas";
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
  const [dataInicio, setDataInicio] = useState("");
  const [dataFim, setDataFim] = useState("");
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

  const estatisticas = useMemo(() => {
    const filtrados = (historicos ?? []).filter(
      (h) =>
        (!dataInicio || h.dataRaw >= dataInicio) &&
        (!dataFim || h.dataRaw <= dataFim),
    );
    const hs = filtrados.map((h) => ({
      oradorId: h.oradorId,
      oradorNome: h.oradorNome,
      dataRaw: h.dataRaw,
      temaId: h.temaId,
      temaNumero: h.temaNumero,
      temaTitulo: h.temaTitulo,
      tipoOrador: h.tipoOrador,
    }));
    return {
      temas: ultimaUtilizacaoPorTema(hs),
      total: filtrados.length,
    };
  }, [historicos, dataInicio, dataFim]);

  const hoje = hojeRaw();

  /* Aba "Últimos discursos": última designação por orador, só datas já
     realizadas (dataRaw <= hoje), agrupadas pelo mês da data do discurso. */
  const gruposUltimosDiscursos = useMemo(() => {
    const filtrados = (historicos ?? []).filter(
      (h) =>
        h.dataRaw <= hoje &&
        (!dataInicio || h.dataRaw >= dataInicio) &&
        (!dataFim || h.dataRaw <= dataFim),
    );
    const porOrador = new Map<string, HistoricoDiscurso>();
    for (const h of filtrados) {
      const atual = porOrador.get(h.oradorId);
      if (!atual || h.dataRaw > atual.dataRaw) porOrador.set(h.oradorId, h);
    }
    const itens = [...porOrador.values()].sort((a, b) =>
      b.dataRaw.localeCompare(a.dataRaw),
    );
    const mapa = new Map<string, HistoricoDiscurso[]>();
    for (const h of itens) {
      const chave = h.dataRaw.slice(0, 7);
      mapa.set(chave, [...(mapa.get(chave) ?? []), h]);
    }
    return [...mapa.entries()]
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([chave, lista]) => ({ chave, itens: lista, rotulo: rotuloMesAno(chave) }));
  }, [historicos, dataInicio, dataFim, hoje]);

  /* Aba "Últimas atualizações": designações com atualizadoEm, agrupadas
     pelo mês/ano local da atualização. Registros sem o campo não entram. */
  const gruposAtualizacoes = useMemo(() => {
    const filtrados = (designacoes ?? []).flatMap((d) => {
      const ts = d.atualizadoEm;
      if (!ts || typeof ts.toDate !== "function") return [];
      const dt = ts.toDate();
      const diaRaw = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
      if (dataInicio && diaRaw < dataInicio) return [];
      if (dataFim && diaRaw > dataFim) return [];
      return [{ d, dt, mesAno: mesAnoDeData(dt) }];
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
  }, [designacoes, dataInicio, dataFim]);

  const gruposPorMes = useMemo(() => {
    const filtrados = (historicos ?? []).filter(
      (h) =>
        (!dataInicio || h.dataRaw >= dataInicio) &&
        (!dataFim || h.dataRaw <= dataFim),
    );
    const mapa = new Map<string, HistoricoDiscurso[]>();
    for (const h of filtrados) {
      const chave = h.dataRaw.slice(0, 7); // AAAA-MM
      const lista = mapa.get(chave) ?? [];
      lista.push(h);
      mapa.set(chave, lista);
    }
    return [...mapa.entries()]
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([chave, itens]) => ({
        chave,
        itens: [...itens].sort((a, b) => b.dataRaw.localeCompare(a.dataRaw)),
        rotulo: rotuloMesAno(chave),
      }));
  }, [historicos, dataInicio, dataFim]);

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
            <p className="text-sm font-bold text-ink">Filtrar por data</p>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <DateField
                id="controle-data-inicio"
                rotulo="De"
                opcional
                value={dataInicio}
                onChange={setDataInicio}
              />
              <DateField
                id="controle-data-fim"
                rotulo="Até"
                opcional
                value={dataFim}
                onChange={setDataFim}
              />
            </div>
            {(dataInicio || dataFim) && (
              <button
                type="button"
                onClick={() => {
                  setDataInicio("");
                  setDataFim("");
                }}
                className="mt-3 flex h-9 w-full items-center justify-center rounded-full border border-line bg-white text-xs font-bold text-ink-soft transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35"
              >
                Limpar filtros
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
              As estatísticas aparecem após a primeira designação de discurso.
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
                  Nenhum discurso realizado no período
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
                            key={h.oradorId}
                            className="flex items-center gap-3 border-b border-line/60 px-4 py-3 last:border-b-0"
                          >
                            <span className="w-14 shrink-0 text-sm font-bold text-ink">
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

          <div className="animate-fade-up rounded-3xl border border-line bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_rgba(16,24,40,0.06)]">
              <p className="text-xs font-bold uppercase tracking-wide text-ink-faint">
                Última utilização dos temas
              </p>
              {estatisticas.temas.length === 0 ? (
                <p className="mt-2 text-xs text-ink-faint">Sem registros.</p>
              ) : (
                <ul className="mt-2 flex flex-col gap-1.5">
                  {estatisticas.temas.slice(0, 10).map((t) => (
                    <li
                      key={t.temaChave}
                      className="flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="min-w-0 truncate font-medium text-ink">
                        {t.temaNumero != null && `${t.temaNumero}. `}
                        {t.temaTitulo ?? ""}
                      </span>
                      <span className="shrink-0 font-semibold text-ink-faint">
                        {exibicaoDeRaw(t.ultimaDataRaw)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

          {gruposPorMes.length > 0 && (
            <div className="animate-fade-up flex flex-col gap-3">
              <p className="px-1 text-xs font-bold uppercase tracking-wide text-ink-faint">
                Discursos por mês
              </p>
              {gruposPorMes.map((g) => (
                <div
                  key={g.chave}
                  className="overflow-hidden rounded-3xl border border-line bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_rgba(16,24,40,0.06)]"
                >
                  <div className="flex items-center justify-between border-b border-line px-4 py-3">
                    <p className="text-sm font-bold text-[#1e4a7a]">{g.rotulo}</p>
                    <p className="text-xs font-semibold text-ink-faint">
                      {g.itens.length} discurso{g.itens.length === 1 ? "" : "s"}
                    </p>
                  </div>
                  <ul className="flex flex-col">
                    {g.itens.map((h) => (
                      <li
                        key={`${h.oradorId}-${h.dataRaw}`}
                        className="flex items-center gap-3 border-b border-line/60 px-4 py-3 last:border-b-0"
                      >
                        <span className="w-14 shrink-0 text-sm font-bold text-ink">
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
                </div>
              ))}
            </div>
          )}
          </>
          ) : null}
      </main>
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
