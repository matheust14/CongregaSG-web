export const USUARIOS_COLLECTION = "usuarios";

export const MSG_ACESSO_NEGADO =
  "Seu cadastro ainda não está liberado. Conclua o processo no aplicativo e tente novamente.";

export type MotivoBloqueio =
  | "inexistente"
  | "pendente"
  | "lgpd"
  | "primeiro-acesso"
  | "sem-publicador"
  | "invalido";

export const MENSAGENS_BLOQUEIO: Record<MotivoBloqueio, string> = {
  inexistente:
    "Não encontramos um cadastro para este e-mail. Baixe o aplicativo da congregação, faça seu cadastro e tente novamente.",
  pendente:
    "Seu cadastro está aguardando aprovação. Assim que for aprovado no aplicativo, você poderá entrar por aqui.",
  lgpd: "É necessário aceitar o termo de privacidade (LGPD) no aplicativo antes de acessar. Abra o app e conclua essa etapa.",
  "primeiro-acesso":
    "Você precisa concluir o primeiro acesso no aplicativo. Abra o app para finalizar o cadastro.",
  "sem-publicador":
    "Seu cadastro ainda não está vinculado a um publicador. Conclua esse vínculo no aplicativo e tente novamente.",
  invalido: MSG_ACESSO_NEGADO,
};

export function mensagemBloqueio(motivo: MotivoBloqueio): string {
  return MENSAGENS_BLOQUEIO[motivo];
}

export function normalizarEmail(email: string): string {
  return email.trim().toLowerCase();
}

/**
 * Valida as regras de acesso do documento em "usuarios".
 * Função pura (sem Firebase) para permitir testes unitários.
 * Não lê nem valida "perfilId" — campo reservado para etapa futura.
 */
export function validarAcessoUsuario(dados: unknown): boolean {
  return motivoBloqueio(dados) === null;
}

/**
 * Retorna o motivo do bloqueio de acesso, ou null se o documento autoriza.
 * A ordem das verificações segue a jornada do usuário no aplicativo.
 */
export function motivoBloqueio(dados: unknown): MotivoBloqueio | null {
  if (!dados || typeof dados !== "object") return "inexistente";

  const d = dados as {
    status?: unknown;
    lgpdAgreed?: unknown;
    primeiroAcesso?: unknown;
    publicadorId?: unknown;
  };

  if (d.status !== "aprovado") {
    return d.status === "pendente" ? "pendente" : "invalido";
  }
  if (d.lgpdAgreed !== true) return "lgpd";
  if (d.primeiroAcesso !== false) return "primeiro-acesso";
  if (typeof d.publicadorId !== "string" || d.publicadorId.trim().length === 0) {
    return "sem-publicador";
  }
  return null;
}
