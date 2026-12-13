import { useState } from "react";
import HomeHeader from "../components/home/HomeHeader";
import SideDrawer from "../components/home/SideDrawer";
import CardBoasVindas from "../components/home/CardBoasVindas";
import CardAcoesRapidas from "../components/home/CardAcoesRapidas";

export default function Home() {
  const [menuAberto, setMenuAberto] = useState(false);

  return (
    <div className="min-h-dvh bg-page">
      <HomeHeader onAbrirMenu={() => setMenuAberto(true)} />
      <SideDrawer aberto={menuAberto} onFechar={() => setMenuAberto(false)} />

      <main className="mx-auto flex w-full max-w-md flex-col gap-5 px-4 pb-10 pt-20">
        <CardBoasVindas />
        <CardAcoesRapidas />
      </main>
    </div>
  );
}
