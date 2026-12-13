import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import {
  sendPasswordReset,
  translateAuthError,
} from "../services/authService";
import { useToast } from "../components/Toast";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SENHA_MIN_CARACTERES = 6;

const inputBase =
  "peer h-[52px] w-full select-none rounded-[14px] border bg-slate-50 px-4 text-base text-slate-900 placeholder:text-slate-400 transition-all duration-300 ease-smooth hover:border-slate-300 focus:bg-white focus:outline-none sm:text-sm";
const inputNormal =
  "border-slate-200 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10";
const inputInvalid =
  "border-red-300 focus:border-red-400 focus:ring-4 focus:ring-red-100";

export default function Login() {
  const navigate = useNavigate();
  const { login, erro: sessionErro } = useAuth();
  const { toast } = useToast();

  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; senha?: string }>({});
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);

  const validate = () => {
    const next: typeof errors = {};
    if (!email.trim()) next.email = "Informe seu e-mail.";
    else if (!EMAIL_RE.test(email)) next.email = "Informe um e-mail válido.";
    if (!senha) next.senha = "Informe sua senha.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!validate()) return;

    setLoading(true);
    try {
      await login(email, senha);
      navigate("/home", { replace: true });
    } catch (err) {
      setError(translateAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const generalError = error ?? sessionErro;

  const emailValido = EMAIL_RE.test(email.trim());
  const senhaValida = senha.length >= SENHA_MIN_CARACTERES;
  const podeEntrar = emailValido && senhaValida;

  const handleForgotPassword = async () => {
    setError(null);
    if (!emailValido) {
      toast(
        "info",
        "Digite um e-mail válido acima para receber o link de redefinição.",
      );
      return;
    }
    setResetLoading(true);
    try {
      await sendPasswordReset(email);
      toast(
        "success",
        "Se este e-mail estiver cadastrado, enviaremos um link para redefinir sua senha.",
      );
    } catch (err) {
      const code =
        typeof err === "object" && err !== null && "code" in err
          ? String((err as { code: unknown }).code)
          : "";
      if (code === "auth/user-not-found" || code === "auth/invalid-email") {
        toast(
          "success",
          "Se este e-mail estiver cadastrado, enviaremos um link para redefinir sua senha.",
        );
      } else {
        toast("error", translateAuthError(err) ?? "Não foi possível enviar o e-mail. Tente novamente.");
      }
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-slate-50 via-sky-50 to-blue-50 px-4 py-10">
      <div className="animate-blob pointer-events-none absolute -top-32 -left-32 h-80 w-80 rounded-full bg-blue-400/[0.08] blur-3xl" />
      <div className="animate-blob pointer-events-none absolute -right-32 -bottom-32 h-80 w-80 rounded-full bg-indigo-400/[0.08] blur-3xl [animation-delay:-7s] [animation-duration:18s]" />

      <div className="relative w-full max-w-md">
        <div className="animate-card-in mb-10 flex flex-col items-center text-center">
          <img
            src="/icon.svg"
            alt="Congregação Sul Guará"
            className="mb-6 h-20 w-20 rounded-3xl shadow-xl shadow-slate-900/10 ring-1 ring-slate-900/5"
          />
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Congregação Sul Guará
          </h1>
          <p className="mt-2 text-sm font-medium text-slate-500">
            Acesse sua conta para continuar
          </p>
        </div>

        <div className="animate-card-in rounded-[24px] border border-slate-200/70 bg-white/80 p-6 shadow-2xl shadow-slate-900/[0.07] backdrop-blur-xl sm:p-10 [animation-delay:100ms]">
          <h2 className="mb-8 text-center text-xl font-bold tracking-tight text-slate-900">
            Bem-vindo de volta
          </h2>

          {generalError && (
            <p
              role="alert"
              aria-live="polite"
              className="animate-fade-in mb-5 rounded-2xl border border-red-100 bg-red-50/80 px-4 py-3 text-sm font-medium text-red-700"
            >
              {generalError}
            </p>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="mb-4">
              <label htmlFor="email" className="mb-2 block text-sm font-semibold text-slate-700">
                E-mail
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-slate-400 transition-colors duration-300 peer-focus:text-blue-500" />
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  autoFocus
                  enterKeyHint="next"
                  placeholder="voce@exemplo.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  aria-invalid={!!errors.email || undefined}
                  className={`${inputBase} ${errors.email ? inputInvalid : inputNormal} pl-11`}
                />
              </div>
              {errors.email && (
                <p role="alert" aria-live="polite" className="animate-fade-in mt-1.5 text-sm font-medium text-red-600">
                  {errors.email}
                </p>
              )}
            </div>

            <div className="mb-2">
              <label htmlFor="senha" className="mb-2 block text-sm font-semibold text-slate-700">
                Senha
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-slate-400 transition-colors duration-300 peer-focus:text-blue-500" />
                <input
                  id="senha"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  enterKeyHint="go"
                  placeholder="••••••••"
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  aria-invalid={!!errors.senha || undefined}
                  className={`${inputBase} ${errors.senha ? inputInvalid : inputNormal} pr-14 pl-11`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                  className="absolute inset-y-1.5 right-1.5 flex w-11 items-center justify-center rounded-xl text-slate-400 transition-all duration-300 ease-smooth hover:bg-slate-200/60 hover:text-slate-600 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
                >
                  {showPassword ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </button>
              </div>
              {errors.senha && (
                <p role="alert" aria-live="polite" className="animate-fade-in mt-1.5 text-sm font-medium text-red-600">
                  {errors.senha}
                </p>
              )}
            </div>

            <div className="mb-6 flex justify-end">
              <button
                type="button"
                onClick={() => void handleForgotPassword()}
                disabled={resetLoading}
                className="rounded-lg px-2 py-1.5 text-sm font-medium text-blue-600 transition-all duration-300 ease-smooth hover:text-blue-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {resetLoading ? "Enviando..." : "Esqueci minha senha"}
              </button>
            </div>

            <button
              type="submit"
              disabled={loading || !podeEntrar}
              className="animate-fade-in mb-6 flex h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-blue-700 via-blue-600 to-blue-500 text-sm font-semibold tracking-wide text-white shadow-lg shadow-blue-600/25 transition-all duration-300 ease-smooth hover:-translate-y-0.5 hover:shadow-xl hover:shadow-blue-600/30 hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50 focus-visible:ring-offset-2 active:translate-y-0 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0 disabled:hover:shadow-lg"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? "Entrando..." : "Entrar"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
