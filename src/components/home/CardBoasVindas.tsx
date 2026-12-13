const VERSAO =
  (import.meta.env.VITE_APP_VERSION as string | undefined) ??
  "1.5.0 (update-13)";

export default function CardBoasVindas() {
  return (
    <section
      aria-label="Boas-vindas"
      className="animate-card-in rounded-[24px] border border-line bg-white px-8 py-8 text-center shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_rgba(16,24,40,0.06)]"
    >
      <h2 className="text-[28px] font-bold tracking-tight text-ink">
        Seja bem-vindo!
      </h2>
      <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">
        Clique no menu no topo esquerdo para as opções.
      </p>
      <span className="mt-5 inline-block rounded-full bg-page px-3 py-1 text-xs font-medium text-ink-faint">
        Versão {VERSAO}
      </span>
    </section>
  );
}
