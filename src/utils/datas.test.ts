import { test } from "node:test";
import assert from "node:assert/strict";
import {
  dataLocalDeRaw,
  exibicaoDeRaw,
  faixaDoMes,
  formatarDataPorExtenso,
  gradeDoMes,
  mesAnoRaw,
  mesAnoAtual,
  rawDeDataLocal,
  rawValido,
  tituloMesAno,
} from "./datas.ts";

test("tituloMesAno formata 'Dezembro 2026'", () => {
  assert.equal(tituloMesAno(2026, 12), "Dezembro 2026");
  assert.equal(tituloMesAno(2026, 3), "Março 2026");
});

test("mesAnoRaw gera AAAA-MM", () => {
  assert.equal(mesAnoRaw(2026, 2), "2026-02");
  assert.equal(mesAnoRaw(2026, 12), "2026-12");
});

test("mesAnoAtual retorna ano e mês 1-12", () => {
  const { ano, mes } = mesAnoAtual();
  assert.equal(typeof ano, "number");
  assert.ok(mes >= 1 && mes <= 12);
});

test("formatarDataPorExtenso retorna data completa em pt-BR", () => {
  const txt = formatarDataPorExtenso("2026-12-25");
  assert.match(txt, /25 de dezembro de 2026/);
  assert.match(txt, /sexta-feira/);
});

test("formatarDataPorExtenso retorna vazio para raw inválida", () => {
  assert.equal(formatarDataPorExtenso("25/12/2026"), "");
  assert.equal(formatarDataPorExtenso(""), "");
});

test("gradeDoMes: 42 células começando no domingo", () => {
  // Dezembro/2026 começa numa terça-feira (dia 1 = terça)
  const celulas = gradeDoMes(2026, 12);
  assert.equal(celulas.length, 42);
  // Primeira célula é 29/11/2026 (domingo)
  assert.equal(celulas[0].raw, "2026-11-29");
  assert.equal(celulas[0].doMes, false);
  // 1º de dezembro está na grade
  const primeiro = celulas.find((c) => c.raw === "2026-12-01");
  assert.ok(primeiro);
  assert.equal(primeiro!.doMes, true);
  assert.equal(primeiro!.dia, 1);
  // Última célula: 09/01/2027 (6 semanas a partir de 29/11)
  assert.equal(celulas[41].raw, "2027-01-09");
});

test("gradeDoMes: fevereiro bissexto 2028 tem 29 dias", () => {
  const celulas = gradeDoMes(2028, 2);
  const dia29 = celulas.find((c) => c.raw === "2028-02-29");
  assert.ok(dia29);
  assert.equal(dia29!.doMes, true);
  assert.equal(dia29!.dia, 29);
});

test("gradeDoMes: fevereiro comum 2027 tem 28 dias", () => {
  const celulas = gradeDoMes(2027, 2);
  assert.equal(celulas.some((c) => c.raw === "2027-02-29"), false);
  assert.ok(celulas.some((c) => c.raw === "2027-03-01"));
});

test("gradeDoMes: virada de ano — janeiro 2027 começa após domingo 31/12", () => {
  const celulas = gradeDoMes(2027, 1);
  assert.equal(celulas[0].raw <= "2026-12-31", true);
  assert.ok(celulas.some((c) => c.raw === "2027-01-01" && c.doMes));
});

test("rawDeDataLocal/dataLocalDeRaw são inversos e usam fuso local", () => {
  const d = new Date(2026, 11, 31, 23, 59);
  const raw = rawDeDataLocal(d);
  assert.equal(raw, "2026-12-31");
  const deVolta = dataLocalDeRaw(raw);
  assert.equal(deVolta.getFullYear(), 2026);
  assert.equal(deVolta.getMonth(), 11);
  assert.equal(deVolta.getDate(), 31);
});

test("exibicaoDeRaw e rawValido mantêm formatos", () => {
  assert.equal(exibicaoDeRaw("2026-12-31"), "31/12/2026");
  assert.equal(rawValido("2026-12-31"), true);
  assert.equal(rawValido("31/12/2026"), false);
});

test("faixaDoMes cobre mês bissexto", () => {
  assert.deepEqual(faixaDoMes("2028-02"), {
    inicio: "2028-02-01",
    fim: "2028-02-29",
  });
});
