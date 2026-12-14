import { useRef, useState } from "react";
import HomeHeader from "../components/home/HomeHeader";
import SideDrawer from "../components/home/SideDrawer";
import { useAuth } from "../hooks/useAuth";
import { usePageMeta } from "../hooks/usePageMeta";

function saudacao(): string {
  const h = new Date().getHours();
  if (h < 12) return "Bom dia";
  if (h < 18) return "Boa tarde";
  return "Boa noite";
}

function dataPorExtenso(): string {
  return new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());
}

export default function Home() {
  usePageMeta("Início");
  const [menuAberto, setMenuAberto] = useState(false);
  const [perfilAberto, setPerfilAberto] = useState(false);
  const botaoMenuRef = useRef<HTMLButtonElement>(null);
  const { user, dadosUsuario } = useAuth();

  const nomeCompleto =
    (dadosUsuario?.nome as string | undefined) ?? user?.displayName ?? "";
  const primeiroNome = nomeCompleto.trim().split(/\s+/)[0] ?? "";

  return (
    <div className="animate-fade-up relative min-h-dvh bg-page">
      {/* Gradiente radial sutil no topo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(60%_100%_at_50%_0%,rgba(74,144,217,0.06),transparent)]"
      />

      <HomeHeader
        aberto={menuAberto}
        onAbrirMenu={() => {
          setMenuAberto(true);
          setPerfilAberto(false);
        }}
        menuButtonRef={botaoMenuRef}
        perfilAberto={perfilAberto}
        onAlternarPerfil={() => {
          setPerfilAberto((v) => !v);
          setMenuAberto(false);
        }}
        onFecharPerfil={() => setPerfilAberto(false)}
      />
      <SideDrawer
        aberto={menuAberto}
        onFechar={() => setMenuAberto(false)}
        retornoFocoRef={botaoMenuRef}
      />

      <main className="relative mx-auto w-full max-w-[1200px] px-4 pb-16 pt-24 sm:px-8 sm:pt-28 lg:px-12 lg:py-14">
        <section
          aria-label="Boas-vindas"
          className="rounded-[32px] bg-[linear-gradient(120deg,rgba(234,242,251,0.9),rgba(255,255,255,0.4)_60%,rgba(255,255,255,0))] px-6 py-10 sm:px-10 sm:py-14"
        >
          <div>
            <p
              className="animate-fade-up text-sm font-semibold capitalize text-brand"
              style={{ animationDelay: "60ms" }}
            >
              {saudacao()} · {dataPorExtenso()}
            </p>
            <h1
              className="animate-fade-up mt-3 text-[clamp(1.75rem,1.2rem+2.5vw,3rem)] font-bold leading-[1.1] tracking-[-0.02em] text-ink"
              style={{ animationDelay: "120ms" }}
            >
              Seja bem-vindo{primeiroNome ? `, ${primeiroNome}` : ""}!
            </h1>
            <p
              className="animate-fade-up mt-4 max-w-[60ch] text-[clamp(1rem,0.9rem+0.5vw,1.25rem)] leading-relaxed text-ink-soft"
              style={{ animationDelay: "180ms" }}
            >
              Gerencie o arranjo de oradores e os temas de discursos da
              congregação em um só lugar.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
