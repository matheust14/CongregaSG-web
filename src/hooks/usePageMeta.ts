import { useEffect } from "react";

const TITULO_BASE = "Congregação Sul Guará";

/**
 * Metadados de página por tela: document.title, rolagem ao topo
 * e foco no título (h1) para acessibilidade.
 */
export function usePageMeta(titulo: string) {
  useEffect(() => {
    document.title = `${titulo} · ${TITULO_BASE}`;
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });

    const h1 = document.querySelector("h1");
    if (h1 instanceof HTMLElement) {
      h1.tabIndex = -1;
      h1.focus({ preventScroll: true });
    }
    return () => {
      document.title = TITULO_BASE;
    };
  }, [titulo]);
}
