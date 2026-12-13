import { useState } from "react";
import { Share2, Users, Video } from "lucide-react";
import { useToast } from "../Toast";

// Link da reunião — configurável via variável de ambiente VITE_LINK_REUNIAO_ZOOM.
const LINK_REUNIAO_ZOOM =
  (import.meta.env.VITE_LINK_REUNIAO_ZOOM as string | undefined)?.trim() ?? "";

export default function CardAcoesRapidas() {
  const { toast } = useToast();
  const [compartilhando, setCompartilhando] = useState(false);

  const compartilhar = async () => {
    if (!LINK_REUNIAO_ZOOM) {
      toast("info", "Link da reunião indisponível no momento.");
      return;
    }
    setCompartilhando(true);
    try {
      if (navigator.share) {
        await navigator.share({
          title: "Reunião",
          url: LINK_REUNIAO_ZOOM,
        });
      } else {
        await navigator.clipboard.writeText(LINK_REUNIAO_ZOOM);
        toast("success", "Link copiado");
      }
    } catch {
      // usuário cancelou o compartilhamento
    } finally {
      setCompartilhando(false);
    }
  };

  const botaoBase =
    "flex h-14 w-full items-center justify-center gap-2.5 rounded-full text-[15px] font-bold text-white transition-all duration-200 ease-smooth focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 active:scale-[0.98]";

  return (
    <section
      aria-label="Ações rápidas"
      className="animate-card-in rounded-[24px] bg-white p-6 shadow-sm"
    >
      <div className="flex flex-col gap-3">
        <button
          type="button"
          className={`${botaoBase} bg-brand-light hover:bg-blue-500 focus-visible:ring-brand-light/50`}
        >
          <Users size={20} />
          Saída de Campo
        </button>
        <a
          href={LINK_REUNIAO_ZOOM || undefined}
          target="_blank"
          rel="noopener noreferrer"
          aria-disabled={!LINK_REUNIAO_ZOOM}
          onClick={(e) => {
            if (!LINK_REUNIAO_ZOOM) e.preventDefault();
          }}
          className={`${botaoBase} bg-brand-vivid hover:bg-blue-500 focus-visible:ring-brand-vivid/50 ${
            !LINK_REUNIAO_ZOOM ? "pointer-events-none opacity-60" : ""
          }`}
        >
          <Video size={20} />
          Entrar na Reunião (Zoom)
        </a>
      </div>

      <div className="mt-5 text-center">
        <button
          type="button"
          onClick={() => void compartilhar()}
          disabled={compartilhando}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-brand transition-all duration-200 ease-smooth hover:text-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-active/40 disabled:opacity-60"
        >
          <Share2 size={15} />
          Compartilhar link da Reunião
        </button>
      </div>
    </section>
  );
}
