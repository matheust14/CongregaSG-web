const VERSAO =
  (import.meta.env.VITE_APP_VERSION as string | undefined) ??
  "1.5.0 (update-13)";

export default function CardBoasVindas() {
  return (
    <section
      aria-label="Boas-vindas"
      className="animate-card-in rounded-[24px] bg-white p-6 text-center shadow-sm"
    >
      <h2 className="text-2xl font-bold text-ink">Seja bem-vindo!</h2>
      <p className="mt-2 text-sm text-slate-500">
        Clique no menu no topo esquerdo para as opções.
      </p>
      <p className="mt-4 text-xs text-slate-400">Versão {VERSAO}</p>
    </section>
  );
}
