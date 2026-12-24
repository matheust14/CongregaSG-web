import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  FileText,
  Plus,
  RefreshCw,
  Search,
  SearchX,
} from "lucide-react";
import { useTemas } from "../hooks/useTemas";
import { usePageMeta } from "../hooks/usePageMeta";
import {
  criarTema,
  excluirTema,
  mensagemErroFirestore,
  restaurarTema,
  TemaExistenteError,
} from "../services/temasService";
import { useToast } from "./Toast";
import TemaCard from "./TemaCard";
import TemaDetalheSheet from "./TemaDetalheSheet";
import TemaFormModal from "./TemaFormModal";
import ConfirmDialog from "./ConfirmDialog";
import type { Tema } from "../types/tema";

export default function TemasDiscursosPage() {
  usePageMeta("Temas de discursos");
  const navigate = useNavigate();
  const { toast } = useToast();
  const {
    temas,
    filtrados,
    termoBusca,
    erroLeitura,
    busca,
    setBusca,
    tentarNovamente,
    toggleBloqueio,
  } = useTemas();

  const [aba, setAba] = useState<"cadastrar" | "temas">("cadastrar");
  const [editando, setEditando] = useState<Tema | null>(null);
  const [excluindo, setExcluindo] = useState<Tema | null>(null);
  const [detalhe, setDetalhe] = useState<Tema | null>(null);
  const [acaoPendente, setAcaoPendente] = useState<number | null>(null);
  const [flashNumero, setFlashNumero] = useState<number | null>(null);
  const flashTimer = useRef<number | null>(null);

  // Formulário da aba "Cadastrar temas"
  const [numeroNovo, setNumeroNovo] = useState("");
  const [textoNovo, setTextoNovo] = useState("");
  const [errosNovo, setErrosNovo] = useState<{ numero?: string; tema?: string }>(
    {},
  );
  const [erroGeralNovo, setErroGeralNovo] = useState<string | null>(null);
  const [cadastrando, setCadastrando] = useState(false);

  const proximoNumero = useMemo(() => {
    if (!temas || temas.length === 0) return 1;
    return Math.max(...temas.map((t) => t.numero)) + 1;
  }, [temas]);

  // Pré-preenche o número com o próximo disponível ao abrir a aba
  useEffect(() => {
    if (aba === "cadastrar" && temas !== null) {
      setNumeroNovo(String(proximoNumero));
      setTextoNovo("");
      setErrosNovo({});
      setErroGeralNovo(null);
    }
  }, [aba, temas, proximoNumero]);

  const validarNovo = () => {
    const next: { numero?: string; tema?: string } = {};
    const n = Number(numeroNovo);
    if (!numeroNovo.trim() || !Number.isInteger(n) || n <= 0) {
      next.numero = "Informe um número inteiro positivo.";
    }
    const t = textoNovo.trim();
    if (!t) next.tema = "Informe o tema do discurso.";
    else if (t.length > 200)
      next.tema = "O tema deve ter no máximo 200 caracteres.";
    return next;
  };

  const handleCadastrar = async (e: FormEvent) => {
    e.preventDefault();
    setErroGeralNovo(null);
    const next = validarNovo();
    setErrosNovo(next);
    if (Object.keys(next).length > 0) return;

    setCadastrando(true);
    const n = Number(numeroNovo);
    try {
      await criarTema(n, textoNovo.trim());
      toast("success", "Tema cadastrado com sucesso.");
      setTextoNovo("");
      setNumeroNovo(String(Math.max(proximoNumero, n + 1)));
      setFlashNumero(n);
      if (flashTimer.current) window.clearTimeout(flashTimer.current);
      flashTimer.current = window.setTimeout(() => setFlashNumero(null), 1600);
    } catch (err) {
      if (err instanceof TemaExistenteError) {
        setErrosNovo((prev) => ({ ...prev, numero: err.message }));
      } else {
        setErroGeralNovo(mensagemErroFirestore(err));
      }
    } finally {
      setCadastrando(false);
    }
  };

  const aoVoltar = () => {
    // history.back() com fallback para "/"
    const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0;
    if (idx > 0) navigate(-1);
    else navigate("/");
  };

  const desfazerToggle = async (tema: Tema) => {
    try {
      // alternarBloqueio grava !tema.bloqueado — passar o flag invertido
      // faz o servidor gravar o valor original (reverte a ação).
      await toggleBloqueio({ ...tema, bloqueado: !tema.bloqueado });
      toast("info", "Alteração desfeita.");
    } catch (e) {
      toast("error", mensagemErroFirestore(e));
    }
  };

  const handleToggle = async (tema: Tema) => {
    setAcaoPendente(tema.numero);
    try {
      await toggleBloqueio(tema);
      const bloqueadoAgora = !tema.bloqueado;
      toast(
        bloqueadoAgora ? "warning" : "success",
        bloqueadoAgora ? "Tema bloqueado." : "Tema desbloqueado.",
        {
          icone: bloqueadoAgora ? "lock" : "unlock",
          action: {
            label: "Desfazer",
            onClick: () => void desfazerToggle(tema),
          },
        },
      );
    } catch (e) {
      toast("error", mensagemErroFirestore(e));
    } finally {
      setAcaoPendente(null);
    }
  };

  const handleExcluir = async () => {
    if (!excluindo) return;
    const alvo = excluindo;
    setAcaoPendente(alvo.numero);
    try {
      await excluirTema(alvo.numero);
      setExcluindo(null);
      toast("success", `Tema ${alvo.numero} excluído.`, {
        action: {
          label: "Desfazer",
          onClick: () => void desfazerExclusao(alvo),
        },
      });
    } catch (e) {
      toast("error", mensagemErroFirestore(e));
    } finally {
      setAcaoPendente(null);
    }
  };

  const desfazerExclusao = async (tema: Tema) => {
    try {
      await restaurarTema(tema);
      toast("success", "Tema restaurado com sucesso.");
    } catch (e) {
      toast("error", mensagemErroFirestore(e));
    }
  };

  const handleSalvo = (numero: number) => {
    // Rola até o item e destaca brevemente
    setFlashNumero(numero);
    if (flashTimer.current) window.clearTimeout(flashTimer.current);
    flashTimer.current = window.setTimeout(() => setFlashNumero(null), 1600);
    requestAnimationFrame(() => {
      document
        .querySelector(`[data-numero="${numero}"]`)
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  };

  const buscando = termoBusca.trim().length > 0;
  const termoDestaque = termoBusca.trim();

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
            Temas de discursos
          </h1>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-col gap-4 px-4 pb-[140px] pt-24">
        {/* Abas */}
        <div
          role="tablist"
          aria-label="Seções de Temas de discursos"
          className="flex gap-1 rounded-full border border-line bg-white/70 p-1 shadow-sm backdrop-blur"
        >
          <button
            type="button"
            role="tab"
            aria-selected={aba === "cadastrar"}
            onClick={() => setAba("cadastrar")}
            className={`flex h-10 flex-1 items-center justify-center gap-2 rounded-full text-sm font-semibold transition-[background-color,color,box-shadow] duration-(--dur-fast) ease-(--ease-out) ${
              aba === "cadastrar"
                ? "bg-white text-brand shadow-sm"
                : "text-ink-soft hover:text-ink"
            }`}
          >
            <Plus size={16} strokeWidth={1.75} aria-hidden="true" />
            Cadastrar temas
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={aba === "temas"}
            onClick={() => setAba("temas")}
            className={`flex h-10 flex-1 items-center justify-center gap-2 rounded-full text-sm font-semibold transition-[background-color,color,box-shadow] duration-(--dur-fast) ease-(--ease-out) ${
              aba === "temas"
                ? "bg-white text-brand shadow-sm"
                : "text-ink-soft hover:text-ink"
            }`}
          >
            <FileText size={16} strokeWidth={1.75} aria-hidden="true" />
            Temas
          </button>
        </div>

        {aba === "cadastrar" ? (
          /* Aba: cadastrar novo tema */
          <section
            role="tabpanel"
            aria-label="Cadastrar temas"
            className="animate-fade-up rounded-3xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_rgba(16,24,40,0.06)] sm:p-6"
          >
            <h2 className="text-base font-bold text-ink">Novo tema</h2>
            <p className="mt-1 text-sm text-ink-soft">
              Cadastre um novo tema de discurso.
            </p>

            {erroGeralNovo && (
              <p
                role="alert"
                className="animate-fade-in mt-4 rounded-2xl border border-red-100 bg-red-50/80 px-4 py-3 text-sm font-medium text-red-700"
              >
                {erroGeralNovo}
              </p>
            )}

            <form onSubmit={handleCadastrar} noValidate className="mt-5">
              <div className="mb-4">
                <label
                  htmlFor="tema-numero-novo"
                  className="mb-2 block text-sm font-semibold text-ink"
                >
                  Número
                </label>
                <input
                  id="tema-numero-novo"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  step={1}
                  disabled={cadastrando}
                  value={numeroNovo}
                  onChange={(e) => setNumeroNovo(e.target.value)}
                  aria-invalid={!!errosNovo.numero || undefined}
                  className={`h-12 w-full rounded-[14px] border px-4 text-base text-ink transition-[border-color,background-color,box-shadow] duration-200 ease-(--ease-out) focus:outline-none sm:text-sm ${
                    errosNovo.numero
                      ? "border-red-300 bg-slate-50 focus:border-red-400 focus:ring-4 focus:ring-red-100"
                      : "border-slate-200 bg-slate-50 hover:border-slate-300 focus:border-brand focus:bg-white focus:ring-4 focus:ring-brand/10"
                  } disabled:cursor-not-allowed disabled:opacity-60`}
                />
                {errosNovo.numero && (
                  <p
                    role="alert"
                    aria-live="polite"
                    className="animate-fade-in mt-1.5 text-sm font-medium text-red-600"
                  >
                    {errosNovo.numero}
                  </p>
                )}
              </div>

              <div className="mb-5">
                <label
                  htmlFor="tema-texto-novo"
                  className="mb-2 block text-sm font-semibold text-ink"
                >
                  Tema do discurso
                </label>
                <textarea
                  id="tema-texto-novo"
                  rows={3}
                  maxLength={220}
                  disabled={cadastrando}
                  value={textoNovo}
                  onChange={(e) => setTextoNovo(e.target.value)}
                  placeholder="Ex.: O amor de Deus"
                  aria-invalid={!!errosNovo.tema || undefined}
                  className={`h-auto min-h-[96px] w-full resize-y rounded-[14px] border px-4 py-3 text-base text-ink transition-[border-color,background-color,box-shadow] duration-200 ease-(--ease-out) focus:outline-none sm:text-sm ${
                    errosNovo.tema
                      ? "border-red-300 bg-slate-50 focus:border-red-400 focus:ring-4 focus:ring-red-100"
                      : "border-slate-200 bg-slate-50 hover:border-slate-300 focus:border-brand focus:bg-white focus:ring-4 focus:ring-brand/10"
                  } disabled:cursor-not-allowed disabled:opacity-60`}
                />
                <div className="mt-1 flex items-center justify-between">
                  {errosNovo.tema ? (
                    <p
                      role="alert"
                      aria-live="polite"
                      className="animate-fade-in text-sm font-medium text-red-600"
                    >
                      {errosNovo.tema}
                    </p>
                  ) : (
                    <span />
                  )}
                  <span className="text-xs font-medium text-slate-400">
                    {textoNovo.length}/200
                  </span>
                </div>
              </div>

              <button
                type="submit"
                disabled={cadastrando}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-brand text-[15px] font-bold text-white shadow-sm transition-[background-color,transform,box-shadow] duration-(--dur-fast) ease-(--ease-out) hover:-translate-y-px hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35 focus-visible:ring-offset-2 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Plus size={18} />
                {cadastrando ? "Cadastrando..." : "Cadastrar tema"}
              </button>
            </form>
          </section>
        ) : (
          <>
            {/* Busca */}
            <div className="relative">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Buscar por número ou tema..."
                aria-label="Buscar temas"
                className="h-12 w-full rounded-2xl border border-slate-200 bg-white pl-11 pr-4 text-base text-ink shadow-sm placeholder:text-slate-400 transition-[border-color,box-shadow] duration-200 ease-(--ease-out) focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
              />
            </div>

            {/* Estados e listagem */}
        {erroLeitura ? (
          <div className="flex flex-col items-center rounded-3xl border border-red-100 bg-red-50/60 px-6 py-10 text-center">
            <p className="text-sm font-medium text-red-700">{erroLeitura}</p>
            <button
              type="button"
              onClick={tentarNovamente}
              className="mt-4 inline-flex h-10 items-center gap-2 rounded-full border border-red-200 bg-white px-4 text-sm font-semibold text-red-700 transition-[background-color,border-color,color] duration-(--dur-fast) ease-(--ease-out) hover:bg-danger hover:text-white focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-danger/35 active:scale-[0.97]"
            >
              <RefreshCw size={15} />
              Tentar novamente
            </button>
          </div>
        ) : temas === null ? (
          <ul className="flex flex-col gap-2.5" aria-label="Carregando temas">
            {Array.from({ length: 6 }).map((_, i) => (
              <li
                key={i}
                className="shimmer h-[74px] rounded-2xl border border-slate-200 bg-white shadow-sm"
              />
            ))}
          </ul>
        ) : filtrados.length === 0 ? (
          <div className="flex flex-col items-center rounded-3xl border border-slate-200 bg-white px-6 py-12 text-center shadow-sm">
            {buscando ? (
              <>
                <SearchX size={36} className="mb-3 text-slate-300" />
                <h2 className="text-base font-bold text-ink">
                  Nenhum tema encontrado
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Tente outro termo de busca.
                </p>
                <button
                  type="button"
                  onClick={() => setBusca("")}
                  className="mt-4 rounded-full border border-slate-200 px-5 py-2.5 text-sm font-semibold text-ink-soft transition-colors hover:bg-slate-200 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35"
                >
                  Limpar busca
                </button>
              </>
            ) : (
              <>
                <FileText size={36} className="mb-3 text-slate-300" />
                <h2 className="text-base font-bold text-ink">
                  Nenhum tema cadastrado
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Comece cadastrando o primeiro tema de discurso.
                </p>
                <button
                  type="button"
                  onClick={() => setAba("cadastrar")}
                  className="mt-4 inline-flex h-11 items-center gap-2 rounded-full bg-brand px-5 text-sm font-bold text-white transition-colors hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35"
                >
                  <Plus size={16} />
                  Cadastrar tema
                </button>
              </>
            )}
          </div>
        ) : (
          <>
            <p className="px-1 text-xs font-medium text-slate-500" aria-live="polite">
              {buscando
                ? `${filtrados.length} de ${temas.length} ${temas.length === 1 ? "tema" : "temas"}`
                : `${temas.length} ${temas.length === 1 ? "tema" : "temas"}`}
            </p>
            <ul className="flex flex-col gap-2.5">
              {filtrados.map((tema, idx) => (
                <TemaCard
                  key={tema.numero}
                  tema={tema}
                  atrasoMs={Math.min(idx, 10) * 50}
                  desabilitado={acaoPendente === tema.numero}
                  destaque={termoDestaque}
                  flash={flashNumero === tema.numero}
                  onEditar={() => setEditando(tema)}
                  onExcluir={() => setExcluindo(tema)}
                  onToggleBloqueio={() => void handleToggle(tema)}
                  onAbrir={() => setDetalhe(tema)}
                />
              ))}
            </ul>
          </>
        )}
          </>
        )}
      </main>

      <TemaDetalheSheet
        aberto={detalhe !== null}
        tema={detalhe}
        onFechar={() => setDetalhe(null)}
      />

      <TemaFormModal
        aberto={editando !== null}
        modo="editar"
        tema={editando}
        proximoNumero={proximoNumero}
        onFechar={() => setEditando(null)}
        onSalvo={handleSalvo}
      />

      <ConfirmDialog
        aberto={excluindo !== null}
        titulo={`Excluir tema ${excluindo?.numero ?? ""}?`}
        mensagem={`O tema "${excluindo?.tema ?? ""}" será removido permanentemente.`}
        textoConfirmar="Excluir"
        processando={acaoPendente !== null}
        onConfirmar={() => void handleExcluir()}
        onCancelar={() => setExcluindo(null)}
      />
    </div>
  );
}
