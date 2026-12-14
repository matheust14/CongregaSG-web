import { useAuth } from "../../hooks/useAuth";

function saudacao(): string {
  const h = new Date().getHours();
  if (h < 12) return "Bom dia";
  if (h < 18) return "Boa tarde";
  return "Boa noite";
}

export default function CardBoasVindas() {
  const { user, dadosUsuario } = useAuth();

  const nomeCompleto =
    (dadosUsuario?.nome as string | undefined) ?? user?.displayName ?? "";
  const primeiroNome = nomeCompleto.trim().split(/\s+/)[0] ?? "";

  return (
    <section
      aria-label="Boas-vindas"
      className="animate-card-in rounded-[24px] border border-line bg-white px-8 py-8 text-center shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_rgba(16,24,40,0.06)] transition-[transform,box-shadow] duration-(--dur-fast) ease-(--ease-out) motion-safe:hover:-translate-y-0.5 motion-safe:hover:shadow-[0_2px_4px_rgba(16,24,40,0.05),0_16px_40px_rgba(16,24,40,0.10)]"
    >
      {primeiroNome && (
        <p className="mb-1 text-sm font-medium text-brand">
          {saudacao()}, {primeiroNome}
        </p>
      )}
      <h2 className="text-[28px] font-bold tracking-tight text-ink">
        Seja bem-vindo!
      </h2>
      <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">
        Clique no menu no topo esquerdo para as opções.
      </p>
    </section>
  );
}
