import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Loader2, RefreshCw, XCircle } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { usePageMeta } from "../hooks/usePageMeta";
import {
  verificarBanco,
  type ResultadoEtapa,
} from "../utils/verificarBanco";

function ehAdmin(perfilId: unknown): boolean {
  if (!Array.isArray(perfilId)) return false;
  return perfilId.some((p) => String(p).toLowerCase().includes("admin"));
}

export default function DiagnosticoPage() {
  usePageMeta("Diagnóstico");
  const navigate = useNavigate();
  const { dadosUsuario } = useAuth();
  const [resultados, setResultados] = useState<ResultadoEtapa[] | null>(null);
  const [executando, setExecutando] = useState(false);

  const executar = useCallback(async () => {
    setExecutando(true);
    try {
      const r = await verificarBanco();
      setResultados(r);
      console.table(r);
    } finally {
      setExecutando(false);
    }
  }, []);

  useEffect(() => {
    if (ehAdmin(dadosUsuario?.perfilId)) void executar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dadosUsuario?.perfilId]);

  if (!ehAdmin(dadosUsuario?.perfilId)) {
    return (
      <div className="min-h-dvh bg-page md:min-h-full">
        <header className="fixed inset-x-0 top-0 z-30 border-b border-line bg-white/80 backdrop-blur-md md:hidden">
          <div className="relative mx-auto flex h-16 max-w-md items-center justify-center px-4">
            <button
              type="button"
              onClick={() => navigate("/")}
              aria-label="Voltar"
              className="absolute left-4 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-[14px] text-ink transition-[background-color,color,transform] duration-(--dur-fast) ease-(--ease-out) hover:bg-brand-tint hover:text-brand-hover focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35 active:scale-95"
            >
              <ArrowLeft size={20} strokeWidth={2} />
            </button>
            <h1 className="text-lg font-semibold tracking-tight text-ink focus:outline-none">
              Diagnóstico
            </h1>
          </div>
        </header>
        <main className="mx-auto flex min-h-dvh w-full md:min-h-0 max-w-md flex-col items-center justify-center gap-3 px-6 pt-16 text-center md:pt-10">
          <XCircle size={36} className="text-slate-300" />
          <p className="text-base font-bold text-ink">Acesso restrito</p>
          <p className="text-sm text-slate-500">
            Esta página é exclusiva para administradores.
          </p>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-page md:min-h-full">
      <header className="fixed inset-x-0 top-0 z-30 border-b border-line bg-white/80 backdrop-blur-md md:hidden">
        <div className="relative mx-auto flex h-16 max-w-md items-center justify-center px-4">
          <button
            type="button"
            onClick={() => navigate("/")}
            aria-label="Voltar"
            className="absolute left-4 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-[14px] text-ink transition-[background-color,color,transform] duration-(--dur-fast) ease-(--ease-out) hover:bg-brand-tint hover:text-brand-hover focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35 active:scale-95"
          >
            <ArrowLeft size={20} strokeWidth={2} />
          </button>
          <h1 className="text-lg font-semibold tracking-tight text-ink focus:outline-none">
            Diagnóstico
          </h1>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-col gap-4 px-4 pb-10 pt-24 md:pt-10">
        <button
          type="button"
          onClick={() => void executar()}
          disabled={executando}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-brand text-[15px] font-bold text-white shadow-sm transition-[background-color,transform] duration-(--dur-fast) ease-(--ease-out) hover:-translate-y-px hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35 focus-visible:ring-offset-2 active:scale-[0.97] disabled:opacity-60"
        >
          {executando ? (
            <Loader2 size={17} className="animate-spin" />
          ) : (
            <RefreshCw size={17} />
          )}
          {executando ? "Verificando..." : "Executar novamente"}
        </button>

        {resultados === null ? (
          <div className="flex flex-col items-center gap-3 rounded-3xl border border-slate-200 bg-white px-6 py-10 text-center shadow-sm">
            <Loader2 size={28} className="animate-spin text-brand" />
            <p className="text-sm text-slate-500">
              Executando verificação de saúde...
            </p>
          </div>
        ) : (
          <ul className="flex flex-col gap-2.5">
            {resultados.map((r, i) => (
              <li
                key={r.etapa}
                className="animate-fade-up flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                style={{ animationDelay: `${i * 50}ms` }}
              >
                {r.ok ? (
                  <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-emerald-500" />
                ) : (
                  <XCircle size={20} className="mt-0.5 shrink-0 text-danger" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-ink">{r.etapa}</p>
                  <p className="mt-0.5 text-[13px] leading-snug text-slate-600">
                    {r.detalhe}
                  </p>
                  <p className="mt-1 text-xs font-medium text-slate-400">
                    {r.tempoMs} ms
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
