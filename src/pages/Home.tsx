import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, FileText } from "lucide-react";
import HomeHeader from "../components/home/HomeHeader";
import SideDrawer from "../components/home/SideDrawer";
import CardBoasVindas from "../components/home/CardBoasVindas";
import { useAuth } from "../hooks/useAuth";
import { usePageMeta } from "../hooks/usePageMeta";

function saudacao(): string {
  const h = new Date().getHours();
  if (h < 12) return "Bom dia";
  if (h < 18) return "Boa tarde";
  return "Boa noite";
}

const ATALHOS = [
  {
    to: "/arranjo-oradores/temas",
    titulo: "Temas de discursos",
    descricao: "Gerencie os temas do Arranjo de Oradores.",
    Icon: FileText,
  },
];

export default function Home() {
  usePageMeta("Início");
  const [menuAberto, setMenuAberto] = useState(false);
  const botaoMenuRef = useRef<HTMLButtonElement>(null);
  const { user, dadosUsuario } = useAuth();

  const nomeCompleto =
    (dadosUsuario?.nome as string | undefined) ?? user?.displayName ?? "";
  const primeiroNome = nomeCompleto.trim().split(/\s+/)[0] ?? "";

  return (
    <div className="animate-fade-up relative min-h-dvh bg-page md:min-h-full">
      {/* Gradiente radial sutil no topo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(60%_100%_at_50%_0%,rgba(74,144,217,0.06),transparent)]"
      />

      {/* Chrome mobile (drawer + hambúrguer) */}
      <div className="md:hidden">
        <HomeHeader
          aberto={menuAberto}
          onAbrirMenu={() => setMenuAberto(true)}
          menuButtonRef={botaoMenuRef}
        />
        <SideDrawer
          aberto={menuAberto}
          onFechar={() => setMenuAberto(false)}
          retornoFocoRef={botaoMenuRef}
        />
      </div>

      <main className="relative mx-auto w-full max-w-[1200px] flex-1 px-4 pb-16 pt-24 md:px-8 md:py-10">
        {/* Mobile: card de boas-vindas centralizado */}
        <div className="flex min-h-[calc(100dvh-10rem)] items-center justify-center md:hidden">
          <CardBoasVindas />
        </div>

        {/* Desktop/tablet: boas-vindas + atalhos */}
        <section className="hidden md:block" aria-label="Boas-vindas">
          {primeiroNome && (
            <p className="text-sm font-semibold text-brand">
              {saudacao()}, {primeiroNome}
            </p>
          )}
          <h1 className="mt-1 text-[32px] font-bold tracking-tight text-ink">
            Seja bem-vindo!
          </h1>
          <p className="mt-2 text-[15px] text-ink-soft">
            Use o menu lateral para acessar as opções.
          </p>

          <div className="mt-10 grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-5">
            {ATALHOS.map(({ to, titulo, descricao, Icon }) => (
              <Link
                key={to}
                to={to}
                className="group flex items-center gap-4 rounded-3xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_rgba(16,24,40,0.06)] transition-[transform,box-shadow] duration-(--dur-fast) ease-(--ease-out) hover:-translate-y-0.5 hover:shadow-[0_2px_4px_rgba(16,24,40,0.05),0_16px_40px_rgba(16,24,40,0.10)] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35"
              >
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-tint text-brand transition-transform duration-(--dur-fast) group-hover:scale-105">
                  <Icon size={22} strokeWidth={1.75} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-bold text-ink">
                    {titulo}
                  </span>
                  <span className="mt-0.5 block truncate text-[13px] text-ink-soft">
                    {descricao}
                  </span>
                </span>
                <ArrowRight
                  size={18}
                  className="shrink-0 text-ink-faint transition-transform duration-(--dur-fast) group-hover:translate-x-0.5 group-hover:text-brand"
                />
              </Link>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
