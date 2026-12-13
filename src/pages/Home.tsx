import { useState } from "react";
import { useDesignacoes } from "../hooks/useDesignacoes";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "../components/Toast";
import HomeHeader from "../components/home/HomeHeader";
import SideDrawer from "../components/home/SideDrawer";
import BottomNav from "../components/home/BottomNav";
import CardDesignacoes from "../components/home/CardDesignacoes";
import CardBoasVindas from "../components/home/CardBoasVindas";
import CardAcoesRapidas from "../components/home/CardAcoesRapidas";
import DesignacaoDetalhe from "../components/home/DesignacaoDetalhe";
import type { Designacao } from "../types/designacao";

function linkReuniaoDe(dados: Record<string, unknown> | null): string | null {
  if (!dados) return null;
  const candidatos = [
    dados.linkReuniao,
    dados.linkReuniaoZoom,
    dados.zoomLink,
    dados.reuniaoLink,
    dados.urlReuniao,
  ];
  for (const c of candidatos) {
    if (typeof c === "string" && c.trim()) return c.trim();
  }
  return null;
}

export default function Home() {
  const { dadosUsuario } = useAuth();
  const { toast } = useToast();
  const [menuAberto, setMenuAberto] = useState(false);
  const [detalhe, setDetalhe] = useState<Designacao | null>(null);
  const [respondendo, setRespondendo] = useState(false);

  const publicadorId =
    typeof dadosUsuario?.publicadorId === "string" &&
    dadosUsuario.publicadorId.trim()
      ? dadosUsuario.publicadorId.trim()
      : undefined;

  const { designacoes, carregando, erro, pendentes, responder, tentarNovamente } =
    useDesignacoes(publicadorId);

  const linkReuniao = linkReuniaoDe(dadosUsuario);

  const handleResponder = async (status: "aceito" | "recusado") => {
    if (!detalhe) return;
    setRespondendo(true);
    try {
      await responder(detalhe.id, status);
      toast(
        "success",
        status === "aceito"
          ? "Designação aceita com sucesso."
          : "Designação recusada.",
      );
      setDetalhe(null);
    } catch (e) {
      console.error("Erro ao responder designação:", e);
      toast("error", "Não foi possível registrar sua resposta. Tente novamente.");
    } finally {
      setRespondendo(false);
    }
  };

  return (
    <div className="min-h-dvh bg-page">
      <HomeHeader onAbrirMenu={() => setMenuAberto(true)} />
      <SideDrawer aberto={menuAberto} onFechar={() => setMenuAberto(false)} />

      <main className="mx-auto flex w-full max-w-md flex-col gap-5 px-4 pb-24 pt-20">
        <CardDesignacoes
          designacoes={designacoes}
          carregando={carregando}
          erro={erro}
          onTentarNovamente={tentarNovamente}
          onAbrirDetalhe={setDetalhe}
        />
        <CardBoasVindas />
        <CardAcoesRapidas linkReuniao={linkReuniao} />
      </main>

      <BottomNav designacoesPendentes={pendentes} />

      <DesignacaoDetalhe
        designacao={detalhe}
        respondendo={respondendo}
        onFechar={() => setDetalhe(null)}
        onResponder={(s) => void handleResponder(s)}
      />
    </div>
  );
}
