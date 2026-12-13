import { useEffect, useState, type FormEvent } from "react";
import { Loader2, X } from "lucide-react";
import {
  TemaExistenteError,
  criarTema,
  editarTema,
  mensagemErroFirestore,
} from "../services/temasService";
import { useToast } from "./Toast";
import type { Tema } from "../types/tema";

const TEMA_MAX = 200;

interface TemaFormModalProps {
  aberto: boolean;
  modo: "criar" | "editar";
  tema: Tema | null;
  proximoNumero: number;
  onFechar: () => void;
}

export default function TemaFormModal({
  aberto,
  modo,
  tema,
  proximoNumero,
  onFechar,
}: TemaFormModalProps) {
  const { toast } = useToast();
  const [numero, setNumero] = useState("");
  const [texto, setTexto] = useState("");
  const [errors, setErrors] = useState<{ numero?: string; tema?: string }>({});
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (!aberto) return;
    setErrors({});
    setErroGeral(null);
    setSalvando(false);
    if (modo === "editar" && tema) {
      setNumero(String(tema.numero));
      setTexto(tema.tema);
    } else {
      setNumero(String(proximoNumero));
      setTexto("");
    }
  }, [aberto, modo, tema, proximoNumero]);

  useEffect(() => {
    if (!aberto) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !salvando) onFechar();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [aberto, salvando, onFechar]);

  if (!aberto) return null;

  const validate = () => {
    const next: typeof errors = {};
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
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErroGeral(null);
    if (!validate()) return;

    setSalvando(true);
    try {
      const textoFinal = texto.trim();
      if (modo === "editar" && tema) {
        await editarTema(tema.numero, textoFinal);
        toast("success", "Tema atualizado com sucesso.");
      } else {
        await criarTema(Number(numero), textoFinal);
        toast("success", "Tema criado com sucesso.");
      }
      onFechar();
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
    `h-12 w-full rounded-[14px] border px-4 text-base text-slate-900 placeholder:text-slate-400 transition-all duration-300 ease-smooth focus:outline-none sm:text-sm ${
      invalid
        ? "border-red-300 bg-slate-50 focus:border-red-400 focus:ring-4 focus:ring-red-100"
        : "border-slate-200 bg-slate-50 hover:border-slate-300 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
    }`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
        onClick={() => !salvando && onFechar()}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="tema-modal-title"
        className="animate-card-in relative w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl sm:p-8"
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
            onClick={onFechar}
            disabled={salvando}
            aria-label="Fechar"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 transition-all duration-300 ease-smooth hover:bg-slate-100 hover:text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 active:scale-95 disabled:opacity-50"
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
              type="number"
              inputMode="numeric"
              min={1}
              step={1}
              disabled={modo === "editar" || salvando}
              value={numero}
              onChange={(e) => setNumero(e.target.value)}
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
              rows={3}
              maxLength={TEMA_MAX + 20}
              disabled={salvando}
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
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
              onClick={onFechar}
              disabled={salvando}
              className="rounded-xl px-4 py-2.5 text-sm font-medium text-slate-600 transition-all duration-300 ease-smooth hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 active:scale-[0.98] disabled:opacity-60"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={salvando}
              className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-700 via-blue-600 to-blue-500 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-600/25 transition-all duration-300 ease-smooth hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {salvando && <Loader2 className="h-4 w-4 animate-spin" />}
              {salvando ? "Salvando..." : modo === "criar" ? "Criar tema" : "Salvar"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
