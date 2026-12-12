import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";
import { AuthDivider } from "../components/GoogleButton";
import { useAuth } from "../contexts/AuthContext";
import {
  sendPasswordReset,
  signInWithEmail,
  signInWithGoogle,
  translateAuthError,
} from "../services/authService";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const inputBase =
  "h-12 w-full rounded-xl border bg-white px-4 text-sm text-slate-900 placeholder:text-slate-400 transition focus:outline-none";
const inputNormal =
  "border-slate-200 focus:border-blue-500 focus:ring-4 focus:ring-blue-100";
const inputInvalid = "border-red-300 focus:border-red-400 focus:ring-red-100";

function GoogleIcon() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.57 5.57 0 0 1-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09A11.99 11.99 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29A7.2 7.2 0 0 1 4.89 12c0-.8.14-1.57.38-2.29V6.62H1.29a12 12 0 0 0 0 10.76l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42A11.97 11.97 0 0 0 12 0 11.99 11.99 0 0 0 1.29 6.62l3.98 3.09C6.22 6.86 8.87 4.75 12 4.75z"
      />
    </svg>
  );
}

export default function Login() {
  const navigate = useNavigate();
  const { accountDisabled } = useAuth();

  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; senha?: string }>({});
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [resetSuccess, setResetSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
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
    setGeneralError(null);
    setResetSuccess(null);
    if (!validate()) return;

    setLoading(true);
    try {
      await signInWithEmail(email.trim(), senha);
      navigate("/home", { replace: true });
    } catch (err) {
      setGeneralError(translateAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setGeneralError(null);
    setResetSuccess(null);
    setGoogleLoading(true);
    try {
      await signInWithGoogle();
      navigate("/home", { replace: true });
    } catch (err) {
      setGeneralError(translateAuthError(err));
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    setGeneralError(null);
    setResetSuccess(null);

    if (!EMAIL_RE.test(email.trim())) {
      setErrors((prev) => ({
        ...prev,
        email: "Informe um e-mail válido para redefinir a senha.",
      }));
      return;
    }

    setResetLoading(true);
    try {
      await sendPasswordReset(email.trim());
      setResetSuccess(
        "Se o e-mail estiver cadastrado, enviaremos um link de redefinição de senha.",
      );
    } catch (err) {
      const code =
        typeof err === "object" && err !== null && "code" in err
          ? String((err as { code: unknown }).code)
          : "";
      if (code === "auth/user-not-found") {
        setResetSuccess(
          "Se o e-mail estiver cadastrado, enviaremos um link de redefinição de senha.",
        );
      } else {
        setGeneralError(translateAuthError(err));
      }
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-b from-slate-50 via-blue-50 to-slate-100 px-4 py-8">
      <div className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-blue-400/10 blur-3xl" />
      <div className="pointer-events-none absolute -right-24 -bottom-24 h-72 w-72 rounded-full bg-blue-500/10 blur-3xl" />

      <div className="animate-card-in relative w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <img
            src="/icon.svg"
            alt="Congregação Sul Guará"
            className="mb-5 h-20 w-20 rounded-2xl shadow-lg shadow-slate-300/50"
          />
          <h1 className="text-2xl font-bold text-slate-900">Congregação Sul Guará</h1>
          <p className="mt-1 text-sm text-slate-500">Acesse sua conta para continuar</p>
        </div>

        <div className="rounded-3xl border border-slate-100 bg-white p-6 shadow-xl shadow-slate-200/60 sm:p-8">
          <h2 className="mb-6 text-center text-lg font-bold text-slate-900">
            Bem-vindo de volta
          </h2>

          {accountDisabled && (
            <p
              role="alert"
              className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              Conta desativada. Procure o administrador.
            </p>
          )}
          {resetSuccess && (
            <p
              role="status"
              aria-live="polite"
              className="mb-4 rounded-xl bg-green-50 px-4 py-3 text-sm text-green-700"
            >
              {resetSuccess}
            </p>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="mb-4">
              <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-slate-700">
                E-mail
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="voce@exemplo.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  aria-invalid={!!errors.email || undefined}
                  className={`${inputBase} ${errors.email ? inputInvalid : inputNormal} pl-11`}
                />
              </div>
              {errors.email && (
                <p role="alert" aria-live="polite" className="mt-1.5 text-sm text-red-600">
                  {errors.email}
                </p>
              )}
            </div>

            <div className="mb-1.5">
              <label htmlFor="senha" className="mb-1.5 block text-sm font-medium text-slate-700">
                Senha
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="senha"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  aria-invalid={!!errors.senha || undefined}
                  className={`${inputBase} ${errors.senha ? inputInvalid : inputNormal} pr-11 pl-11`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                  className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-slate-400 transition hover:text-slate-600"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {errors.senha && (
                <p role="alert" aria-live="polite" className="mt-1.5 text-sm text-red-600">
                  {errors.senha}
                </p>
              )}
            </div>

            <div className="mb-6 text-right">
              <button
                type="button"
                onClick={handleForgotPassword}
                disabled={resetLoading}
                className="text-sm text-blue-600 transition hover:underline disabled:opacity-60"
              >
                {resetLoading ? "Enviando..." : "Esqueci minha senha"}
              </button>
            </div>

            {generalError && (
              <p
                role="alert"
                aria-live="polite"
                className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700"
              >
                {generalError}
              </p>
            )}

            <button
              type="submit"
              disabled={loading || googleLoading}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 text-sm font-semibold text-white shadow-md shadow-blue-600/20 transition hover:brightness-110 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? "Entrando..." : "Entrar"}
            </button>
          </form>

          <AuthDivider />

          <button
            type="button"
            onClick={handleGoogle}
            disabled={loading || googleLoading}
            className="flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {googleLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <GoogleIcon />
            )}
            {googleLoading ? "Aguarde..." : "Continuar com Google"}
          </button>

          <p className="mt-6 text-center text-sm text-slate-600">
            Não tem conta?{" "}
            <Link
              to="/cadastro"
              className="font-semibold text-blue-600 transition hover:underline"
            >
              Cadastre-se
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
