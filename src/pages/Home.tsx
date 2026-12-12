import AppLayout from "../components/AppLayout";
import { useAuth } from "../contexts/AuthContext";

const ROLE_LABEL: Record<string, string> = {
  admin: "Administrador",
  membro: "Membro",
};

export default function Home() {
  const { profile, user } = useAuth();

  return (
    <AppLayout>
      <div className="rounded-3xl bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-slate-900">
          Bem-vindo(a), {profile?.nome ?? user?.displayName ?? "membro"}!
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          {profile?.email ?? user?.email}
        </p>
        {profile?.role && (
          <span className="mt-4 inline-block rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
            {ROLE_LABEL[profile.role] ?? profile.role}
          </span>
        )}
      </div>
    </AppLayout>
  );
}
