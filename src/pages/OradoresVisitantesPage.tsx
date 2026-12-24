import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Building2,
  ChevronDown,
  FileText,
  Loader2,
  Pencil,
  Phone,
  Plus,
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
import OradorVisitanteIcon from "../components/OradorVisitanteIcon";
import ModalTemas from "../components/oradores/ModalTemas";
import {
  atualizarVisitante,
  criarVisitante,
  excluirVisitante,
  listarVisitantes,
} from "../services/oradoresVisitantesService";
import { assinarTemas, mensagemErroFirestore } from "../services/temasService";
import { normalizarTexto } from "../utils/normalizarTexto";
import type { OradorVisitante } from "../types/oradorVisitante";
import type { Tema } from "../types/tema";

export default function OradoresVisitantesPage() {
  usePageMeta("Oradores Visitantes");
  const navigate = useNavigate();
  const { toast } = useToast();

  const [aba, setAba] = useState<"cadastro" | "lista">("cadastro");
  const [carregando, setCarregando] = useState(true);
  const [erroCarga, setErroCarga] = useState<string | null>(null);

  const [visitantes, setVisitantes] = useState<OradorVisitante[]>([]);
  const [temas, setTemas] = useState<Tema[]>([]);

  // Formulário
  const [nome, setNome] = useState("");
  const [congregacao, setCongregacao] = useState("");
  const [telefone, setTelefone] = useState("");
  const [temasSel, setTemasSel] = useState<Tema[]>([]);
  const [editando, setEditando] = useState<OradorVisitante | null>(null);
  const [salvando, setSalvando] = useState(false);

  // Modais e exclusão
  const [modalTemas, setModalTemas] = useState(false);
  const [excluindo, setExcluindo] = useState<OradorVisitante | null>(null);
  const [excluindoProcessando, setExcluindoProcessando] = useState(false);

  // Lista expansível e busca
  const [expandido, setExpandido] = useState<string | null>(null);
  const [busca, setBusca] = useState("");

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErroCarga(null);
    try {
      const vs = await listarVisitantes();
      setVisitantes(vs);
    } catch (e) {
      console.error("Erro ao carregar Oradores Visitantes:", e);
      setErroCarga(mensagemErroFirestore(e));
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  // Temas em tempo real (leitura; bloqueados ficam fora da seleção,
  // mas são preservados na edição se já estiverem vinculados)
  useEffect(() => {
    const unsub = assinarTemas(
      (dados) => setTemas(dados),
      (e) => {
        console.error("Erro ao ler temas_discursos:", e);
        toast("error", mensagemErroFirestore(e));
      },
    );
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Ao entrar em edição, resolve os temas vinculados (quando a lista chegar).
  // Inclui temas bloqueados para que eles apareçam como selecionados.
  useEffect(() => {
    if (!editando || temas.length === 0) return;
    setTemasSel(
      editando.temasIds
        .map((id) => temas.find((t) => String(t.numero) === id))
        .filter((t): t is Tema => t !== undefined),
    );
  }, [editando, temas]);

  const limparFormulario = () => {
    setNome("");
    setCongregacao("");
    setTelefone("");
    setTemasSel([]);
    setEditando(null);
  };

  const iniciarEdicao = (v: OradorVisitante) => {
    setEditando(v);
    setNome(v.nome);
    setCongregacao(v.congregacao);
    setTelefone(v.telefone);
    setAba("cadastro");
    setExpandido(null);
  };

  const cancelarEdicao = () => {
    limparFormulario();
    setAba("lista");
  };

  // Botão voltar: modal > edição > aba Lista > página anterior
  const aoVoltar = () => {
    if (modalTemas) {
      setModalTemas(false);
      return;
    }
    if (editando) {
      cancelarEdicao();
      return;
    }
    if (aba === "lista") {
      setAba("cadastro");
      return;
    }
    navigate("/arranjo-oradores/oradores");
  };

  const handleSalvar = async () => {
    const nomeLimpo = nome.trim();
    const congregacaoLimpa = congregacao.trim();
    const telefoneLimpo = telefone.trim();

    if (!nomeLimpo || !congregacaoLimpa) {
      toast("info", "Informe o nome e a congregação para continuar.");
      return;
    }

    // Preserva temasIds bloqueados já vinculados na edição
    const bloqueadosVinculados = editando
      ? editando.temasIds.filter((id) => {
          const t = temas.find((x) => String(x.numero) === id);
          return t?.bloqueado === true;
        })
      : [];
    const temasIds = [
      ...new Set([...temasSel.map((t) => String(t.numero)), ...bloqueadosVinculados]),
    ];

    const dados = {
      nome: nomeLimpo,
      congregacao: congregacaoLimpa,
      telefone: telefoneLimpo,
      temasIds,
    };

    setSalvando(true);
    try {
      if (editando) {
        await atualizarVisitante(editando.id, dados);
        setVisitantes((prev) =>
          prev.map((v) =>
            v.id === editando.id ? { ...v, ...dados } : v,
          ),
        );
        toast("success", "Orador visitante atualizado com sucesso.");
      } else {
        await criarVisitante(dados);
        await carregar();
        toast("success", "Orador visitante cadastrado com sucesso.");
      }
      limparFormulario();
      setAba("lista");
    } catch (e) {
      toast("error", mensagemErroFirestore(e));
    } finally {
      setSalvando(false);
    }
  };

  const handleExcluir = async () => {
    if (!excluindo) return;
    setExcluindoProcessando(true);
    try {
      await excluirVisitante(excluindo.id);
      setVisitantes((prev) => prev.filter((v) => v.id !== excluindo.id));
      toast("success", `${excluindo.nome} removido.`);
      setExcluindo(null);
    } catch (e) {
      toast("error", mensagemErroFirestore(e));
    } finally {
      setExcluindoProcessando(false);
    }
  };

  const temasDoVisitante = useCallback(
    (v: OradorVisitante): Tema[] =>
      v.temasIds
        .map((id) => temas.find((t) => String(t.numero) === id))
        .filter((t): t is Tema => t !== undefined),
    [temas],
  );

  const temasDisponiveis = useMemo(
    () => temas.filter((t) => !t.bloqueado),
    [temas],
  );

  const visitantesFiltrados = useMemo(() => {
    const termo = normalizarTexto(busca.trim());
    if (!termo) return visitantes;
    return visitantes.filter(
      (v) =>
        normalizarTexto(v.nome).includes(termo) ||
        normalizarTexto(v.congregacao).includes(termo),
    );
  }, [visitantes, busca]);

  const podeSalvar = nome.trim().length > 0 && congregacao.trim().length > 0;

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
            Oradores Visitantes
          </h1>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-col gap-4 px-4 pb-[140px] pt-24">
        {/* Abas */}
        <div
          role="tablist"
          aria-label="Seções de Oradores Visitantes"
          className="flex gap-1 rounded-full border border-line bg-white/70 p-1 shadow-sm backdrop-blur"
        >
          {(
            [
              { id: "cadastro", label: "Cadastro", Icon: UserRound },
              { id: "lista", label: "Lista", Icon: Users },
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
              onClick={() => void carregar()}
              className="mt-4 inline-flex h-10 items-center gap-2 rounded-full border border-red-200 bg-white px-4 text-sm font-semibold text-red-700 transition-colors hover:bg-danger hover:text-white focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-danger/35"
            >
              <RefreshCw size={15} />
              Tentar novamente
            </button>
          </div>
        )}

        {aba === "cadastro" ? (
          /* ================= ABA CADASTRO ================= */
          <section
            role="tabpanel"
            aria-label="Cadastro de orador visitante"
            className="animate-fade-up flex flex-col gap-4"
          >
            {/* Nome */}
            <div className="rounded-3xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_rgba(16,24,40,0.06)]">
              <label
                htmlFor="visitante-nome"
                className="text-sm font-semibold text-ink"
              >
                Nome <span className="text-danger">*</span>
              </label>
              <input
                id="visitante-nome"
                type="text"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Nome do orador visitante"
                autoComplete="off"
                className="mt-2 h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-[15px] text-ink placeholder:text-slate-400 transition-[border-color,background-color,box-shadow] duration-200 focus:border-brand focus:bg-white focus:outline-none focus:ring-4 focus:ring-brand/10"
              />
            </div>

            {/* Congregação */}
            <div className="rounded-3xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_rgba(16,24,40,0.06)]">
              <label
                htmlFor="visitante-congregacao"
                className="text-sm font-semibold text-ink"
              >
                Congregação <span className="text-danger">*</span>
              </label>
              <div className="relative mt-2">
                <Building2 className="pointer-events-none absolute left-4 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-slate-400" />
                <input
                  id="visitante-congregacao"
                  type="text"
                  value={congregacao}
                  onChange={(e) => setCongregacao(e.target.value)}
                  placeholder="Congregação de origem"
                  autoComplete="off"
                  className="h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 pl-11 pr-4 text-[15px] text-ink placeholder:text-slate-400 transition-[border-color,background-color,box-shadow] duration-200 focus:border-brand focus:bg-white focus:outline-none focus:ring-4 focus:ring-brand/10"
                />
              </div>
            </div>

            {/* Telefone (opcional) */}
            <div className="rounded-3xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_rgba(16,24,40,0.06)]">
              <label
                htmlFor="visitante-telefone"
                className="text-sm font-semibold text-ink"
              >
                Telefone{" "}
                <span className="text-xs font-medium text-ink-faint">
                  (opcional)
                </span>
              </label>
              <div className="relative mt-2">
                <Phone className="pointer-events-none absolute left-4 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-slate-400" />
                <input
                  id="visitante-telefone"
                  type="tel"
                  value={telefone}
                  onChange={(e) => setTelefone(e.target.value)}
                  placeholder="(61) 99999-9999"
                  autoComplete="off"
                  className="h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 pl-11 pr-4 text-[15px] text-ink placeholder:text-slate-400 transition-[border-color,background-color,box-shadow] duration-200 focus:border-brand focus:bg-white focus:outline-none focus:ring-4 focus:ring-brand/10"
                />
              </div>
            </div>

            {/* Temas */}
            <div className="rounded-3xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_rgba(16,24,40,0.06)]">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-semibold text-ink">
                  Temas de discursos
                </p>
                <span className="text-xs font-semibold text-ink-faint">
                  {temasSel.length}{" "}
                  {temasSel.length === 1 ? "selecionado" : "selecionados"}
                </span>
              </div>

              {temasSel.length > 0 ? (
                <ul className="mt-3 flex flex-col gap-2">
                  {temasSel.map((t) => (
                    <li
                      key={t.numero}
                      className="flex items-center gap-3 rounded-2xl border border-line bg-page px-4 py-2.5"
                    >
                      <span className="w-9 shrink-0 text-sm font-bold text-brand">
                        {t.numero}.
                      </span>
                      <span className="min-w-0 flex-1 text-sm font-medium text-ink-body">
                        {t.tema}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setTemasSel((prev) =>
                            prev.filter((x) => x.numero !== t.numero),
                          )
                        }
                        aria-label={`Remover tema ${t.numero}`}
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-ink-faint transition-colors hover:bg-slate-200 hover:text-danger focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35"
                      >
                        <X size={14} />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 rounded-2xl border border-dashed border-line px-4 py-3 text-center text-xs font-medium text-ink-faint">
                  Nenhum tema selecionado.
                </p>
              )}

              <button
                type="button"
                onClick={() => setModalTemas(true)}
                className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-2xl border border-brand/30 bg-white text-sm font-bold text-brand transition-[background-color,border-color,color] duration-(--dur-fast) hover:bg-brand hover:text-white focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35"
              >
                <FileText size={16} />
                {temasSel.length > 0 ? "Editar temas" : "Selecionar temas"}
              </button>
            </div>

            {/* Ações */}
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => void handleSalvar()}
                disabled={salvando || !podeSalvar}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-brand text-[15px] font-bold text-white shadow-sm transition-[background-color,transform] duration-(--dur-fast) ease-(--ease-out) hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35 focus-visible:ring-offset-2 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {salvando && <Loader2 size={17} className="animate-spin" />}
                {salvando
                  ? "Salvando..."
                  : editando
                    ? "Salvar alterações"
                    : "Cadastrar visitante"}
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
          /* ================= ABA LISTA ================= */
          <section
            role="tabpanel"
            aria-label="Lista de oradores visitantes"
            className="animate-fade-up flex flex-col gap-3"
          >
            {/* Busca */}
            <div className="relative">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Buscar por nome ou congregação..."
                aria-label="Buscar visitante"
                className="h-[52px] w-full rounded-2xl border border-slate-200 bg-white pl-11 pr-11 text-sm text-ink placeholder:text-slate-400 shadow-sm transition-[border-color,box-shadow] duration-200 focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
              />
              {busca && (
                <button
                  type="button"
                  onClick={() => setBusca("")}
                  aria-label="Limpar busca"
                  className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-200 hover:text-slate-600 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35"
                >
                  <X size={16} />
                </button>
              )}
            </div>

            <p className="px-1 text-xs font-medium text-ink-soft" aria-live="polite">
              {carregando
                ? "Carregando..."
                : busca.trim()
                  ? `${visitantesFiltrados.length} de ${visitantes.length} visitantes`
                  : `${visitantes.length} ${visitantes.length === 1 ? "visitante" : "visitantes"}`}
            </p>

            {carregando ? (
              <ul className="flex flex-col gap-2.5" aria-label="Carregando visitantes">
                {Array.from({ length: 4 }).map((_, i) => (
                  <li
                    key={i}
                    className="shimmer h-[68px] rounded-2xl border border-slate-200 bg-white shadow-sm"
                  />
                ))}
              </ul>
            ) : visitantes.length === 0 ? (
              <div className="flex flex-col items-center rounded-3xl border border-slate-200 bg-white px-6 py-12 text-center shadow-sm">
                <Users size={36} className="mb-3 text-slate-300" />
                <h2 className="text-base font-bold text-ink">
                  Nenhum orador visitante cadastrado
                </h2>
                <p className="mt-1 text-sm text-ink-soft">
                  Cadastre o primeiro visitante na aba Cadastro.
                </p>
                <button
                  type="button"
                  onClick={() => setAba("cadastro")}
                  className="mt-4 inline-flex h-11 items-center gap-2 rounded-full bg-brand px-5 text-sm font-bold text-white transition-colors hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35"
                >
                  <Plus size={16} />
                  Ir para Cadastro
                </button>
              </div>
            ) : visitantesFiltrados.length === 0 ? (
              <div className="flex flex-col items-center rounded-3xl border border-slate-200 bg-white px-6 py-12 text-center shadow-sm">
                <Search size={36} className="mb-3 text-slate-300" />
                <h2 className="text-base font-bold text-ink">
                  Nenhum visitante encontrado
                </h2>
                <p className="mt-1 text-sm text-ink-soft">
                  Tente outro termo de busca.
                </p>
                <button
                  type="button"
                  onClick={() => setBusca("")}
                  className="mt-4 inline-flex h-11 items-center gap-2 rounded-full border border-line bg-white px-5 text-sm font-bold text-brand transition-[background-color,color] hover:bg-brand hover:text-white focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35"
                >
                  Limpar busca
                </button>
              </div>
            ) : (
              <ul className="flex flex-col gap-2.5">
                {visitantesFiltrados.map((v, idx) => {
                  const abertoCard = expandido === v.id;
                  const temasDo = temasDoVisitante(v);
                  return (
                    <li
                      key={v.id}
                      className="animate-fade-up overflow-hidden rounded-2xl border border-line bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_rgba(16,24,40,0.06)]"
                      style={{ animationDelay: `${Math.min(idx, 10) * 40}ms` }}
                    >
                      <button
                        type="button"
                        onClick={() => setExpandido(abertoCard ? null : v.id)}
                        aria-expanded={abertoCard}
                        className="flex min-h-12 w-full items-center gap-3 p-2 pl-3 text-left transition-colors duration-(--dur-fast) hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35"
                      >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-tint text-brand">
                          <OradorVisitanteIcon size={20} strokeWidth={2} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[15px] font-bold text-ink">
                            {v.nome}
                          </span>
                          <span className="block truncate text-xs text-ink-faint">
                            {v.congregacao}
                          </span>
                        </span>
                        <ChevronDown
                          size={18}
                          className={`shrink-0 text-ink-faint transition-transform duration-(--dur-base) ease-(--ease-in-out) ${
                            abertoCard ? "rotate-180" : ""
                          }`}
                        />
                      </button>

                      {abertoCard && (
                        <div className="border-t border-line px-4 py-3">
                          {v.telefone && (
                            <p className="mb-2 flex items-center gap-2 text-sm text-ink-body">
                              <Phone size={14} className="shrink-0 text-ink-faint" />
                              {v.telefone}
                            </p>
                          )}
                          {temasDo.length === 0 ? (
                            <p className="py-1 text-sm text-ink-faint">
                              Nenhum tema vinculado.
                            </p>
                          ) : (
                            <ul className="flex flex-col gap-1.5">
                              {temasDo.map((t) => (
                                <li
                                  key={t.numero}
                                  className="flex items-baseline gap-2 text-sm"
                                >
                                  <span className="shrink-0 font-bold text-brand">
                                    {t.numero}.
                                  </span>
                                  <span className="text-ink-body">{t.tema}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                          <div className="mt-3 flex gap-2">
                            <button
                              type="button"
                              onClick={() => iniciarEdicao(v)}
                              className="flex h-10 flex-1 items-center justify-center gap-2 rounded-xl border border-brand/30 bg-white text-sm font-bold text-brand transition-[background-color,color] hover:bg-brand hover:text-white focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35"
                            >
                              <Pencil size={15} />
                              Editar
                            </button>
                            <button
                              type="button"
                              onClick={() => setExcluindo(v)}
                              className="flex h-10 flex-1 items-center justify-center gap-2 rounded-xl border border-danger/30 bg-white text-sm font-bold text-danger transition-[background-color,color] hover:bg-danger hover:text-white focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-danger/35"
                            >
                              <Trash2 size={15} />
                              Excluir
                            </button>
                          </div>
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

      {/* Modal de temas */}
      <ModalTemas
        aberto={modalTemas}
        temas={temasDisponiveis}
        selecionados={temasSel}
        onConfirmar={setTemasSel}
        onFechar={() => setModalTemas(false)}
      />

      <ConfirmDialog
        aberto={excluindo !== null}
        titulo={`Excluir ${excluindo?.nome ?? "visitante"}?`}
        mensagem="O cadastro do orador visitante será removido permanentemente."
        textoConfirmar="Excluir"
        processando={excluindoProcessando}
        onConfirmar={() => void handleExcluir()}
        onCancelar={() => setExcluindo(null)}
      />
    </div>
  );
}
