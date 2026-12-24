import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type RefObject,
} from "react";
import { useNavigate } from "react-router-dom";
import { LogOut, Settings } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../Toast";
import ConfirmDialog from "../ConfirmDialog";

interface ProfileMenuProps {
  aberto: boolean;
  onFechar: () => void;
  botaoRef: RefObject<HTMLButtonElement | null>;
}

export default function ProfileMenu({
  aberto,
  onFechar,
  botaoRef,
}: ProfileMenuProps) {
  const { user, dadosUsuario, loading, logout } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [confirmarSair, setConfirmarSair] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  const nome =
    (dadosUsuario?.nome as string | undefined) ??
    user?.displayName ??
    user?.email ??
    "";
  const email =
    (dadosUsuario?.email as string | undefined) ?? user?.email ?? "";
  const fotoUrl =
    user?.photoURL ?? (dadosUsuario?.fotoUrl as string | undefined) ?? null;
  const inicial = nome.trim().charAt(0).toUpperCase() || "?";

  // Fecha ao clicar fora
  useEffect(() => {
    if (!aberto) return;
    const aoClicar = (e: MouseEvent) => {
      const alvo = e.target as Node;
      if (
        cardRef.current &&
        !cardRef.current.contains(alvo) &&
        !botaoRef.current?.contains(alvo)
      ) {
        onFechar();
      }
    };
    document.addEventListener("mousedown", aoClicar);
    return () => document.removeEventListener("mousedown", aoClicar);
  }, [aberto, onFechar, botaoRef]);

  // ESC fecha e devolve o foco ao botão
  useEffect(() => {
    if (!aberto) return;
    const aoTeclar = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") {
        onFechar();
        botaoRef.current?.focus();
      }
    };
    document.addEventListener("keydown", aoTeclar);
    return () => document.removeEventListener("keydown", aoTeclar);
  }, [aberto, onFechar, botaoRef]);

  // Setas ↑/↓ navegam entre os itens do menu
  const aoNavegar = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    const itens = cardRef.current?.querySelectorAll<HTMLElement>(
      '[role="menuitem"]',
    );
    if (!itens || itens.length === 0) return;
    e.preventDefault();
    const atual = Array.from(itens).indexOf(
      document.activeElement as HTMLElement,
    );
    const proximo =
      e.key === "ArrowDown"
        ? (atual + 1) % itens.length
        : (atual - 1 + itens.length) % itens.length;
    itens[proximo]?.focus();
  };

  const irPara = (rota: string) => {
    onFechar();
    navigate(rota);
  };

  const handleSair = async () => {
    setConfirmarSair(false);
    onFechar();
    await logout();
    toast("info", "Sessão encerrada.");
    navigate("/login");
  };

  return (
    <>
      {aberto && (
        <div
          ref={cardRef}
          role="menu"
          aria-label="Menu do perfil"
          onKeyDown={aoNavegar}
          className="animate-dropdown-in absolute right-3 top-[calc(100%+8px)] z-40 w-[280px] max-w-[calc(100vw-24px)] rounded-2xl border border-line bg-white p-3 shadow-[0_8px_30px_rgba(16,24,40,0.12)]"
        >
          {/* Cabeçalho do perfil */}
          <div className="flex items-center gap-3 px-1 pb-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[linear-gradient(135deg,#3B9BE8,#1E6FC0)] text-base font-semibold text-white">
              {loading ? (
                <span className="h-full w-full animate-pulse bg-white/30" />
              ) : fotoUrl ? (
                <img src={fotoUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                inicial
              )}
            </span>
            <div className="min-w-0 flex-1">
              <p className="break-words text-[15px] font-bold leading-snug text-ink">
                {nome}
              </p>
              <p className="break-words text-xs leading-snug text-ink-soft">
                {email}
              </p>
            </div>
          </div>

          <div className="border-t border-line" />

          <button
            type="button"
            role="menuitem"
            onClick={() => irPara("/configuracoes")}
            className="mt-1 flex min-h-11 w-full items-center gap-3 rounded-[12px] px-3 text-sm font-semibold text-ink-body transition-colors duration-(--dur-fast) hover:bg-brand hover:text-white focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35"
          >
            <Settings size={17} className="shrink-0 text-ink-soft" />
            Configurações
          </button>

          <div className="my-1 border-t border-line" />

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onFechar();
              setConfirmarSair(true);
            }}
            className="flex min-h-11 w-full items-center gap-3 rounded-[12px] px-3 text-sm font-semibold text-danger transition-colors duration-(--dur-fast) hover:bg-danger hover:text-white focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-danger/35"
          >
            <LogOut size={17} className="shrink-0" />
            Sair
          </button>
        </div>
      )}

      <ConfirmDialog
        aberto={confirmarSair}
        titulo="Deseja realmente sair?"
        mensagem="Sua sessão será encerrada neste dispositivo."
        textoConfirmar="Sair"
        onConfirmar={() => void handleSair()}
        onCancelar={() => setConfirmarSair(false)}
      />
    </>
  );
}
