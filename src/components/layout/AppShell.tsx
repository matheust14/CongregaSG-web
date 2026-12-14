import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useMediaQuery } from "../../hooks/useMediaQuery";
import AppSidebar from "./AppSidebar";
import AppHeader from "./AppHeader";

/**
 * Casca responsiva do app:
 * - Mobile (<768px): apenas o conteúdo (cada tela tem seu próprio chrome).
 * - Tablet (768–1199px): sidebar recolhida por padrão, expande com hover/clique.
 * - Desktop (>=1200px): sidebar fixa expandida de 272px.
 */
export default function AppShell({ children }: { children: ReactNode }) {
  const ehDesktop = useMediaQuery("(min-width: 1200px)");
  // Tablet inicia recolhida; desktop sempre expandida (recolhida é ignorada)
  const [recolhida, setRecolhida] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(min-width: 768px) and (max-width: 1199.98px)")
        .matches,
  );

  const alternar = useCallback(() => setRecolhida((v) => !v), []);

  // Atalho "[" para recolher/expandir (tablet/desktop)
  useEffect(() => {
    const aoTeclar = (e: KeyboardEvent) => {
      if (
        e.key !== "[" ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.repeat
      ) {
        return;
      }
      const alvo = e.target as HTMLElement | null;
      if (
        alvo &&
        (alvo.tagName === "INPUT" ||
          alvo.tagName === "TEXTAREA" ||
          alvo.isContentEditable)
      ) {
        return;
      }
      if (window.matchMedia("(min-width: 768px)").matches) {
        alternar();
      }
    };
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, [alternar]);

  // No desktop a sidebar é sempre expandida
  const sidebarRecolhida = !ehDesktop && recolhida;

  return (
    <div className="bg-page md:flex md:h-dvh md:overflow-hidden">
      <AppSidebar
        recolhida={sidebarRecolhida}
        ehDesktop={ehDesktop}
        onAlternar={alternar}
      />
      <div className="flex min-w-0 flex-1 flex-col md:h-dvh md:overflow-hidden">
        <AppHeader
          mostrarToggle={!ehDesktop}
          recolhida={sidebarRecolhida}
          onAlternar={alternar}
        />
        <main className="flex-1 md:overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}
