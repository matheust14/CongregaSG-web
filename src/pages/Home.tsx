import { useRef, useState } from "react";
import HomeHeader from "../components/home/HomeHeader";
import SideDrawer from "../components/home/SideDrawer";
import CardBoasVindas from "../components/home/CardBoasVindas";
import { usePageMeta } from "../hooks/usePageMeta";

export default function Home() {
  usePageMeta("Início");
  const [menuAberto, setMenuAberto] = useState(false);
  const [perfilAberto, setPerfilAberto] = useState(false);
  const botaoMenuRef = useRef<HTMLButtonElement>(null);

  return (
    <div className="animate-fade-up relative flex min-h-dvh flex-col bg-page">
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

      <main className="relative mx-auto flex w-full max-w-[520px] flex-1 flex-col px-4 pb-16 pt-24">
        <div className="flex flex-1 items-center justify-center">
          <CardBoasVindas />
        </div>
      </main>
    </div>
  );
}
