import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Pencil,
  RefreshCw,
  Search,
  Trash2,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { usePageMeta } from "../hooks/usePageMeta";
import { useToast } from "../components/Toast";
import ConfirmDialog from "../components/ConfirmDialog";
import BottomSheet from "../components/BottomSheet";
import DateField from "../components/datas/DateField";
import {
  alterarStatusDesignacao,
  assinarDesignacoes,
  assinarFontesConflito,
  assinarHistorico,
  excluirDesignacao,
  limparMesProgramacao,
  salvarDesignacao,
  type FontesExternas,
} from "../services/designacaoService";
import { assinarTemas, mensagemErroFirestore } from "../services/temasService";
import { listarOradores } from "../services/oradoresLocaisService";
import { listarVisitantes } from "../services/oradoresVisitantesService";
import {
  calcularExpiracao,
  exibicaoDeRaw,
  filtrarOradores,
  filtrarTemas,
  montarOradores,
  oradorConflita,
  rawValido,
  temasParaOrador,
  ultimaUtilizacaoPorTema,
  ultimasDesignacoesPorOrador,
  type FontesConflito,
} from "../utils/designacao";
import type {
  Designacao,
  HistoricoDiscurso,
  OradorOpcao,
  StatusDesignacao,
  TipoOrador,
} from "../types/designacao";
import type { Tema } from "../types/tema";

const ROTULO_STATUS: Record<StatusDesignacao, string> = {
  pendente: "Pendente",
  aceito: "Aceito",
  recusado: "Recusado",
};

const CLASSE_STATUS: Record<StatusDesignacao, string> = {
  pendente: "bg-amber-100 text-amber-700",
  aceito: "bg-emerald-100 text-emerald-700",
  recusado: "bg-red-100 text-red-700",
};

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

export default function ProgramacaoDiscursoPage() {
  usePageMeta("Designação de Discursos Públicos");
  const navigate = useNavigate();
  const { toast } = useToast();

  const [aba, setAba] = useState<"nova" | "programacao">("nova");
  const [carregando, setCarregando] = useState(true);
  const [erroCarga, setErroCarga] = useState<string | null>(null);

  const [designacoes, setDesignacoes] = useState<Designacao[]>([]);
  const [historicos, setHistoricos] = useState<HistoricoDiscurso[]>([]);
  const [fontesExternas, setFontesExternas] = useState<FontesExternas | null>(null);
  const [oradores, setOradores] = useState<OradorOpcao[]>([]);
  const [temas, setTemas] = useState<Tema[]>([]);

  // Formulário
  const [dataRaw, setDataRaw] = useState("");
  const [tipoOrador, setTipoOrador] = useState<TipoOrador>("local");
  const [oradorSel, setOradorSel] = useState<OradorOpcao | null>(null);
  const [buscaOrador, setBuscaOrador] = useState("");
  const [temaSel, setTemaSel] = useState<Tema | null>(null);
  const [buscaTema, setBuscaTema] = useState("");
  const [editando, setEditando] = useState<Designacao | null>(null);
  const [salvando, setSalvando] = useState(false);

  // Lista / exclusão / limpeza
  const [ano, setAno] = useState(() => new Date().getFullYear());
  const [mesesAbertos, setMesesAbertos] = useState<Set<string>>(
    () => new Set([mesAtualMm()]),
  );
  const [expandido, setExpandido] = useState<string | null>(null);
  const [excluindo, setExcluindo] = useState<Designacao | null>(null);
  const [excluindoProc, setExcluindoProc] = useState(false);
  const [statusMudando, setStatusMudando] = useState<string | null>(null);
  const [limpezaMes, setLimpezaMes] = useState<string | null>(null);
  const [limpandoProc, setLimpandoProc] = useState(false);

  /* ---------- Carga inicial ---------- */

  useEffect(() => {
    const unsub = assinarDesignacoes(
      (lista) => {
        setDesignacoes(lista);
        setCarregando(false);
      },
      (e) => {
        console.error("Erro ao ler programacao_discursos:", e);
        setErroCarga(mensagemErroFirestore(e));
        setCarregando(false);
      },
    );
    return unsub;
  }, []);

  useEffect(() => {
    const unsubH = assinarHistorico(
      setHistoricos,
      (e) => console.error("Erro ao ler historico_discursos:", e),
    );
    const unsubF = assinarFontesConflito(
      setFontesExternas,
      (e) => console.error("Erro ao ler fontes de conflito:", e),
    );
    const unsubT = assinarTemas(
      setTemas,
      (e) => {
        console.error("Erro ao ler temas_discursos:", e);
        toast("error", mensagemErroFirestore(e));
      },
    );
    return () => {
      unsubH();
      unsubF();
      unsubT();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let ativo = true;
    Promise.all([listarOradores(), listarVisitantes()])
      .then(([locais, visitantes]) => {
        if (ativo) setOradores(montarOradores(locais, visitantes));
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

  const conflitosProntos = fontesExternas !== null;

  const fontesConflito = useMemo<FontesConflito>(() => {
    const programacao: FontesConflito["programacao"] = [
      // designações atuais (exceto a que está sendo editada)
      ...designacoes
        .filter((d) => d.id !== editando?.id)
        .map((d) => ({
          oradorId: d.oradorId,
          status: d.status,
          dataRaw: d.dataRaw,
        })),
      // snapshot _ls
      ...(fontesExternas?.programacaoLs ?? []),
    ];
    return {
      programacao,
      intercambios: fontesExternas?.intercambios ?? [],
      ausencias: fontesExternas?.ausencias ?? [],
    };
  }, [designacoes, fontesExternas, editando?.id]);

  const dataValida = rawValido(dataRaw);

  /** Orador conflita na data selecionada (se data válida). */
  const oradorOcupado = useCallback(
    (o: OradorOpcao): boolean => {
      if (!dataValida || !conflitosProntos) return false;
      return oradorConflita(o.oradorId, o.tipo, dataRaw, fontesConflito);
    },
    [dataValida, conflitosProntos, dataRaw, fontesConflito],
  );

  const oradoresDoTipo = useMemo(
    () => oradores.filter((o) => o.tipo === tipoOrador),
    [oradores, tipoOrador],
  );

  const oradoresDisponiveis = useMemo(() => {
    const semOcupados = oradoresDoTipo.filter((o) => !oradorOcupado(o));
    return filtrarOradores(semOcupados, buscaOrador);
  }, [oradoresDoTipo, oradorOcupado, buscaOrador]);

  // Se a seleção ficar inválida (data/tipo mudou ou virou conflito), limpa.
  useEffect(() => {
    if (!oradorSel) return;
    if (oradorSel.tipo !== tipoOrador || oradorOcupado(oradorSel)) {
      setOradorSel(null);
    }
  }, [oradorSel, tipoOrador, oradorOcupado]);

  /* ---------- Temas ---------- */

  const temasDoOrador = useMemo(
    () => temasParaOrador(temas, oradorSel),
    [temas, oradorSel],
  );

  const temasFiltrados = useMemo(
    () => filtrarTemas(temasDoOrador, buscaTema),
    [temasDoOrador, buscaTema],
  );

  // Tema deve pertencer à lista do orador; se sair, limpa.
  useEffect(() => {
    if (!temaSel) return;
    if (!temasDoOrador.some((t) => t.numero === temaSel.numero)) {
      setTemaSel(null);
    }
  }, [temaSel, temasDoOrador]);

  /* ---------- Edição ---------- */

  const limparFormulario = () => {
    setDataRaw("");
    setTipoOrador("local");
    setOradorSel(null);
    setBuscaOrador("");
    setTemaSel(null);
    setBuscaTema("");
    setEditando(null);
  };

  const iniciarEdicao = (d: Designacao) => {
    setEditando(d);
    setDataRaw(d.dataRaw);
    setTipoOrador(d.tipoOrador);
    setOradorSel({
      oradorId: d.oradorId,
      nome: d.oradorNome,
      congregacao: d.congregacao,
      temasIds: [],
      tipo: d.tipoOrador,
    });
    setBuscaOrador("");
    setTemaSel(
      temas.find((t) => String(t.numero) === String(d.temaNumero)) ??
        (d.temaNumero != null
          ? {
              numero: d.temaNumero,
              tema: d.temaTitulo,
              bloqueado: false,
              atualizadoEm: null,
            }
          : null),
    );
    setBuscaTema("");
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
      toast("info", "Selecione a data do discurso.");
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
    if (oradorOcupado(oradorSel)) {
      toast("warning", "Este orador já está designado nesta data.");
      return;
    }

    const dados = {
      dataExibicao: exibicaoDeRaw(dataRaw),
      dataRaw,
      dataExpiracao: calcularExpiracao(dataRaw),
      tipoOrador,
      oradorId: oradorSel.oradorId,
      oradorNome: oradorSel.nome,
      temaNumero: temaSel.numero,
      temaTitulo: temaSel.tema,
      temaId: String(temaSel.numero),
      congregacao: oradorSel.congregacao,
    };

    setSalvando(true);
    try {
      await salvarDesignacao(dados, editando);
      toast(
        "success",
        editando
          ? "Designação atualizada com sucesso."
          : "Designação criada com sucesso.",
      );
      limparFormulario();
      setAba("programacao");
    } catch (e) {
      toast("error", mensagemErroFirestore(e));
    } finally {
      setSalvando(false);
    }
  };

  /* ---------- Status / exclusão / limpeza ---------- */

  const handleStatus = async (d: Designacao, status: "aceito" | "recusado") => {
    setStatusMudando(d.id);
    try {
      await alterarStatusDesignacao(d.id, status);
      toast("success", `Status alterado para ${ROTULO_STATUS[status].toLowerCase()}.`);
    } catch (e) {
      toast("error", mensagemErroFirestore(e));
    } finally {
      setStatusMudando(null);
    }
  };

  const handleExcluir = async (manterHistorico: boolean) => {
    if (!excluindo) return;
    setExcluindoProc(true);
    try {
      await excluirDesignacao(excluindo, manterHistorico);
      toast(
        "success",
        manterHistorico
          ? "Designação excluída (histórico mantido)."
          : "Designação e histórico excluídos.",
      );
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
      const n = await limparMesProgramacao(mesAno);
      toast(
        "success",
        n === 0
          ? "Nenhuma designação encontrada neste mês."
          : `${n} designação(ões) de ${mesPorExtenso(mesAno)} excluída(s). Histórico preservado.`,
      );
      setLimpezaMes(null);
    } catch (e) {
      toast("error", mensagemErroFirestore(e));
    } finally {
      setLimpandoProc(false);
    }
  };

  /* ---------- Listagem por mês do ano selecionado ---------- */

  const designacoesPorMes = useMemo(() => {
    const mapa = new Map<string, Designacao[]>();
    const prefixo = `${ano}-`;
    for (const d of designacoes) {
      if (!d.dataRaw.startsWith(prefixo)) continue;
      const mm = d.dataRaw.slice(5, 7);
      const lista = mapa.get(mm) ?? [];
      lista.push(d);
      mapa.set(mm, lista);
    }
    for (const lista of mapa.values()) {
      lista.sort((a, b) => a.dataRaw.localeCompare(b.dataRaw));
    }
    return mapa;
  }, [designacoes, ano]);

  /** Datas já com designação — marcadas como ocupadas no DatePicker. */
  const datasOcupadas = useMemo(
    () => new Set(designacoes.map((d) => d.dataRaw)),
    [designacoes],
  );

  const alternarMes = (mm: string) =>
    setMesesAbertos((prev) => {
      const novo = new Set(prev);
      if (novo.has(mm)) novo.delete(mm);
      else novo.add(mm);
      return novo;
    });

  /* ---------- Estatísticas ---------- */

  const estatisticas = useMemo(() => {
    const hs = historicos.map((h) => ({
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
    };
  }, [historicos]);

  const aoVoltar = () => {
    if (editando) {
      cancelarEdicao();
      return;
    }
    if (aba === "programacao") {
      setAba("nova");
      return;
    }
    navigate("/arranjo-oradores/oradores");
  };

  const designacaoNaData = useMemo(
    () =>
      designacoes.find(
        (d) => d.dataRaw === dataRaw && d.id !== editando?.id,
      ) ?? null,
    [designacoes, dataRaw, editando?.id],
  );

  return (
    <div className="animate-fade-up min-h-dvh bg-page">
      {/* Header */}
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
            Designação de Discursos Públicos
          </h1>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-col gap-4 px-4 pb-[140px] pt-24">
        {/* Abas */}
        <div
          role="tablist"
          aria-label="Seções de designação"
          className="flex gap-1 rounded-full border border-line bg-white/70 p-1 shadow-sm backdrop-blur"
        >
          {(
            [
              { id: "nova", label: "Nova", Icon: UserRound },
              { id: "programacao", label: "Programação", Icon: CalendarDays },
            ] as const
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={aba === id}
              onClick={() => setAba(id)}
              className={`flex h-10 flex-1 items-center justify-center gap-2 rounded-full text-sm font-semibold transition-[background-color,color,box-shadow] duration-(--dur-fast) ease-(--ease-out) ${
                aba === id
                  ? "bg-white text-brand shadow-sm"
                  : "text-ink-soft hover:text-ink"
              }`}
            >
              <Icon size={16} strokeWidth={1.75} aria-hidden="true" />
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
          /* ================= ABA NOVA DESIGNAÇÃO ================= */
          <section
            role="tabpanel"
            aria-label="Nova designação de discurso"
            className="animate-fade-up flex flex-col gap-4"
          >
            {editando && (
              <div className="flex items-center justify-between gap-3 rounded-3xl border border-brand/30 bg-brand-tint/60 px-4 py-3">
                <p className="text-xs font-semibold text-brand">
                  Editando designação de {editando.dataExibicao}
                </p>
                <button
                  type="button"
                  onClick={cancelarEdicao}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-brand transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35"
                  aria-label="Cancelar edição"
                >
                  <X size={16} />
                </button>
              </div>
            )}

            {/* Data */}
            <div className="rounded-3xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_rgba(16,24,40,0.06)]">
              <DateField
                id="designacao-data"
                rotulo="Data do discurso"
                obrigatorio
                value={dataRaw}
                onChange={setDataRaw}
                ocupadas={datasOcupadas}
              />
              {dataValida && (
                <p className="mt-2 text-xs font-medium text-ink-faint">
                  {exibicaoDeRaw(dataRaw)} · expira em{" "}
                  {exibicaoDeRaw(calcularExpiracao(dataRaw))}
                </p>
              )}
              {dataValida && designacaoNaData && (
                <p className="mt-1 text-xs font-semibold text-amber-700">
                  Já existe designação em {designacaoNaData.dataExibicao} — ao
                  salvar, ela será substituída.
                </p>
              )}
            </div>

            {/* Tipo de orador */}
            <div className="rounded-3xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_rgba(16,24,40,0.06)]">
              <p className="text-sm font-semibold text-ink">
                Tipo de orador <span className="text-danger">*</span>
              </p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {(
                  [
                    { id: "local", label: "Local", Icon: Users },
                    { id: "visitante", label: "Visitante", Icon: UserRound },
                  ] as const
                ).map(({ id, label, Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setTipoOrador(id);
                      setOradorSel(null);
                      setBuscaOrador("");
                    }}
                    aria-pressed={tipoOrador === id}
                    className={`flex h-11 items-center justify-center gap-2 rounded-2xl border text-sm font-bold transition-[background-color,border-color,color] duration-(--dur-fast) ${
                      tipoOrador === id
                        ? "border-brand bg-brand text-white"
                        : "border-slate-200 bg-slate-50 text-ink-soft hover:border-brand/40"
                    }`}
                  >
                    <Icon size={16} strokeWidth={2} aria-hidden="true" />
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Orador */}
            <div className="rounded-3xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_rgba(16,24,40,0.06)]">
              <p className="text-sm font-semibold text-ink">
                Orador <span className="text-danger">*</span>
              </p>

              {oradorSel ? (
                <div className="mt-3 flex items-center gap-3 rounded-2xl border border-brand/30 bg-brand-tint/50 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-ink">
                      {oradorSel.nome}
                    </p>
                    <p className="truncate text-xs font-medium text-ink-faint">
                      {oradorSel.congregacao}
                    </p>
                  </div>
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
                        Informe a data do discurso primeiro.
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
                          <li key={`${o.tipo}-${o.oradorId}`}>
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
                                  {o.congregacao}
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

            {/* Ações */}
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => void handleSalvar()}
                disabled={salvando}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-brand text-[15px] font-bold text-white shadow-sm transition-[background-color,transform] duration-(--dur-fast) ease-(--ease-out) hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35 focus-visible:ring-offset-2 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {salvando && <Loader2 size={17} className="animate-spin" />}
                {salvando
                  ? "Salvando..."
                  : editando
                    ? "Salvar alterações"
                    : "Salvar designação"}
              </button>
              {editando && (
                <button
                  type="button"
                  onClick={cancelarEdicao}
                  className="flex h-11 w-full items-center justify-center rounded-full bg-danger text-sm font-bold text-white shadow-sm transition-[background-color,transform] duration-(--dur-fast) ease-(--ease-out) hover:bg-red-600 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-danger/35 focus-visible:ring-offset-2 active:scale-[0.97]"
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
            aria-label="Programação de discursos"
            className="animate-fade-up flex flex-col gap-3"
          >
            <p className="text-center text-sm text-ink-faint">
              Organize os discursos públicos na congregação.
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
                  const itens = designacoesPorMes.get(mm) ?? [];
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
                            {itens.length} discurso{itens.length === 1 ? "" : "s"}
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
                              Nenhuma designação neste mês.
                            </p>
                          ) : (
                            <>
                              <ul className="flex flex-col gap-2">
                                {itens.map((d) => {
                  const aberto = expandido === d.id;
                  return (
                    <li
                      key={d.id}
                      className="overflow-hidden rounded-3xl border border-line bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_rgba(16,24,40,0.06)]"
                    >
                      <button
                        type="button"
                        onClick={() => setExpandido(aberto ? null : d.id)}
                        aria-expanded={aberto}
                        className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-brand/35"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-bold text-ink">
                              {d.dataExibicao}
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${CLASSE_STATUS[d.status]}`}
                            >
                              {ROTULO_STATUS[d.status]}
                            </span>
                          </div>
                          <p className="mt-0.5 truncate text-sm font-medium text-ink-body">
                            {d.oradorNome}
                          </p>
                          <p className="truncate text-xs text-ink-faint">
                            {d.temaNumero != null && `${d.temaNumero}. `}
                            {d.temaTitulo}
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
                                Tipo
                              </dt>
                              <dd className="font-medium text-ink">
                                {d.tipoOrador === "local"
                                  ? "Local"
                                  : "Visitante"}
                              </dd>
                            </div>
                            <div>
                              <dt className="font-semibold text-ink-faint">
                                Congregação
                              </dt>
                              <dd className="font-medium text-ink">
                                {d.congregacao}
                              </dd>
                            </div>
                            <div className="col-span-2">
                              <dt className="font-semibold text-ink-faint">
                                Expira em
                              </dt>
                              <dd className="font-medium text-ink">
                                {exibicaoDeRaw(d.dataExpiracao)}
                              </dd>
                            </div>
                          </dl>

                          {/* Status manual */}
                          <div className="mt-3 flex gap-2">
                            {d.status !== "aceito" && (
                              <button
                                type="button"
                                onClick={() => void handleStatus(d, "aceito")}
                                disabled={statusMudando === d.id}
                                className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full bg-emerald-600 text-xs font-bold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
                              >
                                {statusMudando === d.id ? (
                                  <Loader2 size={13} className="animate-spin" />
                                ) : (
                                  <Check size={13} />
                                )}
                                Aceitar
                              </button>
                            )}
                            {d.status !== "recusado" && (
                              <button
                                type="button"
                                onClick={() => void handleStatus(d, "recusado")}
                                disabled={statusMudando === d.id}
                                className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full bg-red-500 text-xs font-bold text-white transition-colors hover:bg-red-600 disabled:opacity-60"
                              >
                                <X size={13} />
                                Recusar
                              </button>
                            )}
                          </div>

                          {/* Editar / excluir */}
                          <div className="mt-2 flex gap-2">
                            <button
                              type="button"
                              onClick={() => iniciarEdicao(d)}
                              className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full border border-brand/30 bg-white text-xs font-bold text-brand transition-colors hover:bg-brand hover:text-white focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35"
                            >
                              <Pencil size={13} />
                              Editar
                            </button>
                            <button
                              type="button"
                              onClick={() => setExcluindo(d)}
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
                                Limpar programações do mês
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

            {/* Estatísticas do histórico */}
            {!carregando && historicos.length > 0 && (
              <div className="mt-2 flex flex-col gap-3">
                <h2 className="px-1 text-sm font-bold text-ink">
                  Estatísticas do histórico
                </h2>

                <div className="rounded-3xl border border-line bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_rgba(16,24,40,0.06)]">
                  <p className="text-xs font-bold uppercase tracking-wide text-ink-faint">
                    Últimas designações por orador
                  </p>
                  {estatisticas.ultimas.length === 0 ? (
                    <p className="mt-2 text-xs text-ink-faint">
                      Sem registros.
                    </p>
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
                    <p className="mt-2 text-xs text-ink-faint">
                      Sem registros.
                    </p>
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
            )}
          </section>
        )}
      </main>

      {/* Dialog de exclusão: manter ou apagar histórico */}
      <BottomSheet
        aberto={excluindo !== null}
        onFechar={() => !excluindoProc && setExcluindo(null)}
        rotulo="Excluir designação"
        role="alertdialog"
        className="max-w-sm justify-center p-6"
      >
        <h2 className="text-lg font-bold text-ink">Excluir designação</h2>
        <p className="mt-2 text-sm text-slate-600">
          {excluindo
            ? `Remover a designação de ${excluindo.oradorNome} em ${excluindo.dataExibicao}? Deseja manter o registro no histórico?`
            : ""}
        </p>
        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={() => void handleExcluir(true)}
            disabled={excluindoProc}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-brand text-sm font-bold text-white transition-colors hover:bg-brand-hover disabled:opacity-60"
          >
            {excluindoProc && <Loader2 size={15} className="animate-spin" />}
            Excluir e manter histórico
          </button>
          <button
            type="button"
            onClick={() => void handleExcluir(false)}
            disabled={excluindoProc}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-danger text-sm font-bold text-white transition-colors hover:bg-red-600 disabled:opacity-60"
          >
            {excluindoProc && <Loader2 size={15} className="animate-spin" />}
            Excluir designação e histórico
          </button>
          <button
            type="button"
            onClick={() => setExcluindo(null)}
            disabled={excluindoProc}
            className="flex h-10 w-full items-center justify-center rounded-full text-sm font-semibold text-ink-soft transition-colors hover:bg-slate-200 disabled:opacity-50"
          >
            Cancelar
          </button>
        </div>
      </BottomSheet>

      {/* Confirmação de limpeza mensal */}
      <ConfirmDialog
        aberto={limpezaMes !== null}
        titulo="Limpar programações do mês"
        mensagem={`Serão excluídas todas as designações de ${limpezaMes ? mesPorExtenso(limpezaMes) : ""} (${limpezaMes ? (designacoesPorMes.get(limpezaMes.slice(5, 7)) ?? []).length : 0} encontradas). O histórico de discursos será preservado.`}
        textoConfirmar="Limpar mês"
        processando={limpandoProc}
        onConfirmar={() => limpezaMes && void handleLimparMes(limpezaMes)}
        onCancelar={() => setLimpezaMes(null)}
      />
    </div>
  );
}
