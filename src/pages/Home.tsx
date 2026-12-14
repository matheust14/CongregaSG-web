import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, FileText } from "lucide-react";
import HomeHeader from "../components/home/HomeHeader";
import SideDrawer from "../components/home/SideDrawer";
import { useAuth } from "../hooks/useAuth";
import { usePageMeta } from "../hooks/usePageMeta";
import { assinarTemas } from "../services/temasService";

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

interface Estatisticas {
  total: number;
  disponiveis: number;
  bloqueados: number;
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
  const [perfilAberto, setPerfilAberto] = useState(false);
  const botaoMenuRef = useRef<HTMLButtonElement>(null);
  const { user, dadosUsuario } = useAuth();

  const [stats, setStats] = useState<Estatisticas | null>(null);
  const [erroStats, setErroStats] = useState(false);

  useEffect(() => {
    const unsub = assinarTemas(
      (temas) =>
        setStats({
          total: temas.length,
          disponiveis: temas.filter((t) => !t.bloqueado).length,
          bloqueados: temas.filter((t) => t.bloqueado).length,
        }),
      () => setErroStats(true),
    );
    return unsub;
  }, []);

  const nomeCompleto =
    (dadosUsuario?.nome as string | undefined) ?? user?.displayName ?? "";
  const primeiroNome = nomeCompleto.trim().split(/\s+/)[0] ?? "";

  const cartoesStats: { rotulo: string; valor: number | null }[] = [
    { rotulo: "Temas cadastrados", valor: stats?.total ?? null },
    { rotulo: "Disponíveis", valor: stats?.disponiveis ?? null },
    { rotulo: "Bloqueados", valor: stats?.bloqueados ?? null },
  ];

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
        {/* Hero */}
        <section
          aria-label="Boas-vindas"
          className="rounded-[32px] bg-[linear-gradient(120deg,rgba(234,242,251,0.9),rgba(255,255,255,0.4)_60%,rgba(255,255,255,0))] px-6 py-10 sm:px-10 sm:py-14"
        >
          <div className="grid gap-10 lg:grid-cols-[1.2fr_1fr] lg:items-center">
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

            {/* Resumo em números */}
            <div
              className="animate-fade-up grid grid-cols-3 gap-3 sm:gap-4"
              style={{ animationDelay: "240ms" }}
              aria-label="Resumo de temas"
            >
              {cartoesStats.map((c) => (
                <div
                  key={c.rotulo}
                  className="rounded-2xl border border-line bg-white/80 px-4 py-4 text-center shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_rgba(16,24,40,0.06)] backdrop-blur-sm"
                >
                  {c.valor === null ? (
                    erroStats ? (
                      <p className="text-2xl font-bold text-ink-faint">—</p>
                    ) : (
                      <div className="mx-auto h-8 w-10 animate-pulse rounded-lg bg-slate-200" />
                    )
                  ) : c.valor === 0 && stats !== null ? (
                    <p className="text-sm font-semibold text-ink-faint">
                      Nenhum tema ainda
                    </p>
                  ) : (
                    <p className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
                      {c.valor}
                    </p>
                  )}
                  <p className="mt-1 text-[11px] font-semibold uppercase tracking-wide text-ink-faint sm:text-xs">
                    {c.rotulo}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Acesso rápido */}
        <section className="mt-12" aria-labelledby="atalhos-titulo">
          <h2
            id="atalhos-titulo"
            className="animate-fade-up text-lg font-bold tracking-tight text-ink"
            style={{ animationDelay: "200ms" }}
          >
            Acesso rápido
          </h2>
          <div className="mt-5 grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-5">
            {ATALHOS.map(({ to, titulo, descricao, Icon }, i) => (
              <Link
                key={to}
                to={to}
                className="animate-fade-up group flex items-center gap-4 rounded-3xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_rgba(16,24,40,0.06)] transition-[transform,box-shadow,border-color] duration-(--dur-fast) ease-(--ease-out) hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-[0_2px_4px_rgba(16,24,40,0.05),0_16px_40px_rgba(16,24,40,0.10)] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35"
                style={{ animationDelay: `${280 + i * 60}ms` }}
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
                  className="shrink-0 text-ink-faint transition-transform duration-(--dur-fast) group-hover:translate-x-1 group-hover:text-brand"
                />
              </Link>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
