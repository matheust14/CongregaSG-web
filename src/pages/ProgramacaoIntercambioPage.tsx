import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Loader2,
  Pencil,
  RefreshCw,
  Search,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import { usePageMeta } from "../hooks/usePageMeta";
import { useToast } from "../components/Toast";
import ConfirmDialog from "../components/ConfirmDialog";
import DateField from "../components/datas/DateField";
import {
  assinarDiscussoesConflito,
  assinarFontesIntercambio,
  assinarIntercambios,
  assinarTokensPush,
  excluirIntercambio,
  limparMesIntercambio,
  mensagemErroFirestore,
  salvarIntercambio,
  type FontesIntercambioSnap,
} from "../services/intercambioService";
import { assinarTemas } from "../services/temasService";
import { listarOradores } from "../services/oradoresLocaisService";
import {
  filtrarOradores,
  filtrarTemas,
  montarOradores,
  temasParaOrador,
  type DocConflito,
} from "../utils/designacao";
import {
  intercambiosPorMes,
  oradorIndisponivelIntercambio,
  sugestoesCongregacao,
  type FontesIntercambio,
} from "../utils/intercambio";
import {
  calcularExpiracao,
  exibicaoDeRaw,
  rawValido,
} from "../utils/datas";
import type { Intercambio } from "../types/intercambio";
import type { OradorOpcao } from "../types/designacao";
import type { Tema } from "../types/tema";

function mesAtualMm(): string {
  return String(new Date().getMonth() + 1).padStart(2, "0");
}

const MESES_ANO = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

function mesPorExtenso(mesAno: string): string {
  const [a, m] = mesAno.split("-").map(Number);
  return new Intl.DateTimeFormat("pt-BR", {
    month: "long",
    year: "numeric",
  }).format(new Date(a, m - 1, 1));
}

const CLASSE_CAMPO =
  "h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-[15px] text-ink transition-[border-color,background-color,box-shadow] duration-200 focus:border-brand focus:bg-white focus:outline-none focus:ring-4 focus:ring-brand/10";

export default function ProgramacaoIntercambioPage() {
  usePageMeta("Programação de Intercâmbio");
  const navigate = useNavigate();
  const { toast } = useToast();

  const [aba, setAba] = useState<"nova" | "programacao">("nova");
  const [carregando, setCarregando] = useState(true);
  const [erroCarga, setErroCarga] = useState<string | null>(null);

  const [intercambios, setIntercambios] = useState<Intercambio[]>([]);
  const [oradores, setOradores] = useState<OradorOpcao[]>([]);
  const [temas, setTemas] = useState<Tema[]>([]);
  const [discursos, setDiscursos] = useState<DocConflito[] | null>(null);
  const [fontesSnap, setFontesSnap] = useState<FontesIntercambioSnap | null>(
    null,
  );
  const [, setTokensPush] = useState<Map<string, string>>(new Map());

  /* ---------- Formulário ---------- */
  const [dataRaw, setDataRaw] = useState("");
  const [oradorSel, setOradorSel] = useState<OradorOpcao | null>(null);
  const [buscaOrador, setBuscaOrador] = useState("");
  const [temaSel, setTemaSel] = useState<Tema | null>(null);
  const [buscaTema, setBuscaTema] = useState("");
  const [congregacao, setCongregacao] = useState("");
  const [horario, setHorario] = useState("");
  const [detalhes, setDetalhes] = useState("");
  const [editando, setEditando] = useState<Intercambio | null>(null);
  const [salvando, setSalvando] = useState(false);

  /* ---------- Programação ---------- */
  const [ano, setAno] = useState(() => new Date().getFullYear());
  const [mesesAbertos, setMesesAbertos] = useState<Set<string>>(
    () => new Set([mesAtualMm()]),
  );
  const [expandido, setExpandido] = useState<string | null>(null);
  const [excluindo, setExcluindo] = useState<Intercambio | null>(null);
  const [excluindoProc, setExcluindoProc] = useState(false);
  const [limpezaMes, setLimpezaMes] = useState<string | null>(null);
  const [limpandoProc, setLimpandoProc] = useState(false);

  /* ---------- Carga inicial (listeners cancelados ao sair) ---------- */

  useEffect(() => {
    const unsub = assinarIntercambios(
      (lista) => {
        setIntercambios(lista);
        setCarregando(false);
      },
      (e) => {
        console.error("Erro ao ler programacao_intercambio:", e);
        setErroCarga(mensagemErroFirestore(e));
        setCarregando(false);
      },
    );
    return unsub;
  }, []);

  useEffect(() => {
    const unsubD = assinarDiscussoesConflito(
      setDiscursos,
      (e) => console.error("Erro ao ler programacao_discursos:", e),
    );
    const unsubF = assinarFontesIntercambio(
      setFontesSnap,
      (e) => console.error("Erro ao ler fontes de conflito:", e),
    );
    const unsubT = assinarTokensPush(
      setTokensPush,
      (e) => console.error("Erro ao ler tokens de usuários:", e),
    );
    const unsubTemas = assinarTemas(
      setTemas,
      (e) => {
        console.error("Erro ao ler temas_discursos:", e);
        toast("error", mensagemErroFirestore(e));
      },
    );
    return () => {
      unsubD();
      unsubF();
      unsubT();
      unsubTemas();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let ativo = true;
    listarOradores()
      .then((locais) => {
        if (ativo) setOradores(montarOradores(locais, []));
      })
      .catch((e) => {
        console.error("Erro ao carregar oradores:", e);
        toast("error", mensagemErroFirestore(e));
      });
    return () => {
      ativo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---------- Conflitos ---------- */

  const conflitosProntos =
    discursos !== null && fontesSnap !== null;

  const fontesConflito = useMemo<FontesIntercambio>(() => {
    return {
      intercambios: intercambios.filter((i) => i.id !== editando?.id),
      discursos: discursos ?? [],
      intercambiosLs: fontesSnap?.intercambiosLs ?? [],
      discursosLs: fontesSnap?.discursosLs ?? [],
      ausencias: fontesSnap?.ausencias ?? [],
    };
  }, [intercambios, editando?.id, discursos, fontesSnap]);

  const dataValida = rawValido(dataRaw);

  const oradorOcupado = (o: OradorOpcao): boolean => {
    if (!dataValida || !conflitosProntos) return false;
    return oradorIndisponivelIntercambio(
      o.oradorId,
      dataRaw,
      fontesConflito,
      editando?.id,
    );
  };

  const oradoresDisponiveis = useMemo(() => {
    const semOcupados = oradores.filter((o) => !oradorOcupado(o));
    return filtrarOradores(semOcupados, buscaOrador);
  }, [oradores, buscaOrador, dataValida, conflitosProntos, dataRaw, fontesConflito, editando?.id]);
  // eslint-disable-next-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!oradorSel) return;
    if (oradorOcupado(oradorSel)) setOradorSel(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [oradorSel, dataRaw, conflitosProntos]);

  /* ---------- Temas ---------- */

  const temasDoOrador = useMemo(
    () => temasParaOrador(temas, oradorSel),
    [temas, oradorSel],
  );

  const temasFiltrados = useMemo(
    () => filtrarTemas(temasDoOrador, buscaTema),
    [temasDoOrador, buscaTema],
  );

  useEffect(() => {
    if (!temaSel) return;
    if (!temasDoOrador.some((t) => t.numero === temaSel.numero)) {
      setTemaSel(null);
    }
  }, [temaSel, temasDoOrador]);

  /* ---------- Sugestões de congregação ---------- */

  const sugestoesCongregacoes = useMemo(
    () => sugestoesCongregacao(intercambios),
    [intercambios],
  );

  /* ---------- Edição ---------- */

  const limparFormulario = () => {
    setDataRaw("");
    setOradorSel(null);
    setBuscaOrador("");
    setTemaSel(null);
    setBuscaTema("");
    setCongregacao("");
    setHorario("");
    setDetalhes("");
    setEditando(null);
  };

  const iniciarEdicao = (i: Intercambio) => {
    setEditando(i);
    setDataRaw(i.dataRaw);
    setOradorSel({
      oradorId: i.oradorId,
      nome: i.oradorNome,
      congregacao: "Local",
      temasIds: [],
      tipo: "local",
    });
    setBuscaOrador("");
    setTemaSel(
      temas.find((t) => String(t.numero) === String(i.temaNumero)) ??
        (i.temaNumero != null
          ? {
              numero: i.temaNumero,
              tema: i.temaTitulo,
              bloqueado: false,
              atualizadoEm: null,
            }
          : null),
    );
    setBuscaTema("");
    setCongregacao(i.congregacao);
    setHorario(i.horario);
    setDetalhes(i.detalhes);
    setAba("nova");
    setExpandido(null);
    window.scrollTo({ top: 0 });
  };

  const cancelarEdicao = () => {
    limparFormulario();
    setAba("programacao");
  };

  /* ---------- Salvar ---------- */

  const handleSalvar = async () => {
    if (!dataValida) {
      toast("info", "Selecione a data do intercâmbio.");
      return;
    }
    if (!oradorSel) {
      toast("info", "Selecione o orador.");
      return;
    }
    if (!temaSel) {
      toast("info", "Selecione o tema.");
      return;
    }
    if (!congregacao.trim()) {
      toast("info", "Informe a congregação de destino.");
      return;
    }
    if (!horario) {
      toast("info", "Informe o horário da reunião.");
      return;
    }
    if (oradorOcupado(oradorSel)) {
      toast("warning", "Este orador já está designado nesta data.");
      return;
    }

    const dados = {
      dataExibicao: exibicaoDeRaw(dataRaw),
      dataRaw,
      dataExpiracao: calcularExpiracao(dataRaw),
      oradorId: oradorSel.oradorId,
      oradorNome: oradorSel.nome,
      temaNumero: temaSel.numero,
      temaTitulo: temaSel.tema,
      temaId: String(temaSel.numero),
      congregacao: congregacao.trim(),
      horario,
      detalhes: detalhes.trim(),
    };

    setSalvando(true);
    try {
      await salvarIntercambio(dados, editando);
      toast(
        "success",
        editando
          ? "Intercâmbio atualizado com sucesso."
          : "Intercâmbio criado com sucesso.",
      );
      limparFormulario();
      setAba("programacao");
    } catch (e) {
      toast("error", mensagemErroFirestore(e));
    } finally {
      setSalvando(false);
    }
  };

  /* ---------- Exclusão / limpeza ---------- */

  const handleExcluir = async () => {
    if (!excluindo) return;
    setExcluindoProc(true);
    try {
      await excluirIntercambio(excluindo.id);
      toast("success", "Intercâmbio excluído.");
      setExcluindo(null);
      if (editando?.id === excluindo.id) limparFormulario();
    } catch (e) {
      toast("error", mensagemErroFirestore(e));
    } finally {
      setExcluindoProc(false);
    }
  };

  const handleLimparMes = async (mesAno: string) => {
    setLimpandoProc(true);
    try {
      const n = await limparMesIntercambio(mesAno);
      toast(
        "success",
        n === 0
          ? "Nenhum intercâmbio encontrado neste mês."
          : `${n} intercâmbio(s) de ${mesPorExtenso(mesAno)} excluído(s).`,
      );
      setLimpezaMes(null);
    } catch (e) {
      toast("error", mensagemErroFirestore(e));
    } finally {
      setLimpandoProc(false);
    }
  };

  /* ---------- Listagem por mês ---------- */

  const intercambiosPorMesMapa = useMemo(
    () => intercambiosPorMes(intercambios, ano),
    [intercambios, ano],
  );

  const alternarMes = (mm: string) =>
    setMesesAbertos((prev) => {
      const novo = new Set(prev);
      if (novo.has(mm)) novo.delete(mm);
      else novo.add(mm);
      return novo;
    });

  const aoVoltar = () => {
    if (editando) {
      cancelarEdicao();
      return;
    }
    if (aba === "programacao") {
      setAba("nova");
      return;
    }
    const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0;
    if (idx > 0) navigate(-1);
    else navigate("/");
  };

  /* ---------- Render ---------- */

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
            Programação de Intercâmbio
          </h1>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-col gap-4 px-4 pb-[140px] pt-24">
        {/* Abas */}
        <div
          role="tablist"
          aria-label="Seções de intercâmbio"
          className="flex gap-1 rounded-full border border-line bg-white/70 p-1 shadow-sm backdrop-blur"
        >
          {(
            [
              { id: "nova", label: "Novo intercâmbio", Icon: UserRound },
              { id: "programacao", label: "Programação", Icon: CalendarDays },
            ] as const
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={aba === id}
              onClick={() => setAba(id)}
              className={`flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full px-2 text-xs font-semibold transition-[background-color,color,box-shadow] duration-(--dur-fast) ease-(--ease-out) sm:text-sm ${
                aba === id
                  ? "bg-white text-brand shadow-sm"
                  : "text-ink-soft hover:text-ink"
              }`}
            >
              <Icon size={15} strokeWidth={1.75} aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>

        {erroCarga && (
          <div className="flex flex-col items-center rounded-3xl border border-red-100 bg-red-50/60 px-6 py-10 text-center">
            <p className="text-sm font-medium text-red-700">{erroCarga}</p>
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

        {aba === "nova" ? (
          /* ================= ABA NOVO INTERCÂMBIO ================= */
          <section
            role="tabpanel"
            aria-label="Novo intercâmbio"
            className="animate-fade-up flex flex-col gap-4"
          >
            {editando && (
              <div className="flex items-center justify-between rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3">
                <p className="text-xs font-bold text-amber-800">
                  Editando intercâmbio de {editando.dataExibicao}
                </p>
                <button
                  type="button"
                  onClick={cancelarEdicao}
                  aria-label="Cancelar edição"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-amber-700 transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-amber-400/50"
                >
                  <X size={16} />
                </button>
              </div>
            )}

            {/* Data */}
            <div className="rounded-3xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_rgba(16,24,40,0.06)]">
              <DateField
                id="intercambio-data"
                rotulo="Data do intercâmbio"
                obrigatorio
                value={dataRaw}
                onChange={setDataRaw}
              />
              {dataValida && (
                <p className="mt-2 text-xs font-medium text-ink-faint">
                  {exibicaoDeRaw(dataRaw)} · expira em{" "}
                  {exibicaoDeRaw(calcularExpiracao(dataRaw))}
                </p>
              )}
            </div>

            {/* Orador */}
            <div className="rounded-3xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_rgba(16,24,40,0.06)]">
              <p className="text-sm font-semibold text-ink">
                Orador <span className="text-danger">*</span>
              </p>

              {oradorSel ? (
                <div className="mt-3 flex items-center gap-3 rounded-2xl border border-brand/30 bg-brand-tint/50 px-4 py-3">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold text-ink">
                      {oradorSel.nome}
                    </span>
                    <span className="block truncate text-xs text-ink-faint">
                      Orador local
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setOradorSel(null)}
                    aria-label="Trocar orador"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ink-faint transition-colors hover:bg-white hover:text-danger focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35"
                  >
                    <X size={16} />
                  </button>
                </div>
              ) : (
                <>
                  <div className="relative mt-2">
                    <Search className="pointer-events-none absolute left-4 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-slate-400" />
                    <input
                      type="search"
                      value={buscaOrador}
                      onChange={(e) => setBuscaOrador(e.target.value)}
                      placeholder={
                        dataValida
                          ? "Buscar orador disponível..."
                          : "Selecione a data para buscar oradores"
                      }
                      disabled={!dataValida}
                      aria-label="Buscar orador"
                      className="h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 pl-11 pr-4 text-sm text-ink placeholder:text-slate-400 transition-[border-color,background-color,box-shadow] duration-200 focus:border-brand focus:bg-white focus:outline-none focus:ring-4 focus:ring-brand/10 disabled:opacity-60"
                    />
                  </div>

                  <div className="scrollbar-fina mt-3 max-h-56 overflow-y-auto rounded-2xl border border-line">
                    {!dataValida ? (
                      <p className="px-4 py-6 text-center text-xs font-medium text-ink-faint">
                        Informe a data do intercâmbio primeiro.
                      </p>
                    ) : !conflitosProntos ? (
                      <p className="flex items-center justify-center gap-2 px-4 py-6 text-xs font-medium text-ink-faint">
                        <Loader2 size={14} className="animate-spin" />
                        Verificando disponibilidade...
                      </p>
                    ) : oradoresDisponiveis.length === 0 ? (
                      <p className="px-4 py-6 text-center text-xs font-medium text-ink-faint">
                        {buscaOrador.trim()
                          ? "Nenhum orador encontrado para essa busca."
                          : "Nenhum orador disponível nesta data."}
                      </p>
                    ) : (
                      <ul>
                        {oradoresDisponiveis.map((o) => (
                          <li key={o.oradorId}>
                            <button
                              type="button"
                              onClick={() => {
                                setOradorSel(o);
                                setBuscaOrador("");
                              }}
                              className="flex w-full items-center gap-3 border-b border-line/60 px-4 py-2.5 text-left transition-colors last:border-b-0 hover:bg-brand-tint/50 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-brand/35"
                            >
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm font-semibold text-ink">
                                  {o.nome}
                                </span>
                                <span className="block truncate text-xs text-ink-faint">
                                  Orador local
                                </span>
                              </span>
                              <ChevronDown
                                size={16}
                                className="-rotate-90 shrink-0 text-slate-300"
                                aria-hidden="true"
                              />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  {dataValida && conflitosProntos && (
                    <p className="mt-2 text-[11px] font-medium text-ink-faint">
                      Oradores já designados ou ausentes nesta data ficam
                      ocultos.
                    </p>
                  )}
                </>
              )}
            </div>

            {/* Tema */}
            <div className="rounded-3xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_rgba(16,24,40,0.06)]">
              <p className="text-sm font-semibold text-ink">
                Tema <span className="text-danger">*</span>
              </p>

              {!oradorSel ? (
                <p className="mt-3 rounded-2xl border border-dashed border-line px-4 py-3 text-center text-xs font-medium text-ink-faint">
                  Selecione o orador para ver os temas disponíveis.
                </p>
              ) : temaSel ? (
                <div className="mt-3 flex items-center gap-3 rounded-2xl border border-brand/30 bg-brand-tint/50 px-4 py-3">
                  <span className="w-9 shrink-0 text-sm font-bold text-brand">
                    {temaSel.numero}.
                  </span>
                  <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink-body">
                    {temaSel.tema}
                  </span>
                  <button
                    type="button"
                    onClick={() => setTemaSel(null)}
                    aria-label="Trocar tema"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ink-faint transition-colors hover:bg-white hover:text-danger focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35"
                  >
                    <X size={16} />
                  </button>
                </div>
              ) : (
                <>
                  <div className="relative mt-2">
                    <Search className="pointer-events-none absolute left-4 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-slate-400" />
                    <input
                      type="search"
                      value={buscaTema}
                      onChange={(e) => setBuscaTema(e.target.value)}
                      placeholder="Buscar por número ou título..."
                      aria-label="Buscar tema"
                      className="h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 pl-11 pr-4 text-sm text-ink placeholder:text-slate-400 transition-[border-color,background-color,box-shadow] duration-200 focus:border-brand focus:bg-white focus:outline-none focus:ring-4 focus:ring-brand/10"
                    />
                  </div>
                  <div className="scrollbar-fina mt-3 max-h-56 overflow-y-auto rounded-2xl border border-line">
                    {temasFiltrados.length === 0 ? (
                      <p className="px-4 py-6 text-center text-xs font-medium text-ink-faint">
                        {buscaTema.trim()
                          ? "Nenhum tema encontrado."
                          : oradorSel.temasIds.length > 0
                            ? "Este orador não tem temas vinculados disponíveis."
                            : "Nenhum tema disponível."}
                      </p>
                    ) : (
                      <ul>
                        {temasFiltrados.map((t) => (
                          <li key={t.numero}>
                            <button
                              type="button"
                              onClick={() => {
                                setTemaSel(t);
                                setBuscaTema("");
                              }}
                              className="flex w-full items-center gap-3 border-b border-line/60 px-4 py-2.5 text-left transition-colors last:border-b-0 hover:bg-brand-tint/50 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-brand/35"
                            >
                              <span className="w-9 shrink-0 text-sm font-bold text-brand">
                                {t.numero}.
                              </span>
                              <span className="min-w-0 flex-1 text-sm font-medium text-ink-body">
                                {t.tema}
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* Congregação destino */}
            <div className="rounded-3xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_rgba(16,24,40,0.06)]">
              <label
                htmlFor="intercambio-congregacao"
                className="text-sm font-semibold text-ink"
              >
                Congregação de destino <span className="text-danger">*</span>
              </label>
              <input
                id="intercambio-congregacao"
                type="text"
                value={congregacao}
                onChange={(e) => setCongregacao(e.target.value)}
                placeholder="Ex.: Oeste Guará"
                list="intercambio-congregacoes"
                className={`${CLASSE_CAMPO} mt-2`}
              />
              <datalist id="intercambio-congregacoes">
                {sugestoesCongregacoes.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
              {sugestoesCongregacoes.length > 0 && (
                <p className="mt-2 text-[11px] font-medium text-ink-faint">
                  Sugestões baseadas nos intercâmbios já programados.
                </p>
              )}
            </div>

            {/* Horário + Detalhes */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-3xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_rgba(16,24,40,0.06)]">
                <label
                  htmlFor="intercambio-horario"
                  className="flex items-center gap-1.5 text-sm font-semibold text-ink"
                >
                  <Clock size={14} className="text-brand" aria-hidden="true" />
                  Horário <span className="text-danger">*</span>
                </label>
                <input
                  id="intercambio-horario"
                  type="time"
                  value={horario}
                  onChange={(e) => setHorario(e.target.value)}
                  className={`${CLASSE_CAMPO} mt-2`}
                />
              </div>

              <div className="rounded-3xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_rgba(16,24,40,0.06)]">
                <label
                  htmlFor="intercambio-detalhes"
                  className="text-sm font-semibold text-ink"
                >
                  Detalhes{" "}
                  <span className="text-xs font-medium text-ink-faint">
                    (opcional)
                  </span>
                </label>
                <input
                  id="intercambio-detalhes"
                  type="text"
                  value={detalhes}
                  onChange={(e) => setDetalhes(e.target.value)}
                  placeholder="Opcional — anotações sobre o intercâmbio"
                  className={`${CLASSE_CAMPO} mt-2`}
                />
              </div>
            </div>

            {/* Ações */}
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => void handleSalvar()}
                disabled={salvando}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-brand text-[15px] font-bold text-white shadow-sm transition-[background-color,transform] duration-(--dur-fast) ease-(--ease-out) hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35 focus-visible:ring-offset-2 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {salvando && <Loader2 size={17} className="animate-spin" />}
                {editando ? "Salvar alterações" : "Adicionar intercâmbio"}
              </button>
              {editando && (
                <button
                  type="button"
                  onClick={cancelarEdicao}
                  className="flex h-11 w-full items-center justify-center rounded-full border border-line bg-white text-sm font-bold text-ink-soft transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35"
                >
                  Cancelar edição
                </button>
              )}
            </div>
          </section>
        ) : (
          /* ================= ABA PROGRAMAÇÃO ================= */
          <section
            role="tabpanel"
            aria-label="Programação de intercâmbio"
            className="animate-fade-up flex flex-col gap-3"
          >
            <p className="text-center text-sm text-ink-faint">
              Organize os intercâmbios da congregação.
            </p>

            {/* Seletor de ano */}
            <div className="flex items-center justify-between rounded-3xl border border-line bg-white px-2 py-3 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_rgba(16,24,40,0.06)]">
              <button
                type="button"
                onClick={() => setAno((a) => a - 1)}
                aria-label="Ano anterior"
                className="flex h-11 w-11 items-center justify-center rounded-full text-brand transition-colors hover:bg-brand-tint focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35"
              >
                <ChevronLeft size={22} />
              </button>
              <div className="text-center">
                <p className="text-xl font-bold text-ink">{ano}</p>
                <p className="text-xs font-semibold text-brand">
                  Ano selecionado
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAno((a) => a + 1)}
                aria-label="Próximo ano"
                className="flex h-11 w-11 items-center justify-center rounded-full text-brand transition-colors hover:bg-brand-tint focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35"
              >
                <ChevronRight size={22} />
              </button>
            </div>

            {carregando ? (
              <div className="flex items-center justify-center gap-2 rounded-3xl border border-line bg-white px-6 py-12 text-sm font-medium text-ink-faint">
                <Loader2 size={16} className="animate-spin" />
                Carregando programação...
              </div>
            ) : (
              <ul className="flex flex-col gap-3">
                {MESES_ANO.map((nome, i) => {
                  const mm = String(i + 1).padStart(2, "0");
                  const itens = intercambiosPorMesMapa.get(mm) ?? [];
                  const abertoMes = mesesAbertos.has(mm);
                  const mesAno = `${ano}-${mm}`;
                  const ehMesAtual =
                    ano === new Date().getFullYear() && mm === mesAtualMm();
                  return (
                    <li
                      key={mm}
                      className={`overflow-hidden rounded-3xl border border-line bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_rgba(16,24,40,0.06)] ${ehMesAtual ? "ring-2 ring-brand/30" : ""}`}
                    >
                      <button
                        type="button"
                        onClick={() => alternarMes(mm)}
                        aria-expanded={abertoMes}
                        className="flex w-full items-center gap-3 px-5 py-4 text-left transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-brand/35"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-1.5">
                            <span className="block text-[15px] font-bold text-[#1e4a7a]">
                              {nome}
                            </span>
                            {ehMesAtual && (
                              <span className="rounded-full bg-brand-tint px-1.5 py-0.5 text-[10px] font-bold text-brand">
                                Atual
                              </span>
                            )}
                          </span>
                          <span className="block text-xs text-ink-faint">
                            {itens.length} intercâmbio{itens.length === 1 ? "" : "s"}
                          </span>
                        </span>
                        <ChevronDown
                          size={18}
                          className={`shrink-0 text-slate-400 transition-transform duration-200 ${abertoMes ? "rotate-180" : ""}`}
                          aria-hidden="true"
                        />
                      </button>

                      {abertoMes && (
                        <div className="animate-fade-up border-t border-line px-4 pb-4 pt-3">
                          {itens.length === 0 ? (
                            <p className="py-3 text-center text-xs text-ink-faint">
                              Nenhum intercâmbio neste mês.
                            </p>
                          ) : (
                            <>
                              <ul className="flex flex-col gap-2">
                                {itens.map((i) => {
                                  const aberto = expandido === i.id;
                                  return (
                                    <li
                                      key={i.id}
                                      className="overflow-hidden rounded-2xl border border-line bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]"
                                    >
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setExpandido(aberto ? null : i.id)
                                        }
                                        aria-expanded={aberto}
                                        className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-brand/35"
                                      >
                                        <div className="min-w-0 flex-1">
                                          <span className="text-sm font-bold text-ink">
                                            {i.dataExibicao}
                                          </span>
                                          <p className="mt-0.5 truncate text-sm font-medium text-ink-body">
                                            {i.oradorNome}
                                          </p>
                                          <p className="truncate text-xs text-ink-faint">
                                            {i.temaNumero != null && `${i.temaNumero}. `}
                                            {i.temaTitulo}
                                          </p>
                                        </div>
                                        <ChevronDown
                                          size={18}
                                          className={`shrink-0 text-slate-400 transition-transform duration-200 ${aberto ? "rotate-180" : ""}`}
                                          aria-hidden="true"
                                        />
                                      </button>

                                      {aberto && (
                                        <div className="animate-fade-up border-t border-line px-4 pb-4 pt-3">
                                          <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
                                            <div>
                                              <dt className="font-semibold text-ink-faint">
                                                Destino
                                              </dt>
                                              <dd className="font-medium text-ink">
                                                {i.congregacao}
                                              </dd>
                                            </div>
                                            <div>
                                              <dt className="font-semibold text-ink-faint">
                                                Horário
                                              </dt>
                                              <dd className="font-medium text-ink">
                                                {i.horario}
                                              </dd>
                                            </div>
                                            <div className="col-span-2">
                                              <dt className="font-semibold text-ink-faint">
                                                Expira em
                                              </dt>
                                              <dd className="font-medium text-ink">
                                                {exibicaoDeRaw(i.dataExpiracao)}
                                              </dd>
                                            </div>
                                            {i.detalhes && (
                                              <div className="col-span-2">
                                                <dt className="font-semibold text-ink-faint">
                                                  Detalhes
                                                </dt>
                                                <dd className="font-medium text-ink">
                                                  {i.detalhes}
                                                </dd>
                                              </div>
                                            )}
                                          </dl>

                                          <div className="mt-2 flex gap-2">
                                            <button
                                              type="button"
                                              onClick={() => iniciarEdicao(i)}
                                              className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full border border-brand/30 bg-white text-xs font-bold text-brand transition-colors hover:bg-brand hover:text-white focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35"
                                            >
                                              <Pencil size={13} />
                                              Editar
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() => setExcluindo(i)}
                                              className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full border border-red-200 bg-white text-xs font-bold text-danger transition-colors hover:bg-danger hover:text-white focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-danger/35"
                                            >
                                              <Trash2 size={13} />
                                              Excluir
                                            </button>
                                          </div>
                                        </div>
                                      )}
                                    </li>
                                  );
                                })}
                              </ul>

                              <button
                                type="button"
                                onClick={() => setLimpezaMes(mesAno)}
                                disabled={limpandoProc}
                                className="mt-3 flex h-10 w-full items-center justify-center gap-1.5 rounded-full border border-red-200 bg-white text-xs font-bold text-danger transition-colors hover:bg-danger hover:text-white focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-danger/35 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                {limpandoProc ? (
                                  <Loader2 size={13} className="animate-spin" />
                                ) : (
                                  <Trash2 size={13} />
                                )}
                                Limpar intercâmbios do mês
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        )}
      </main>

      {/* Confirmação de exclusão */}
      <ConfirmDialog
        aberto={excluindo !== null}
        titulo="Excluir intercâmbio"
        mensagem={
          excluindo
            ? `Excluir o intercâmbio de ${excluindo.oradorNome} em ${excluindo.dataExibicao}?`
            : ""
        }
        textoConfirmar="Excluir"
        processando={excluindoProc}
        onConfirmar={() => void handleExcluir()}
        onCancelar={() => setExcluindo(null)}
      />

      {/* Confirmação de limpeza mensal */}
      <ConfirmDialog
        aberto={limpezaMes !== null}
        titulo="Limpar intercâmbios do mês"
        mensagem={`Serão excluídos todos os intercâmbios de ${limpezaMes ? mesPorExtenso(limpezaMes) : ""} (${limpezaMes ? (intercambiosPorMesMapa.get(limpezaMes.slice(5, 7)) ?? []).length : 0} encontrados).`}
        textoConfirmar="Limpar mês"
        processando={limpandoProc}
        onConfirmar={() => limpezaMes && void handleLimparMes(limpezaMes)}
        onCancelar={() => setLimpezaMes(null)}
      />
    </div>
  );
}
