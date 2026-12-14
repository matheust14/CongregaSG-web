import { useMemo, useRef, useState } from "react";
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
  excluirTema,
  mensagemErroFirestore,
  restaurarTema,
} from "../services/temasService";
import { useToast } from "./Toast";
import TemaCard from "./TemaCard";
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

  const [aba, setAba] = useState<"temas">("temas");
  const [modal, setModal] = useState<
    { modo: "criar" } | { modo: "editar"; tema: Tema } | null
  >(null);
  const [excluindo, setExcluindo] = useState<Tema | null>(null);
  const [acaoPendente, setAcaoPendente] = useState<number | null>(null);
  const [flashNumero, setFlashNumero] = useState<number | null>(null);
  const flashTimer = useRef<number | null>(null);

  const proximoNumero = useMemo(() => {
    if (!temas || temas.length === 0) return 1;
    return Math.max(...temas.map((t) => t.numero)) + 1;
  }, [temas]);

  const aoVoltar = () => {
    // history.back() com fallback para "/"
    const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0;
    if (idx > 0) navigate(-1);
    else navigate("/");
  };

  const handleToggle = async (tema: Tema) => {
    setAcaoPendente(tema.numero);
    try {
      await toggleBloqueio(tema);
      toast(
        "success",
        tema.bloqueado ? "Tema desbloqueado." : "Tema bloqueado.",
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
        <div className="relative mx-auto flex h-16 max-w-md items-center justify-center px-4">
          <button
            type="button"
            onClick={aoVoltar}
            aria-label="Voltar"
            className="absolute left-4 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-[14px] text-ink transition-[background-color,color,transform] duration-(--dur-fast) ease-(--ease-out) hover:bg-brand-tint hover:text-brand-hover focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35 active:scale-95"
          >
            <ArrowLeft size={20} strokeWidth={2} />
          </button>
          <h1 className="text-lg font-semibold tracking-tight text-ink focus:outline-none">
            Temas de discursos
          </h1>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-col gap-4 px-4 pb-10 pt-24">
        {/* Abas */}
        <div
          role="tablist"
          aria-label="Seções de Arranjo de Oradores"
          className="flex gap-1 rounded-full border border-line bg-white/70 p-1 shadow-sm backdrop-blur"
        >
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

        {/* Botão novo tema */}
        <button
          type="button"
          onClick={() => setModal({ modo: "criar" })}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-brand text-[15px] font-bold text-white shadow-sm transition-[background-color,transform,box-shadow] duration-(--dur-fast) ease-(--ease-out) hover:-translate-y-px hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35 focus-visible:ring-offset-2 active:scale-[0.97]"
        >
          <Plus size={18} />
          Novo tema
        </button>

        {/* Estados e listagem */}
        {erroLeitura ? (
          <div className="flex flex-col items-center rounded-3xl border border-red-100 bg-red-50/60 px-6 py-10 text-center">
            <p className="text-sm font-medium text-red-700">{erroLeitura}</p>
            <button
              type="button"
              onClick={tentarNovamente}
              className="mt-4 inline-flex h-10 items-center gap-2 rounded-full border border-red-200 bg-white px-4 text-sm font-semibold text-red-700 transition-[background-color,border-color,color] duration-(--dur-fast) ease-(--ease-out) hover:bg-red-50 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-danger/35 active:scale-[0.97]"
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
                  className="mt-4 rounded-full border border-slate-200 px-5 py-2.5 text-sm font-semibold text-ink-soft transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35"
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
                  onClick={() => setModal({ modo: "criar" })}
                  className="mt-4 inline-flex h-11 items-center gap-2 rounded-full bg-brand px-5 text-sm font-bold text-white transition-colors hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35"
                >
                  <Plus size={16} />
                  Novo tema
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
                  onEditar={() => setModal({ modo: "editar", tema })}
                  onExcluir={() => setExcluindo(tema)}
                  onToggleBloqueio={() => void handleToggle(tema)}
                />
              ))}
            </ul>
          </>
        )}
      </main>

      <TemaFormModal
        aberto={modal !== null}
        modo={modal?.modo ?? "criar"}
        tema={modal?.modo === "editar" ? modal.tema : null}
        proximoNumero={proximoNumero}
        onFechar={() => setModal(null)}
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
