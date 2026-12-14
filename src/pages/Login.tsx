import { useState, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { translateAuthError } from "../services/authService";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SENHA_MIN_CARACTERES = 6;

const inputBase =
  "peer h-[52px] w-full select-none scroll-mb-28 rounded-[14px] border bg-slate-50 px-4 text-base text-slate-900 placeholder:text-slate-400 transition-[border-color,background-color,box-shadow] duration-200 ease-(--ease-out) hover:border-slate-300 focus:bg-white focus:outline-none sm:text-sm";
const inputNormal =
  "border-slate-200 focus:border-blue-500 focus:bg-white focus:shadow-[0_10px_28px_-10px_rgba(37,99,235,0.35)] focus:ring-4 focus:ring-blue-500/10";
const inputInvalid =
  "border-red-300 focus:border-red-400 focus:shadow-[0_10px_28px_-10px_rgba(239,68,68,0.25)] focus:ring-4 focus:ring-red-100";

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, erro: sessionErro } = useAuth();

  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; senha?: string }>({});
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [touched, setTouched] = useState({ email: false, senha: false });

  const validate = () => {
    const next: typeof errors = {};
    if (!email.trim()) next.email = "Informe seu e-mail.";
    else if (!EMAIL_RE.test(email)) next.email = "Informe um e-mail válido.";
    if (!senha) next.senha = "Informe sua senha.";
    else if (senha.length < SENHA_MIN_CARACTERES)
      next.senha = `A senha deve ter pelo menos ${SENHA_MIN_CARACTERES} caracteres.`;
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
      const de = (location.state as { from?: { pathname?: string } } | null)
        ?.from?.pathname;
      navigate(de && de !== "/login" ? de : "/", { replace: true });
    } catch (err) {
      setError(translateAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const generalError = error ?? sessionErro;
  const podeTentar = email.trim().length > 0 && senha.length > 0;

  const emailInvalido = email.trim().length > 0 && !EMAIL_RE.test(email);
  const senhaCurta = senha.length > 0 && senha.length < SENHA_MIN_CARACTERES;
  const emailMsg =
    errors.email ??
    (touched.email && emailInvalido ? "Informe um e-mail válido." : null);
  const senhaCurtaMsg =
    !errors.senha && touched.senha && senhaCurta
      ? `A senha deve ter pelo menos ${SENHA_MIN_CARACTERES} caracteres.`
      : null;

  return (
    <div className="relative flex min-h-dvh items-center justify-center px-4 py-6 sm:py-10">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden bg-gradient-to-br from-slate-50 via-sky-50 to-blue-50"
      >
        <div className="animate-blob absolute -top-32 -left-32 h-80 w-80 rounded-full bg-blue-400/[0.08] blur-3xl" />
        <div className="animate-blob absolute -right-32 -bottom-32 h-80 w-80 rounded-full bg-indigo-400/[0.08] blur-3xl [animation-delay:-7s] [animation-duration:18s]" />
      </div>

      <div className="relative w-full max-w-md">
        <div className="animate-card-in mb-6 flex flex-col items-center text-center sm:mb-10">
          <img
            src="/icon.svg"
            alt="Congregação Sul Guará"
            className="animate-float mb-4 h-16 w-16 rounded-3xl shadow-xl shadow-slate-900/10 ring-1 ring-slate-900/5 sm:mb-6 sm:h-20 sm:w-20"
          />
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
            Congregação Sul Guará
          </h1>
          <p className="mt-2 text-sm font-medium text-slate-500">
            Acesse sua conta para continuar
          </p>
        </div>

        <div className="animate-scale-in rounded-[24px] border border-slate-200/70 bg-white/80 p-6 shadow-2xl shadow-slate-900/[0.07] backdrop-blur-xl sm:p-10">
          <h2 className="mb-6 text-center text-xl font-extrabold tracking-tight text-slate-900 sm:mb-8">
            Bem-vindo de volta
          </h2>

          {generalError && (
            <p
              role="alert"
              aria-live="polite"
              className="animate-fade-up mb-5 rounded-2xl border border-red-100 bg-red-50/80 px-4 py-3 text-sm font-medium text-red-700"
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
                <Mail className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-slate-400 transition-[color,scale] duration-(--dur-fast) ease-(--ease-out) peer-focus:scale-110 peer-focus:text-blue-500" />
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  autoFocus
                  enterKeyHint="next"
                  placeholder="seu.nome@exemplo.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onBlur={() => setTouched((t) => ({ ...t, email: true }))}
                  aria-invalid={!!emailMsg || undefined}
                  className={`${inputBase} ${emailMsg ? inputInvalid : inputNormal} pl-11`}
                />
              </div>
              {emailMsg && (
                <p role="alert" aria-live="polite" className="animate-fade-up mt-1.5 text-sm font-medium text-red-600">
                  {emailMsg}
                </p>
              )}
            </div>

            <div className="mb-6">
              <label htmlFor="senha" className="mb-2 block text-sm font-semibold text-slate-700">
                Senha
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-slate-400 transition-[color,scale] duration-(--dur-fast) ease-(--ease-out) peer-focus:scale-110 peer-focus:text-blue-500" />
                <input
                  id="senha"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  enterKeyHint="go"
                  placeholder="••••••••"
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  onBlur={() => setTouched((t) => ({ ...t, senha: true }))}
                  aria-invalid={!!errors.senha || undefined}
                  className={`${inputBase} ${errors.senha ? inputInvalid : inputNormal} pr-14 pl-11`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                  className="absolute inset-y-1.5 right-1.5 flex w-11 items-center justify-center rounded-xl text-slate-400 transition-[background-color,color,transform] duration-(--dur-fast) ease-(--ease-out) hover:bg-slate-200/60 hover:text-slate-600 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
                >
                  {showPassword ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </button>
              </div>
              {errors.senha && (
                <p role="alert" aria-live="polite" className="animate-fade-up mt-1.5 text-sm font-medium text-red-600">
                  {errors.senha}
                </p>
              )}
              {senhaCurtaMsg && (
                <p aria-live="polite" className="animate-fade-up mt-1.5 text-sm font-medium text-amber-600">
                  {senhaCurtaMsg}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading || !podeTentar}
              className="animate-fade-in mb-6 flex h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-blue-700 via-blue-600 to-blue-500 text-sm font-semibold tracking-wide text-white shadow-lg shadow-blue-600/25 transition-[filter,transform,box-shadow] duration-(--dur-fast) ease-(--ease-out) hover:-translate-y-px hover:shadow-xl hover:shadow-blue-600/30 hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50 focus-visible:ring-offset-2 active:translate-y-0 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0 disabled:hover:shadow-lg"
            >
              {loading && (
                <span className="animate-fade-in">
                  <Loader2 className="h-4 w-4 animate-spin" />
                </span>
              )}
              {loading ? "Entrando..." : "Entrar"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
