import { test } from "node:test";
import assert from "node:assert/strict";
import {
  MENSAGENS_BLOQUEIO,
  MSG_ACESSO_NEGADO,
  motivoBloqueio,
  normalizarEmail,
  validarAcessoUsuario,
} from "./usuarioAccess.ts";

const docValido = {
  email: "membro@exemplo.com",
  status: "aprovado",
  lgpdAgreed: true,
  primeiroAcesso: false,
  publicadorId: "pub-123",
};

test("documento inexistente (undefined) não autoriza", () => {
  assert.equal(validarAcessoUsuario(undefined), false);
});

test("documento nulo ou não-objeto não autoriza", () => {
  assert.equal(validarAcessoUsuario(null), false);
  assert.equal(validarAcessoUsuario("string"), false);
  assert.equal(validarAcessoUsuario(42), false);
});

test("status pendente não autoriza", () => {
  assert.equal(validarAcessoUsuario({ ...docValido, status: "pendente" }), false);
  assert.equal(validarAcessoUsuario({ ...docValido, status: "rejeitado" }), false);
  assert.equal(validarAcessoUsuario({ ...docValido, status: undefined }), false);
});

test("lgpdAgreed false ou ausente não autoriza", () => {
  assert.equal(validarAcessoUsuario({ ...docValido, lgpdAgreed: false }), false);
  assert.equal(validarAcessoUsuario({ ...docValido, lgpdAgreed: undefined }), false);
  assert.equal(validarAcessoUsuario({ ...docValido, lgpdAgreed: "true" }), false);
});

test("primeiroAcesso true não autoriza", () => {
  assert.equal(validarAcessoUsuario({ ...docValido, primeiroAcesso: true }), false);
  assert.equal(validarAcessoUsuario({ ...docValido, primeiroAcesso: undefined }), false);
});

test("publicadorId vazio ou só com espaços não autoriza", () => {
  assert.equal(validarAcessoUsuario({ ...docValido, publicadorId: "" }), false);
  assert.equal(validarAcessoUsuario({ ...docValido, publicadorId: "   " }), false);
  assert.equal(validarAcessoUsuario({ ...docValido, publicadorId: undefined }), false);
  assert.equal(validarAcessoUsuario({ ...docValido, publicadorId: 123 }), false);
});

test("documento válido autoriza", () => {
  assert.equal(validarAcessoUsuario(docValido), true);
});

test("perfilId não interfere na validação (campo ignorado)", () => {
  assert.equal(
    validarAcessoUsuario({ ...docValido, perfilId: [] }),
    true,
  );
  assert.equal(
    validarAcessoUsuario({ ...docValido, perfilId: ["publicador", "ancião"] }),
    true,
  );
});

test("normalizarEmail faz trim e minúsculas", () => {
  assert.equal(normalizarEmail("  Foo@Bar.COM "), "foo@bar.com");
  assert.equal(normalizarEmail("Membro@Test.com"), "membro@test.com");
});

test("mensagem padrão de acesso negado", () => {
  assert.equal(
    MSG_ACESSO_NEGADO,
    "Seu cadastro ainda não está liberado. Conclua o processo no aplicativo e tente novamente.",
  );
});

test("motivoBloqueio retorna null para documento válido", () => {
  assert.equal(motivoBloqueio(docValido), null);
});

test("motivoBloqueio identifica cada motivo de bloqueio", () => {
  assert.equal(motivoBloqueio(undefined), "inexistente");
  assert.equal(motivoBloqueio(null), "inexistente");
  assert.equal(motivoBloqueio({ ...docValido, status: "pendente" }), "pendente");
  assert.equal(motivoBloqueio({ ...docValido, status: "rejeitado" }), "invalido");
  assert.equal(motivoBloqueio({ ...docValido, lgpdAgreed: false }), "lgpd");
  assert.equal(motivoBloqueio({ ...docValido, primeiroAcesso: true }), "primeiro-acesso");
  assert.equal(motivoBloqueio({ ...docValido, publicadorId: "  " }), "sem-publicador");
});

test("toda mensagem de bloqueio é específica e orienta o próximo passo", () => {
  const motivos = [
    "inexistente",
    "pendente",
    "lgpd",
    "primeiro-acesso",
    "sem-publicador",
    "invalido",
  ] as const;
  for (const m of motivos) {
    assert.ok(MENSAGENS_BLOQUEIO[m].length > 20, `mensagem vazia para ${m}`);
  }
  assert.notEqual(MENSAGENS_BLOQUEIO.pendente, MSG_ACESSO_NEGADO);
  assert.notEqual(MENSAGENS_BLOQUEIO.lgpd, MSG_ACESSO_NEGADO);
});
