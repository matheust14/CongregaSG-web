import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, Loader2, Lock, Mail, User } from "lucide-react";
import { AuthDivider } from "../components/GoogleButton";
import {
  registerWithEmail,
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

interface FieldErrors {
  nome?: string;
  email?: string;
  senha?: string;
  confirmar?: string;
}

export default function Register() {
  const navigate = useNavigate();

  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [showSenha, setShowSenha] = useState(false);
  const [showConfirmar, setShowConfirmar] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const validate = () => {
    const next: FieldErrors = {};
    if (!nome.trim()) next.nome = "Informe seu nome completo.";
    if (!email.trim()) next.email = "Informe seu e-mail.";
    else if (!EMAIL_RE.test(email)) next.email = "Informe um e-mail válido.";
    if (!senha) next.senha = "Informe uma senha.";
    else if (senha.length < 8) next.senha = "A senha deve ter no mínimo 8 caracteres.";
    if (!confirmar) next.confirmar = "Confirme sua senha.";
    else if (confirmar !== senha) next.confirmar = "As senhas não coincidem.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setGeneralError(null);
    if (!validate()) return;

    setLoading(true);
    try {
      await registerWithEmail(nome.trim(), email.trim(), senha);
      navigate("/home", { replace: true });
    } catch (err) {
      setGeneralError(translateAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setGeneralError(null);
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

  const passwordField = (
    id: "senha" | "confirmar",
    label: string,
    value: string,
    onChange: (v: string) => void,
    visible: boolean,
    toggle: () => void,
    autoComplete: string,
    placeholder: string,
    error?: string,
  ) => (
    <div className="mb-4">
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-700">
        {label}
      </label>
      <div className="relative">
        <Lock className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          id={id}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={!!error || undefined}
          className={`${inputBase} ${error ? inputInvalid : inputNormal} pr-11 pl-11`}
        />
        <button
          type="button"
          onClick={toggle}
          aria-label={visible ? "Ocultar senha" : "Mostrar senha"}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-slate-400 transition hover:text-slate-600"
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
      {error && (
        <p role="alert" aria-live="polite" className="mt-1.5 text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );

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
          <p className="mt-1 text-sm text-slate-500">Crie sua conta para começar</p>
        </div>

        <div className="rounded-3xl border border-slate-100 bg-white p-6 shadow-xl shadow-slate-200/60 sm:p-8">
          <h2 className="mb-6 text-center text-lg font-bold text-slate-900">
            Crie sua conta
          </h2>

          {generalError && (
            <p
              role="alert"
              aria-live="polite"
              className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700"
            >
              {generalError}
            </p>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="mb-4">
              <label htmlFor="nome" className="mb-1.5 block text-sm font-medium text-slate-700">
                Nome completo
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="nome"
                  type="text"
                  autoComplete="name"
                  placeholder="Seu nome completo"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  aria-invalid={!!errors.nome || undefined}
                  className={`${inputBase} ${errors.nome ? inputInvalid : inputNormal} pl-11`}
                />
              </div>
              {errors.nome && (
                <p role="alert" aria-live="polite" className="mt-1.5 text-sm text-red-600">
                  {errors.nome}
                </p>
              )}
            </div>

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

            {passwordField(
              "senha",
              "Senha",
              senha,
              setSenha,
              showSenha,
              () => setShowSenha((v) => !v),
              "new-password",
              "Mínimo 8 caracteres",
              errors.senha,
            )}

            {passwordField(
              "confirmar",
              "Confirmar senha",
              confirmar,
              setConfirmar,
              showConfirmar,
              () => setShowConfirmar((v) => !v),
              "new-password",
              "Repita a senha",
              errors.confirmar,
            )}

            <button
              type="submit"
              disabled={loading || googleLoading}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 text-sm font-semibold text-white shadow-md shadow-blue-600/20 transition hover:brightness-110 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? "Criando conta..." : "Cadastrar"}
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
            Já tem conta?{" "}
            <Link
              to="/login"
              className="font-semibold text-blue-600 transition hover:underline"
            >
              Entrar
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
