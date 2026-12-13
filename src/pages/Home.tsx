import AppLayout from "../components/AppLayout";
import { useAuth } from "../hooks/useAuth";

export default function Home() {
  const { user, dadosUsuario } = useAuth();

  const nome =
    (dadosUsuario?.nome as string | undefined) ??
    user?.displayName ??
    user?.email;
  const email = (dadosUsuario?.email as string | undefined) ?? user?.email;

  return (
    <AppLayout>
      <div className="animate-card-in rounded-3xl bg-white p-8 shadow-sm transition-shadow duration-300 ease-smooth hover:shadow-md">
        <h1 className="text-2xl font-bold text-slate-900">
          Bem-vindo(a), {nome}!
        </h1>
        <p className="mt-2 text-sm text-slate-600">{email}</p>
      </div>
    </AppLayout>
  );
}
