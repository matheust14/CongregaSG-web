import { useState } from "react";
import { Share2, Users, Video } from "lucide-react";
import { useToast } from "../Toast";

// Link da reunião — configurável via variável de ambiente VITE_LINK_REUNIAO_ZOOM.
const LINK_REUNIAO_ZOOM =
  (import.meta.env.VITE_LINK_REUNIAO_ZOOM as string | undefined)?.trim() ?? "";

const botaoBase =
  "flex h-14 w-full items-center justify-center gap-2.5 rounded-full text-[15px] font-semibold text-white transition-all duration-200 ease-out hover:-translate-y-px hover:brightness-105 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35 focus-visible:ring-offset-2 active:scale-[0.98]";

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

  const temLink = LINK_REUNIAO_ZOOM.length > 0;

  return (
    <section
      aria-label="Ações rápidas"
      className="animate-card-in rounded-[24px] border border-line bg-white p-6 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_rgba(16,24,40,0.06)]"
    >
      <div className="flex flex-col gap-3">
        <button
          type="button"
          className={`${botaoBase} bg-gradient-to-b from-field-a to-field-b shadow-[0_6px_16px_rgba(74,144,217,0.28)]`}
        >
          <Users size={20} />
          Saída de Campo
        </button>
        <a
          href={temLink ? LINK_REUNIAO_ZOOM : undefined}
          target="_blank"
          rel="noopener noreferrer"
          aria-disabled={!temLink}
          onClick={(e) => {
            if (!temLink) e.preventDefault();
          }}
          className={`${botaoBase} bg-gradient-to-b from-zoom-a to-zoom-b shadow-[0_6px_16px_rgba(91,147,247,0.28)] ${
            temLink ? "" : "cursor-not-allowed opacity-55 shadow-none hover:translate-y-0 hover:brightness-100"
          }`}
        >
          <Video size={20} />
          Entrar na Reunião (Zoom)
        </a>
      </div>

      <div className="mt-4 text-center">
        <button
          type="button"
          onClick={() => void compartilhar()}
          disabled={compartilhando}
          className="-mx-3 inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-brand transition-colors duration-200 ease-out hover:bg-brand-tint focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35 disabled:opacity-60"
        >
          <Share2 size={15} />
          Compartilhar link da Reunião
        </button>
      </div>
    </section>
  );
}
