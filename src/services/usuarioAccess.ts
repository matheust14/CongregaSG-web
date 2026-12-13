export const USUARIOS_COLLECTION = "usuarios";

export const MSG_ACESSO_NEGADO =
  "Seu cadastro ainda não está liberado. Conclua o processo no aplicativo e tente novamente.";

export function normalizarEmail(email: string): string {
  return email.trim().toLowerCase();
}

/**
 * Valida as regras de acesso do documento em "usuarios".
 * Função pura (sem Firebase) para permitir testes unitários.
 * Não lê nem valida "perfilId" — campo reservado para etapa futura.
 */
export function validarAcessoUsuario(dados: unknown): boolean {
  if (!dados || typeof dados !== "object") return false;

  const d = dados as {
    status?: unknown;
    lgpdAgreed?: unknown;
    primeiroAcesso?: unknown;
    publicadorId?: unknown;
  };

  return (
    d.status === "aprovado" &&
    d.lgpdAgreed === true &&
    d.primeiroAcesso === false &&
    typeof d.publicadorId === "string" &&
    d.publicadorId.trim().length > 0
  );
}
