import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { X } from "lucide-react";

export type ToastKind = "success" | "error" | "info";

interface ToastAction {
  label: string;
  onClick: () => void;
}

interface ToastItem {
  id: number;
  kind: ToastKind;
  message: string;
  action?: ToastAction;
  saindo?: boolean;
}

interface ToastContextValue {
  toast: (kind: ToastKind, message: string, opts?: { action?: ToastAction }) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const KIND_STYLES: Record<ToastKind, string> = {
  success: "border-emerald-200 bg-emerald-50/95 text-emerald-800",
  error: "border-red-200 bg-red-50/95 text-red-700",
  info: "border-blue-200 bg-blue-50/95 text-blue-800",
};

const DURACAO_MS = 3500;
const DURACAO_COM_ACAO_MS = 5000;

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast deve ser usado dentro de ToastProvider");
  return ctx;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(0);

  const fechar = useCallback((id: number) => {
    // Fase 1: marca como saindo (fade); fase 2: remove do DOM
    setToasts((prev) =>
      prev.map((t) => (t.id === id ? { ...t, saindo: true } : t)),
    );
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 160);
  }, []);

  const toast = useCallback(
    (kind: ToastKind, message: string, opts?: { action?: ToastAction }) => {
      const id = ++nextId.current;
      const duracao = opts?.action ? DURACAO_COM_ACAO_MS : DURACAO_MS;
      setToasts((prev) => [...prev.slice(-2), { id, kind, message, action: opts?.action }]);
      window.setTimeout(() => fechar(id), duracao);
    },
    [fechar],
  );

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col items-center gap-2 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:items-end"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto flex w-full max-w-sm items-center gap-2 rounded-2xl border px-4 py-3 text-sm font-medium shadow-lg backdrop-blur ${KIND_STYLES[t.kind]} ${
              t.saindo
                ? "opacity-0 transition-[opacity,transform] duration-150 ease-in"
                : "animate-toast-in"
            }`}
          >
            <p className="flex-1">{t.message}</p>
            {t.action && (
              <button
                type="button"
                onClick={() => {
                  t.action!.onClick();
                  fechar(t.id);
                }}
                className="shrink-0 rounded-lg px-2 py-1 text-sm font-bold underline-offset-2 transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current/40"
              >
                {t.action.label}
              </button>
            )}
            <button
              type="button"
              onClick={() => fechar(t.id)}
              aria-label="Fechar aviso"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors hover:bg-black/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current/40"
            >
              <X size={14} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
