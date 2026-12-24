import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ChevronDown,
  FileText,
  Loader2,
  Pencil,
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
import ModalPublicadores from "../components/oradores/ModalPublicadores";
import ModalTemas from "../components/oradores/ModalTemas";
import {
  atualizarTemasOrador,
  buscarOradorPorPublicadorId,
  criarOrador,
  excluirOrador,
  listarOradores,
  publicadorJaCadastrado,
} from "../services/oradoresLocaisService";
import { listarPublicadoresElegiveis } from "../services/publicadoresService";
import { assinarTemas, mensagemErroFirestore } from "../services/temasService";
import { normalizarTexto } from "../utils/normalizarTexto";
import type { OradorLocal } from "../types/oradorLocal";
import type { Publicador } from "../types/publicador";
import type { Tema } from "../types/tema";

export default function OradoresLocaisPage() {
  usePageMeta("Oradores Locais");
  const navigate = useNavigate();
  const { toast } = useToast();

  const [aba, setAba] = useState<"cadastro" | "lista">("cadastro");
  const [carregando, setCarregando] = useState(true);
  const [erroCarga, setErroCarga] = useState<string | null>(null);

  const [oradores, setOradores] = useState<OradorLocal[]>([]);
  const [temas, setTemas] = useState<Tema[]>([]);
  const [publicadores, setPublicadores] = useState<Publicador[]>([]);

  // Formulário
  const [irmaoSel, setIrmaoSel] = useState<Publicador | null>(null);
  const [temasSel, setTemasSel] = useState<Tema[]>([]);
  const [editando, setEditando] = useState<OradorLocal | null>(null);
  const [salvando, setSalvando] = useState(false);

  // Modais e exclusão
  const [modalPub, setModalPub] = useState(false);
  const [modalTemas, setModalTemas] = useState(false);
  const [excluindo, setExcluindo] = useState<OradorLocal | null>(null);
  const [excluindoProcessando, setExcluindoProcessando] = useState(false);

  // Lista expansível
  const [expandido, setExpandido] = useState<string | null>(null);
  const [busca, setBusca] = useState("");

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErroCarga(null);
    try {
      const [ors, pubs] = await Promise.all([
        listarOradores(),
        listarPublicadoresElegiveis(),
      ]);
      setOradores(ors);
      setPublicadores(pubs);
    } catch (e) {
      console.error("Erro ao carregar Oradores Locais:", e);
      setErroCarga(mensagemErroFirestore(e));
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  // Temas em tempo real (somente leitura nesta tela)
  useEffect(() => {
    const unsub = assinarTemas(
      (dados) => setTemas(dados.filter((t) => !t.bloqueado)),
      (e) => {
        console.error("Erro ao ler temas_discursos:", e);
        toast("error", mensagemErroFirestore(e));
      },
    );
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Ao entrar em edição, resolve os temas vinculados (quando a lista chegar)
  useEffect(() => {
    if (!editando || temas.length === 0) return;
    setTemasSel(
      editando.temasIds
        .map((id) => temas.find((t) => String(t.numero) === id))
        .filter((t): t is Tema => t !== undefined),
    );
  }, [editando, temas]);

  const limparFormulario = () => {
    setIrmaoSel(null);
    setTemasSel([]);
    setEditando(null);
  };

  const iniciarEdicao = (orador: OradorLocal) => {
    setEditando(orador);
    // O irmão vinculado não pode mudar; se não estiver mais elegível,
    // exibimos o nome gravado no cadastro.
    setIrmaoSel(
      publicadores.find((p) => p.id === orador.publicadorId) ?? {
        id: orador.publicadorId,
        nome: orador.nome,
      },
    );
    setAba("cadastro");
    setExpandido(null);
  };

  const cancelarEdicao = () => {
    limparFormulario();
    setAba("lista");
  };

  // Ao escolher um irmão, verifica se já é orador local:
  // se for, entra direto em modo de edição com os temas vinculados.
  const aoSelecionarIrmao = async (p: Publicador) => {
    setModalPub(false);
    try {
      const existente = await buscarOradorPorPublicadorId(p.id);
      if (existente) {
        iniciarEdicao(existente);
        toast("info", "Este irmão já está cadastrado. Editando os temas.");
        return;
      }
    } catch (e) {
      console.error("Erro ao verificar orador existente:", e);
    }
    setIrmaoSel(p);
  };

  // Botão voltar: modais > edição > aba Lista > Início
  const aoVoltar = () => {
    if (modalTemas) {
      setModalTemas(false);
      return;
    }
    if (modalPub) {
      setModalPub(false);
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
    navigate("/");
  };

  const handleSalvar = async () => {
    if (!irmaoSel) {
      toast("info", "Selecione um irmão para continuar.");
      return;
    }
    if (!editando && (await publicadorJaCadastrado(irmaoSel.id))) {
      toast("info", "Este irmão já está cadastrado como orador local.");
      return;
    }

    setSalvando(true);
    try {
      const temasIds = temasSel.map((t) => String(t.numero));
      if (editando) {
        await atualizarTemasOrador(editando.id, temasIds);
        setOradores((prev) =>
          prev.map((o) =>
            o.id === editando.id ? { ...o, temasIds } : o,
          ),
        );
        toast("success", "Orador atualizado com sucesso.");
      } else {
        await criarOrador({
          publicadorId: irmaoSel.id,
          nome: irmaoSel.nome,
          temasIds,
        });
        await carregar();
        toast("success", "Orador cadastrado com sucesso.");
      }
      limparFormulario();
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
      await excluirOrador(excluindo.id);
      setOradores((prev) => prev.filter((o) => o.id !== excluindo.id));
      toast("success", `${excluindo.nome} removido.`);
      setExcluindo(null);
    } catch (e) {
      toast("error", mensagemErroFirestore(e));
    } finally {
      setExcluindoProcessando(false);
    }
  };

  const temasDoOrador = useCallback(
    (orador: OradorLocal): Tema[] =>
      orador.temasIds
        .map((id) => temas.find((t) => String(t.numero) === id))
        .filter((t): t is Tema => t !== undefined),
    [temas],
  );

  const temasDisponiveis = useMemo(() => temas, [temas]);

  // Busca: nome do orador, número exato do tema (se só dígitos)
  // ou título do tema. Retorna também os temas que casaram com a busca
  // para destacá-los no card.
  const oradoresFiltrados = useMemo(() => {
    const termo = busca.trim();
    const termoNorm = normalizarTexto(termo);
    if (!termoNorm) return oradores.map((o) => ({ orador: o, destaque: [] as Tema[] }));

    const somenteDigitos = /^\d+$/.test(termo);
    const numeroBuscado = somenteDigitos ? Number(termo) : null;

    return oradores
      .map((o) => {
        const porNome = normalizarTexto(o.nome).includes(termoNorm);
        const destaque = temasDoOrador(o).filter((t) =>
          numeroBuscado !== null
            ? t.numero === numeroBuscado
            : normalizarTexto(t.tema).includes(termoNorm),
        );
        return { orador: o, destaque, porNome };
      })
      .filter((x) => x.porNome || x.destaque.length > 0)
      .map(({ orador, destaque }) => ({ orador, destaque }));
  }, [oradores, busca, temasDoOrador]);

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
            Oradores Locais
          </h1>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-col gap-4 px-4 pb-[140px] pt-24">
        {/* Abas */}
        <div
          role="tablist"
          aria-label="Seções de Oradores Locais"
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
            aria-label="Cadastro de orador local"
            className="animate-fade-up flex flex-col gap-4"
          >
            {/* Irmão */}
            <div className="rounded-3xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_rgba(16,24,40,0.06)]">
              <p className="text-sm font-semibold text-ink">Irmão</p>
              {irmaoSel ? (
                <div className="mt-3 flex items-center gap-3 rounded-2xl border border-brand/25 bg-brand-tint px-4 py-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-brand">
                    <UserRound size={17} strokeWidth={1.75} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-bold text-ink">
                      {irmaoSel.nome}
                    </p>
                    {editando && (
                      <p className="text-xs font-medium text-brand">
                        Vínculo não pode ser alterado
                      </p>
                    )}
                  </div>
                  {!editando && (
                    <button
                      type="button"
                      onClick={() => setIrmaoSel(null)}
                      aria-label="Remover irmão selecionado"
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-ink-faint transition-colors hover:bg-slate-200 hover:text-ink focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35"
                    >
                      <X size={16} />
                    </button>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setModalPub(true)}
                  className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-brand/40 bg-brand-tint/50 text-sm font-bold text-brand transition-[background-color,border-color,color,transform] duration-(--dur-fast) hover:border-brand hover:bg-brand hover:text-white focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35 active:scale-[0.98]"
                >
                  <Plus size={17} />
                  Selecionar irmão
                </button>
              )}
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
                disabled={salvando || carregando}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-brand text-[15px] font-bold text-white shadow-sm transition-[background-color,transform] duration-(--dur-fast) ease-(--ease-out) hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35 focus-visible:ring-offset-2 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {salvando && <Loader2 size={17} className="animate-spin" />}
                {salvando
                  ? "Salvando..."
                  : editando
                    ? "Salvar alterações"
                    : "Cadastrar orador"}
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
            aria-label="Lista de oradores locais"
            className="animate-fade-up flex flex-col gap-3"
          >
            {/* Busca */}
            <div className="relative">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Buscar por nome, número ou tema"
                aria-label="Buscar orador"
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
                  ? `${oradoresFiltrados.length} de ${oradores.length} oradores`
                  : `${oradores.length} ${oradores.length === 1 ? "orador" : "oradores"}`}
            </p>

            {carregando ? (
              <ul className="flex flex-col gap-2.5" aria-label="Carregando oradores">
                {Array.from({ length: 4 }).map((_, i) => (
                  <li
                    key={i}
                    className="shimmer h-[68px] rounded-2xl border border-slate-200 bg-white shadow-sm"
                  />
                ))}
              </ul>
            ) : oradores.length === 0 ? (
              <div className="flex flex-col items-center rounded-3xl border border-slate-200 bg-white px-6 py-12 text-center shadow-sm">
                <Users size={36} className="mb-3 text-slate-300" />
                <h2 className="text-base font-bold text-ink">
                  Nenhum orador cadastrado
                </h2>
                <p className="mt-1 text-sm text-ink-soft">
                  Cadastre o primeiro orador local na aba Cadastro.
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
            ) : oradoresFiltrados.length === 0 ? (
              <div className="flex flex-col items-center rounded-3xl border border-slate-200 bg-white px-6 py-12 text-center shadow-sm">
                <Search size={36} className="mb-3 text-slate-300" />
                <h2 className="text-base font-bold text-ink">
                  Nenhum orador encontrado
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
                {oradoresFiltrados.map(({ orador: o, destaque }, idx) => {
                  const abertoCard = expandido === o.id;
                  const temasDo = temasDoOrador(o);
                  const destaqueNumeros = new Set(destaque.map((t) => t.numero));
                  return (
                    <li
                      key={o.id}
                      className="animate-fade-up overflow-hidden rounded-2xl border border-line bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_rgba(16,24,40,0.06)]"
                      style={{ animationDelay: `${Math.min(idx, 10) * 40}ms` }}
                    >
                      <div className="flex items-center gap-2 p-2">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandido(abertoCard ? null : o.id)
                          }
                          aria-expanded={abertoCard}
                          className="flex min-h-12 min-w-0 flex-1 items-center gap-3 rounded-xl px-2 text-left transition-colors duration-(--dur-fast) hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35"
                        >
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-tint text-brand">
                            <UserRound size={18} strokeWidth={1.75} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[15px] font-bold text-ink">
                              {o.nome}
                            </span>
                            {!abertoCard && (
                              <span className="block truncate text-xs text-ink-faint">
                                {destaque.length > 0
                                  ? `Tema ${destaque[0].numero}${destaque.length > 1 ? ` +${destaque.length - 1}` : ""} encontrado${destaque.length > 1 ? "s" : ""}`
                                  : "Toque para exibir os discursos"}
                              </span>
                            )}
                          </span>
                          <ChevronDown
                            size={18}
                            className={`shrink-0 text-ink-faint transition-transform duration-(--dur-base) ease-(--ease-in-out) ${
                              abertoCard ? "rotate-180" : ""
                            }`}
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() => iniciarEdicao(o)}
                          aria-label={`Editar ${o.nome}`}
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-ink-soft transition-colors hover:bg-brand hover:text-white focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35"
                        >
                          <Pencil size={17} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setExcluindo(o)}
                          aria-label={`Excluir ${o.nome}`}
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-ink-soft transition-colors hover:bg-danger hover:text-white focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-danger/35"
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>

                      {abertoCard && (
                        <div className="border-t border-line px-4 py-3">
                          {temasDo.length === 0 ? (
                            <p className="py-1 text-sm text-ink-faint">
                              Nenhum tema vinculado.
                            </p>
                          ) : (
                            <ul className="flex flex-col gap-1.5">
                              {temasDo.map((t) => (
                                <li
                                  key={t.numero}
                                  className={`flex items-baseline gap-2 rounded-lg px-2 py-1 text-sm ${
                                    destaqueNumeros.has(t.numero)
                                      ? "-mx-2 bg-brand-tint font-semibold text-brand"
                                      : ""
                                  }`}
                                >
                                  <span className="shrink-0 font-bold text-brand">
                                    {t.numero}.
                                  </span>
                                  <span
                                    className={
                                      destaqueNumeros.has(t.numero)
                                        ? "text-brand"
                                        : "text-ink-body"
                                    }
                                  >
                                    {t.tema}
                                  </span>
                                </li>
                              ))}
                            </ul>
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

      {/* Modais */}
      <ModalPublicadores
        aberto={modalPub}
        publicadores={publicadores}
        onSelecionar={(p) => void aoSelecionarIrmao(p)}
        onFechar={() => setModalPub(false)}
      />
      <ModalTemas
        aberto={modalTemas}
        temas={temasDisponiveis}
        selecionados={temasSel}
        onConfirmar={setTemasSel}
        onFechar={() => setModalTemas(false)}
      />

      <ConfirmDialog
        aberto={excluindo !== null}
        titulo={`Excluir ${excluindo?.nome ?? "orador"}?`}
        mensagem="O cadastro do orador local será removido permanentemente."
        textoConfirmar="Excluir"
        processando={excluindoProcessando}
        onConfirmar={() => void handleExcluir()}
        onCancelar={() => setExcluindo(null)}
      />
    </div>
  );
}
