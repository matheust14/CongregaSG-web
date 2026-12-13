import { useState } from "react";
import HomeHeader from "../components/home/HomeHeader";
import SideDrawer from "../components/home/SideDrawer";
import CardBoasVindas from "../components/home/CardBoasVindas";
import CardAcoesRapidas from "../components/home/CardAcoesRapidas";

export default function Home() {
  const [menuAberto, setMenuAberto] = useState(false);

  return (
    <div className="relative min-h-dvh bg-page">
      {/* Gradiente radial sutil no topo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(60%_100%_at_50%_0%,rgba(74,144,217,0.06),transparent)]"
      />

      <HomeHeader onAbrirMenu={() => setMenuAberto(true)} />
      <SideDrawer aberto={menuAberto} onFechar={() => setMenuAberto(false)} />

      <main className="relative mx-auto flex w-full max-w-[520px] flex-col gap-5 px-4 pb-16 pt-24">
        <CardBoasVindas />
        <CardAcoesRapidas />
      </main>
    </div>
  );
}
