import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  CheckCircle2,
  Info,
  Lock,
  LockOpen,
  X,
  XCircle,
  type LucideIcon,
} from "lucide-react";

export type ToastKind = "success" | "error" | "info" | "warning";
export type ToastIcone = "lock" | "unlock";

interface ToastAction {
  label: string;
  onClick: () => void;
}

interface ToastItem {
  id: number;
  kind: ToastKind;
  message: string;
  action?: ToastAction;
  icone?: ToastIcone;
  saindo?: boolean;
}

interface ToastContextValue {
  toast: (
    kind: ToastKind,
    message: string,
    opts?: { action?: ToastAction; icone?: ToastIcone },
  ) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

interface KindUI {
  barra: string;
  borda: string;
  circulo: string;
  Icone: LucideIcon;
}

const KIND_UI: Record<ToastKind, KindUI> = {
  success: {
    barra: "bg-emerald-500",
    borda: "border-emerald-500",
    circulo: "bg-emerald-100 text-emerald-600",
    Icone: CheckCircle2,
  },
  warning: {
    barra: "bg-amber-500",
    borda: "border-amber-500",
    circulo: "bg-amber-100 text-amber-600",
    Icone: Lock,
  },
  error: {
    barra: "bg-red-500",
    borda: "border-red-500",
    circulo: "bg-red-100 text-red-600",
    Icone: XCircle,
  },
  info: {
    barra: "bg-blue-500",
    borda: "border-blue-500",
    circulo: "bg-blue-100 text-blue-600",
    Icone: Info,
  },
};

const DURACAO_MS = 5000;
const MAX_VISIVEIS = 3;

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast deve ser usado dentro de ToastProvider");
  return ctx;
}

function ToastCard({ item, onFechar }: { item: ToastItem; onFechar: () => void }) {
  const [progresso, setProgresso] = useState(1);
  const pausado = useRef(false);
  const restante = useRef(DURACAO_MS);
  const inicio = useRef(0);
  const onFecharRef = useRef(onFechar);
  onFecharRef.current = onFechar;

  useEffect(() => {
    inicio.current = Date.now();
    const iv = window.setInterval(() => {
      if (pausado.current) return;
      const p = Math.max(
        0,
        1 - (Date.now() - inicio.current) / restante.current,
      );
      setProgresso(p);
      if (p <= 0) {
        window.clearInterval(iv);
        onFecharRef.current();
      }
    }, 50);
    return () => window.clearInterval(iv);
  }, []);

  const pausar = () => {
    if (pausado.current) return;
    pausado.current = true;
    restante.current = Math.max(
      0,
      restante.current - (Date.now() - inicio.current),
    );
  };

  const retomar = () => {
    if (!pausado.current) return;
    pausado.current = false;
    inicio.current = Date.now();
  };

  const ui = KIND_UI[item.kind];
  const Icone =
    item.icone === "lock"
      ? Lock
      : item.icone === "unlock"
        ? LockOpen
        : ui.Icone;

  return (
    <div
      role="status"
      onMouseEnter={pausar}
      onMouseLeave={retomar}
      onTouchStart={pausar}
      onTouchEnd={retomar}
      className={`pointer-events-auto relative flex min-h-16 w-full items-center gap-3 overflow-hidden rounded-[18px] border border-slate-200/70 border-l-4 bg-white py-3 pl-4 pr-3 shadow-[0_16px_40px_rgba(16,24,40,0.18)] ${
        ui.borda
      } ${
        item.saindo
          ? "translate-y-2 opacity-0 transition-[opacity,transform] duration-200 ease-in"
          : "animate-toast-in"
      }`}
    >
      <span
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${ui.circulo}`}
      >
        <Icone size={20} strokeWidth={2} aria-hidden="true" />
      </span>
      <p className="min-w-0 flex-1 text-[15px] font-semibold leading-snug text-slate-800">
        {item.message}
      </p>
      {item.action && (
        <button
          type="button"
          onClick={() => {
            item.action!.onClick();
            onFechar();
          }}
          className="flex min-h-10 shrink-0 items-center rounded-full bg-red-500/10 px-3.5 text-sm font-bold text-[#E53935] transition-colors duration-(--dur-fast) hover:bg-[#E53935] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/40 active:scale-[0.97]"
        >
          {item.action.label}
        </button>
      )}
      <button
        type="button"
        onClick={onFechar}
        aria-label="Fechar aviso"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-200 hover:text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400/50"
      >
        <X size={18} />
      </button>
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-[3px] bg-slate-900/[0.06]"
      >
        <div
          className={`h-full ${ui.barra}`}
          style={{ width: `${progresso * 100}%` }}
        />
      </div>
    </div>
  );
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(0);

  const fechar = useCallback((id: number) => {
    // Fase 1: marca como saindo (desce + fade); fase 2: remove do DOM
    setToasts((prev) =>
      prev.map((t) => (t.id === id ? { ...t, saindo: true } : t)),
    );
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 200);
  }, []);

  const toast = useCallback(
    (
      kind: ToastKind,
      message: string,
      opts?: { action?: ToastAction; icone?: ToastIcone },
    ) => {
      const id = ++nextId.current;
      setToasts((prev) => [
        ...prev.slice(-(MAX_VISIVEIS - 1)),
        { id, kind, message, action: opts?.action, icone: opts?.icone },
      ]);
    },
    [],
  );

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-3 bottom-[calc(96px+env(safe-area-inset-bottom))] z-50 flex flex-col items-center gap-2.5 sm:inset-x-auto sm:left-1/2 sm:w-[460px] sm:-translate-x-1/2"
      >
        {toasts.map((t) => (
          <ToastCard key={t.id} item={t} onFechar={() => fechar(t.id)} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}
