import { useEffect, useMemo, useState } from "react";
import { Search, SearchX, UserRound, X } from "lucide-react";
import BottomSheet from "../BottomSheet";
import { normalizarTexto } from "../../utils/normalizarTexto";
import type { Publicador } from "../../types/publicador";

interface ModalPublicadoresProps {
  aberto: boolean;
  publicadores: Publicador[];
  onSelecionar: (p: Publicador) => void;
  onFechar: () => void;
}

export default function ModalPublicadores({
  aberto,
  publicadores,
  onSelecionar,
  onFechar,
}: ModalPublicadoresProps) {
  const [busca, setBusca] = useState("");

  useEffect(() => {
    if (aberto) setBusca("");
  }, [aberto]);

  useEffect(() => {
    if (!aberto) return;
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === "Escape") onFechar();
    };
    document.addEventListener("keydown", aoTeclar);
    return () => document.removeEventListener("keydown", aoTeclar);
  }, [aberto, onFechar]);

  const filtrados = useMemo(() => {
    const termo = normalizarTexto(busca.trim());
    if (!termo) return publicadores;
    return publicadores.filter((p) => normalizarTexto(p.nome).includes(termo));
  }, [publicadores, busca]);

  return (
    <BottomSheet
      aberto={aberto}
      onFechar={onFechar}
      rotulo="Selecionar irmão"
      className="max-w-[560px] p-5"
    >
        <div className="mb-4 flex shrink-0 items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold tracking-tight text-ink">
              Selecionar irmão
            </h2>
            <p className="mt-0.5 text-sm text-ink-soft">
              Apenas anciãos e servos ministeriais elegíveis.
            </p>
          </div>
          <button
            type="button"
            onClick={onFechar}
            aria-label="Fechar"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-ink-faint transition-colors hover:bg-slate-200 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35"
          >
            <X size={20} />
          </button>
        </div>

        <div className="relative mb-3 shrink-0">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por nome..."
            aria-label="Buscar publicador"
            autoFocus
            className="h-11 w-full rounded-2xl border border-slate-200 bg-slate-50 pl-11 pr-4 text-sm text-ink placeholder:text-slate-400 transition-[border-color,background-color,box-shadow] duration-200 focus:border-brand focus:bg-white focus:outline-none focus:ring-4 focus:ring-brand/10"
          />
        </div>

        <ul className="min-h-0 flex-1 overflow-y-auto">
          {filtrados.length === 0 ? (
            <li className="flex min-h-full flex-col items-center justify-center px-6 py-10 text-center">
              <SearchX size={32} className="mb-2 text-slate-300" />
              <p className="text-sm font-semibold text-ink">
                Nenhum publicador encontrado
              </p>
              <p className="mt-1 text-xs text-ink-soft">
                {busca.trim()
                  ? "Tente outro termo de busca."
                  : "Não há irmãos elegíveis no momento."}
              </p>
            </li>
          ) : (
            filtrados.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => {
                    onSelecionar(p);
                    onFechar();
                  }}
                  className="flex min-h-12 w-full items-center gap-3 rounded-2xl px-3 text-left text-[15px] font-semibold text-ink-body transition-colors duration-(--dur-fast) hover:bg-brand hover:text-white focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-tint text-brand">
                    <UserRound size={17} strokeWidth={1.75} />
                  </span>
                  <span className="min-w-0 flex-1 truncate">{p.nome}</span>
                </button>
              </li>
            ))
          )}
        </ul>
    </BottomSheet>
  );
}
