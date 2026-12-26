import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, BarChart3, Loader2, RefreshCw } from "lucide-react";
import { usePageMeta } from "../hooks/usePageMeta";
import DateField from "../components/datas/DateField";
import { assinarHistorico } from "../services/designacaoService";
import { mensagemErroFirestore } from "../services/temasService";
import {
  ultimaUtilizacaoPorTema,
  ultimasDesignacoesPorOrador,
} from "../utils/designacao";
import { exibicaoDeRaw } from "../utils/datas";
import type { HistoricoDiscurso } from "../types/designacao";

function rotuloMesAno(mesAno: string): string {
  const [a, m] = mesAno.split("-").map(Number);
  const texto = new Intl.DateTimeFormat("pt-BR", {
    month: "long",
    year: "numeric",
  }).format(new Date(a, m - 1, 1));
  return texto.charAt(0).toUpperCase() + texto.slice(1);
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
  const [erro, setErro] = useState<string | null>(null);
  const [dataInicio, setDataInicio] = useState("");
  const [dataFim, setDataFim] = useState("");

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
      ultimas: ultimasDesignacoesPorOrador(hs),
      temas: ultimaUtilizacaoPorTema(hs),
      total: filtrados.length,
    };
  }, [historicos, dataInicio, dataFim]);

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

  const carregando = historicos === null;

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

        {!erro && !carregando && (historicos ?? []).length > 0 && (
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
        ) : !erro && (historicos ?? []).length === 0 ? (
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
          estatisticas.total === 0 ? (
            <div className="flex flex-col items-center rounded-3xl border border-line bg-white px-6 py-10 text-center">
              <BarChart3 size={28} className="mb-2 text-slate-300" />
              <p className="text-sm font-semibold text-ink">
                Nenhum discurso no período selecionado
              </p>
              <p className="mt-1 text-xs text-ink-faint">
                Ajuste as datas do filtro ou limpe para ver todo o histórico.
              </p>
            </div>
          ) : (
          <>
          <div className="animate-fade-up flex flex-col gap-3">
            <div className="rounded-3xl border border-line bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_rgba(16,24,40,0.06)]">
              <p className="text-xs font-bold uppercase tracking-wide text-ink-faint">
                Últimas designações por orador
              </p>
              {estatisticas.ultimas.length === 0 ? (
                <p className="mt-2 text-xs text-ink-faint">Sem registros.</p>
              ) : (
                <ul className="mt-2 flex flex-col gap-1.5">
                  {estatisticas.ultimas.map((u) => (
                    <li
                      key={`${u.oradorId}-${u.dataRaw}`}
                      className="flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="min-w-0 truncate font-medium text-ink">
                        {u.oradorNome}
                      </span>
                      <span className="shrink-0 font-semibold text-ink-faint">
                        {u.dataExibicao}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-3xl border border-line bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_rgba(16,24,40,0.06)]">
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
          )
        ) : null}
      </main>
    </div>
  );
}
