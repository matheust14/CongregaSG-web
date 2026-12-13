import { useState, type ReactNode } from "react";
import { Link, NavLink } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "./Toast";
import ConfirmDialog from "./ConfirmDialog";

interface AppLayoutProps {
  children: ReactNode;
}

export default function AppLayout({ children }: AppLayoutProps) {
  const { user, dadosUsuario, logout } = useAuth();
  const { toast } = useToast();
  const [confirmLogout, setConfirmLogout] = useState(false);

  const handleLogout = async () => {
    setConfirmLogout(false);
    await logout();
    toast("info", "Sessão encerrada.");
  };

  const nome =
    (dadosUsuario?.nome as string | undefined) ??
    user?.displayName ??
    user?.email;

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-2 text-sm font-medium transition-all duration-300 ease-smooth ${
      isActive ? "bg-blue-50 text-blue-700" : "text-slate-600 hover:-translate-y-px hover:bg-slate-100"
    }`;

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="animate-fade-in border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4">
          <Link to="/home" className="flex items-center gap-3">
            <img src="/icon.svg" alt="" className="h-9 w-auto rounded-lg" />
            <span className="text-sm font-bold text-slate-900">
              Congregação Sul Guará
            </span>
          </Link>

          <nav className="flex items-center gap-1">
            <NavLink to="/home" className={navLinkClass}>
              Início
            </NavLink>
          </nav>

          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-slate-600 sm:block">{nome}</span>
            <button
              type="button"
              onClick={() => setConfirmLogout(true)}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition-all duration-300 ease-smooth hover:-translate-y-px hover:bg-slate-50 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 active:scale-[0.99]"
            >
              Sair
            </button>
          </div>
        </div>
      </header>

      <ConfirmDialog
        open={confirmLogout}
        title="Sair da conta?"
        message="Você precisará entrar novamente para acessar o sistema."
        confirmLabel="Sair"
        cancelLabel="Ficar"
        danger
        onConfirm={() => void handleLogout()}
        onCancel={() => setConfirmLogout(false)}
      />

      <main className="mx-auto max-w-5xl px-4 py-8">{children}</main>
    </div>
  );
}
