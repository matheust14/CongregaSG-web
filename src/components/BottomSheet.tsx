import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useFocusTrap } from "../hooks/useFocusTrap";

interface BottomSheetProps {
  aberto: boolean;
  onFechar: () => void;
  /** Rótulo acessível do diálogo (aria-label). */
  rotulo: string;
  role?: "dialog" | "alertdialog";
  className?: string;
  children: ReactNode;
}

const EASE = "cubic-bezier(0.32, 0.72, 0, 1)";

function duracaoMs(): number {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 300;
}

/**
 * Modal em formato de bottom sheet: painel ancorado na base da tela,
 * subindo de baixo para cima, com overlay em fade e trava de scroll.
 */
export default function BottomSheet({
  aberto,
  onFechar,
  rotulo,
  role = "dialog",
  className = "",
  children,
}: BottomSheetProps) {
  const [montado, setMontado] = useState(aberto);
  const [visivel, setVisivel] = useState(false);
  const painelRef = useRef<HTMLDivElement>(null);
  const dur = duracaoMs();

  // Navegação por teclado: Tab cicla nos botões/campos do sheet,
  // Enter aciona o elemento focado, Esc fecha.
  useFocusTrap(painelRef, montado, onFechar);

  // Entrada/saída animadas: monta fora da tela e desliza para dentro;
  // ao fechar, desliza para fora antes de desmontar.
  useEffect(() => {
    if (aberto) {
      setMontado(true);
      const raf = requestAnimationFrame(() =>
        requestAnimationFrame(() => setVisivel(true)),
      );
      return () => cancelAnimationFrame(raf);
    }
    if (!montado) return;
    setVisivel(false);
    const t = window.setTimeout(() => {
      setMontado(false);
      setVisivel(false);
    }, duracaoMs());
    return () => window.clearTimeout(t);
  }, [aberto, montado]);

  // Trava o scroll da página enquanto o sheet está montado
  useEffect(() => {
    if (!montado) return;
    const anterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = anterior;
    };
  }, [montado]);

  if (!montado) return null;

  // Portal para o body: garante position:fixed relativo à viewport mesmo
  // quando o modal é renderizado dentro de header/menu com backdrop-filter,
  // transform ou overflow.
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <div
        aria-hidden="true"
        onClick={onFechar}
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
        style={{
          opacity: visivel ? 1 : 0,
          transition: `opacity ${dur}ms ease-out`,
        }}
      />
      <div
        ref={painelRef}
        role={role}
        aria-modal="true"
        aria-label={rotulo}
        tabIndex={-1}
        className={`relative flex h-[85vh] w-full flex-col overflow-hidden rounded-t-[28px] bg-white shadow-2xl will-change-transform supports-[height:85dvh]:h-[85dvh] max-h-[calc(100vh-48px)] supports-[height:85dvh]:max-h-[calc(100dvh-48px)] focus:outline-none ${className}`}
        style={{
          transform: visivel
            ? "translateY(0) scale(1)"
            : "translateY(102%) scale(0.985)",
          opacity: visivel ? 1 : 0,
          transition: `transform ${dur}ms ${EASE}, opacity ${dur}ms ease-out`,
        }}
      >
        <div
          aria-hidden="true"
          className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-slate-300/80"
        />
        {children}
        <div
          aria-hidden="true"
          className="shrink-0"
          style={{ height: "env(safe-area-inset-bottom)" }}
        />
      </div>
    </div>,
    document.body,
  );
}
