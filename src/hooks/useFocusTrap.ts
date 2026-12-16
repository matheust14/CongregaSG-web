import { useEffect, type RefObject } from "react";

const SELETOR_FOCAVEIS =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Prende o foco dentro do diálogo enquanto ele estiver montado:
 * - Tab/Shift+Tab ciclam apenas entre os elementos focáveis do sheet;
 * - Escape chama onFechar;
 * - Ao abrir, foca o elemento marcado com [data-autofocus] (ou o primeiro
 *   focável); ao fechar, devolve o foco ao elemento que abriu o sheet.
 */
export function useFocusTrap(
  ref: RefObject<HTMLElement | null>,
  ativo: boolean,
  onFechar?: () => void,
) {
  useEffect(() => {
    if (!ativo) return;
    const container = ref.current;
    if (!container) return;

    const anterior = document.activeElement as HTMLElement | null;

    const focaveis = () =>
      Array.from(container.querySelectorAll<HTMLElement>(SELETOR_FOCAVEIS)).filter(
        (el) => el.offsetParent !== null || el === document.activeElement,
      );

    // Foco inicial: data-autofocus > primeiro focável > próprio container
    const alvo =
      container.querySelector<HTMLElement>("[data-autofocus]") ??
      focaveis()[0] ??
      container;
    alvo.focus({ preventScroll: true });

    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onFechar?.();
        return;
      }
      if (e.key !== "Tab") return;

      const itens = focaveis();
      if (itens.length === 0) {
        e.preventDefault();
        return;
      }
      const primeiro = itens[0];
      const ultimo = itens[itens.length - 1];
      const atual = document.activeElement as HTMLElement | null;

      if (e.shiftKey) {
        if (atual === primeiro || !container.contains(atual)) {
          e.preventDefault();
          ultimo.focus();
        }
      } else if (atual === ultimo || !container.contains(atual)) {
        e.preventDefault();
        primeiro.focus();
      }
    };

    container.addEventListener("keydown", aoTeclar);
    return () => {
      container.removeEventListener("keydown", aoTeclar);
      anterior?.focus?.({ preventScroll: true });
    };
  }, [ativo, ref, onFechar]);
}
