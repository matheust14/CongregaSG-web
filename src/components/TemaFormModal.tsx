import { useEffect, useRef, useState, type FormEvent } from "react";
import { Loader2, X } from "lucide-react";
import {
  TemaExistenteError,
  criarTema,
  editarTema,
  mensagemErroFirestore,
} from "../services/temasService";
import { useToast } from "./Toast";
import ConfirmDialog from "./ConfirmDialog";
import type { Tema } from "../types/tema";

const TEMA_MAX = 200;

interface TemaFormModalProps {
  aberto: boolean;
  modo: "criar" | "editar";
  tema: Tema | null;
  proximoNumero: number;
  onFechar: () => void;
  onSalvo?: (numero: number) => void;
}

export default function TemaFormModal({
  aberto,
  modo,
  tema,
  proximoNumero,
  onFechar,
  onSalvo,
}: TemaFormModalProps) {
  const { toast } = useToast();
  const [numero, setNumero] = useState("");
  const [texto, setTexto] = useState("");
  const [initialNumero, setInitialNumero] = useState("");
  const [initialTexto, setInitialTexto] = useState("");
  const [errors, setErrors] = useState<{ numero?: string; tema?: string }>({});
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [confirmarFechar, setConfirmarFechar] = useState(false);
  const [saindo, setSaindo] = useState(false);
  const [touched, setTouched] = useState({ numero: false, tema: false });
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const inputNumeroRef = useRef<HTMLInputElement>(null);
  const inputTextoRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!aberto) return;
    setErrors({});
    setErroGeral(null);
    setSalvando(false);
    setConfirmarFechar(false);
    setSaindo(false);
    setTouched({ numero: false, tema: false });
    setSubmitAttempted(false);
    if (modo === "editar" && tema) {
      setNumero(String(tema.numero));
      setTexto(tema.tema);
      setInitialNumero(String(tema.numero));
      setInitialTexto(tema.tema);
    } else {
      const prox = String(proximoNumero);
      setNumero(prox);
      setTexto("");
      setInitialNumero(prox);
      setInitialTexto("");
    }
  }, [aberto, modo, tema, proximoNumero]);

  // Foco automático no primeiro campo editável
  useEffect(() => {
    if (!aberto) return;
    const id = requestAnimationFrame(() => {
      if (modo === "editar") inputTextoRef.current?.focus();
      else inputNumeroRef.current?.focus();
    });
    return () => cancelAnimationFrame(id);
  }, [aberto, modo]);

  const sujo = numero !== initialNumero || texto !== initialTexto;

  const validar = () => {
    const next: { numero?: string; tema?: string } = {};
    if (modo === "criar") {
      const n = Number(numero);
      if (!numero.trim() || !Number.isInteger(n) || n <= 0) {
        next.numero = "Informe um número inteiro positivo.";
      }
    }
    const t = texto.trim();
    if (!t) next.tema = "Informe o tema do discurso.";
    else if (t.length > TEMA_MAX)
      next.tema = `O tema deve ter no máximo ${TEMA_MAX} caracteres.`;
    return next;
  };

  // Revalida em tempo real depois do primeiro toque/submit
  const revalidar = () => {
    if (submitAttempted || touched.numero || touched.tema) {
      setErrors(validar());
    }
  };

  // Fecha com animação de saída (fade + scale) antes de desmontar
  const fechar = () => {
    if (saindo) return;
    setSaindo(true);
    window.setTimeout(() => {
      setSaindo(false);
      onFechar();
    }, 180);
  };

  const tentativaFechar = () => {
    if (salvando) return;
    if (sujo) setConfirmarFechar(true);
    else fechar();
  };

  useEffect(() => {
    if (!aberto) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (confirmarFechar) return; // ConfirmDialog trata o ESC
        e.stopPropagation();
        tentativaFechar();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aberto, salvando, sujo, confirmarFechar]);

  if (!aberto) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErroGeral(null);
    setSubmitAttempted(true);
    const next = validar();
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSalvando(true);
    try {
      const textoFinal = texto.trim();
      if (modo === "editar" && tema) {
        await editarTema(tema.numero, textoFinal);
        toast("success", "Tema salvo com sucesso.");
        onSalvo?.(tema.numero);
      } else {
        const n = Number(numero);
        await criarTema(n, textoFinal);
        toast("success", "Tema salvo com sucesso.");
        onSalvo?.(n);
      }
      fechar();
    } catch (err) {
      if (err instanceof TemaExistenteError) {
        setErrors((prev) => ({ ...prev, numero: err.message }));
      } else {
        setErroGeral(mensagemErroFirestore(err));
      }
    } finally {
      setSalvando(false);
    }
  };

  const inputClasse = (invalid: boolean) =>
    `h-12 w-full rounded-[14px] border px-4 text-base text-slate-900 placeholder:text-slate-400 transition-[border-color,background-color,box-shadow] duration-200 ease-(--ease-out) focus:outline-none sm:text-sm ${
      invalid
        ? "border-red-300 bg-slate-50 focus:border-red-400 focus:ring-4 focus:ring-red-100"
        : "border-slate-200 bg-slate-50 hover:border-slate-300 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
    }`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className={`absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity duration-(--dur-base) ease-(--ease-out) ${
          saindo ? "opacity-0" : "opacity-100"
        }`}
        onClick={tentativaFechar}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="tema-modal-title"
        className={`relative w-full max-w-md will-change-transform rounded-3xl bg-white p-6 shadow-2xl transition-[transform,opacity] duration-(--dur-fast) ease-(--ease-out) sm:p-8 ${
          saindo ? "scale-95 opacity-0" : "animate-scale-in"
        }`}
      >
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h2
              id="tema-modal-title"
              className="text-lg font-extrabold tracking-tight text-slate-900"
            >
              {modo === "criar" ? "Novo tema" : "Editar tema"}
            </h2>
            <p className="mt-1 text-sm font-medium text-slate-500">
              {modo === "criar"
                ? "Cadastre um novo tema de discurso."
                : "Altere o texto do tema."}
            </p>
          </div>
          <button
            type="button"
            onClick={tentativaFechar}
            disabled={salvando}
            aria-label="Fechar"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 transition-[background-color,color,transform] duration-(--dur-fast) ease-(--ease-out) hover:bg-slate-100 hover:text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 active:scale-95 disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {erroGeral && (
          <p
            role="alert"
            className="animate-fade-in mb-4 rounded-2xl border border-red-100 bg-red-50/80 px-4 py-3 text-sm font-medium text-red-700"
          >
            {erroGeral}
          </p>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="mb-4">
            <label
              htmlFor="tema-numero"
              className="mb-2 block text-sm font-semibold text-slate-700"
            >
              Número
            </label>
            <input
              id="tema-numero"
              ref={inputNumeroRef}
              type="number"
              inputMode="numeric"
              min={1}
              step={1}
              disabled={modo === "editar" || salvando}
              value={numero}
              onChange={(e) => {
                setNumero(e.target.value);
                revalidar();
              }}
              onBlur={() => {
                setTouched((t) => ({ ...t, numero: true }));
                revalidar();
              }}
              aria-invalid={!!errors.numero || undefined}
              className={`${inputClasse(!!errors.numero)} disabled:cursor-not-allowed disabled:opacity-60`}
            />
            {errors.numero && (
              <p
                role="alert"
                aria-live="polite"
                className="animate-fade-in mt-1.5 text-sm font-medium text-red-600"
              >
                {errors.numero}
              </p>
            )}
          </div>

          <div className="mb-6">
            <label
              htmlFor="tema-texto"
              className="mb-2 block text-sm font-semibold text-slate-700"
            >
              Tema do discurso
            </label>
            <textarea
              id="tema-texto"
              ref={inputTextoRef}
              rows={3}
              maxLength={TEMA_MAX + 20}
              disabled={salvando}
              value={texto}
              onChange={(e) => {
                setTexto(e.target.value);
                revalidar();
              }}
              onBlur={() => {
                setTouched((t) => ({ ...t, tema: true }));
                revalidar();
              }}
              placeholder="Ex.: O amor de Deus"
              aria-invalid={!!errors.tema || undefined}
              className={`${inputClasse(!!errors.tema)} h-auto min-h-[96px] resize-y py-3`}
            />
            <div className="mt-1 flex items-center justify-between">
              {errors.tema ? (
                <p
                  role="alert"
                  aria-live="polite"
                  className="animate-fade-in text-sm font-medium text-red-600"
                >
                  {errors.tema}
                </p>
              ) : (
                <span />
              )}
              <span className="text-xs font-medium text-slate-400">
                {texto.length}/{TEMA_MAX}
              </span>
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={tentativaFechar}
              disabled={salvando}
              className="rounded-xl px-4 py-2.5 text-sm font-medium text-slate-600 transition-[background-color,color,transform] duration-(--dur-fast) ease-(--ease-out) hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 active:scale-[0.97] disabled:opacity-60"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={salvando}
              className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-700 via-blue-600 to-blue-500 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-600/25 transition-[filter,transform] duration-(--dur-fast) ease-(--ease-out) hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {salvando && <Loader2 className="h-4 w-4 animate-spin" />}
              {salvando ? "Salvando..." : modo === "criar" ? "Criar tema" : "Salvar"}
            </button>
          </div>
        </form>
      </div>

      <ConfirmDialog
        aberto={confirmarFechar}
        titulo="Descartar alterações?"
        mensagem="Você tem alterações não salvas neste formulário."
        textoConfirmar="Descartar"
        onConfirmar={() => {
          setConfirmarFechar(false);
          fechar();
        }}
        onCancelar={() => setConfirmarFechar(false)}
      />
    </div>
  );
}
