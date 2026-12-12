import type { ReactNode } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

interface AppLayoutProps {
  children: ReactNode;
}

export default function AppLayout({ children }: AppLayoutProps) {
  const { profile, role, signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate("/login", { replace: true });
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-2 text-sm font-medium transition ${
      isActive ? "bg-blue-50 text-blue-700" : "text-slate-600 hover:bg-slate-100"
    }`;

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="border-b border-slate-200 bg-white">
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
            {role === "admin" && (
              <NavLink to="/admin" className={navLinkClass}>
                Administração
              </NavLink>
            )}
          </nav>

          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-slate-600 sm:block">
              {profile?.nome ?? profile?.email}
            </span>
            <button
              type="button"
              onClick={handleSignOut}
              className="rounded-lg border border-field-border px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
            >
              Sair
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8">{children}</main>
    </div>
  );
}
