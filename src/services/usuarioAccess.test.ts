import { test } from "node:test";
import assert from "node:assert/strict";
import {
  MSG_ACESSO_NEGADO,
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
