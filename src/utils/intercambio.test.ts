import { test } from "node:test";
import assert from "node:assert/strict";
import {
  intercambiosPorMes,
  normalizarDesignacaoIntercambio,
  oradorIndisponivelIntercambio,
  sugestoesCongregacao,
  type FontesIntercambio,
} from "./intercambio.ts";
import type { Intercambio } from "../types/intercambio.ts";

function baseFontes(): FontesIntercambio {
  return {
    intercambios: [],
    discursos: [],
    intercambiosLs: [],
    discursosLs: [],
    ausencias: [],
  };
}

test("normalizarDesignacaoIntercambio: campos padrão", () => {
  const i = normalizarDesignacaoIntercambio("abc", {
    dataExibicao: "23/08/2026",
    dataRaw: "2026-08-23",
    dataExpiracao: "2026-08-24",
    oradorId: "pub1",
    oradorNome: "Fulano",
    temaId: "113",
    temaNumero: 113,
    temaTitulo: "Tema X",
    congregacao: "Oeste Guará",
    horario: "09:45",
    detalhes: "",
    status: "aceito",
    concluido: true,
    colecao: "programacao_intercambio",
  });
  assert.equal(i.oradorId, "pub1");
  assert.equal(i.congregacao, "Oeste Guará");
  assert.equal(i.horario, "09:45");
  assert.equal(i.status, "aceito");
  assert.equal(i.concluido, true);
});

test("normalizarDesignacaoIntercambio: campos alternativos", () => {
  const i = normalizarDesignacaoIntercambio("x", {
    publicadorId: "pub9",
    nome: "Beltrano",
    numeroTema: 68,
    tema: "Tema Y",
    destino: "Sul Brasília",
    localHorario: "16:30",
  });
  assert.equal(i.oradorId, "pub9");
  assert.equal(i.oradorNome, "Beltrano");
  assert.equal(i.temaNumero, 68);
  assert.equal(i.temaId, "68");
  assert.equal(i.temaTitulo, "Tema Y");
  assert.equal(i.congregacao, "Sul Brasília");
  assert.equal(i.horario, "16:30");
  assert.equal(i.status, "pendente");
  assert.equal(i.colecao, "programacao_intercambio");
});

test("normalizarDesignacaoIntercambio: numero como alternativa de temaNumero", () => {
  const i = normalizarDesignacaoIntercambio("x", { numero: 7 });
  assert.equal(i.temaNumero, 7);
  assert.equal(i.temaId, "7");
});

test("conflito: intercâmbio do mesmo orador na data bloqueia", () => {
  const fontes = baseFontes();
  fontes.intercambios = [
    {
      id: "i1",
      oradorId: "pub1",
      dataRaw: "2026-08-23",
      status: "pendente",
    } as Intercambio,
  ];
  assert.equal(oradorIndisponivelIntercambio("pub1", "2026-08-23", fontes), true);
});

test("conflito: edição ignora o próprio documento", () => {
  const fontes = baseFontes();
  fontes.intercambios = [
    {
      id: "i1",
      oradorId: "pub1",
      dataRaw: "2026-08-23",
      status: "pendente",
    } as Intercambio,
  ];
  assert.equal(
    oradorIndisponivelIntercambio("pub1", "2026-08-23", fontes, "i1"),
    false,
  );
});

test("conflito: intercâmbio recusado não bloqueia", () => {
  const fontes = baseFontes();
  fontes.intercambios = [
    {
      id: "i1",
      oradorId: "pub1",
      dataRaw: "2026-08-23",
      status: "recusado",
    } as Intercambio,
  ];
  assert.equal(oradorIndisponivelIntercambio("pub1", "2026-08-23", fontes), false);
});

test("conflito: discurso local na data bloqueia", () => {
  const fontes = baseFontes();
  fontes.discursos = [
    { oradorId: "pub1", dataRaw: "2026-08-23", status: "pendente" },
  ];
  assert.equal(oradorIndisponivelIntercambio("pub1", "2026-08-23", fontes), true);
});

test("conflito: discurso recusado não bloqueia; LS também valem", () => {
  const fontes = baseFontes();
  fontes.discursos = [
    { oradorId: "pub1", dataRaw: "2026-08-23", status: "recusado" },
  ];
  fontes.intercambiosLs = [
    { oradorId: "pub1", dataRaw: "2026-08-23", status: "aceito" },
  ];
  assert.equal(oradorIndisponivelIntercambio("pub1", "2026-08-23", fontes), true);
});

test("conflito: ausência cobre primeiro e último dia", () => {
  const fontes = baseFontes();
  fontes.ausencias = [
    {
      publicadorId: "pub1",
      inicio: new Date(2026, 7, 20),
      fim: new Date(2026, 7, 25),
    },
  ];
  assert.equal(oradorIndisponivelIntercambio("pub1", "2026-08-20", fontes), true);
  assert.equal(oradorIndisponivelIntercambio("pub1", "2026-08-25", fontes), true);
  assert.equal(oradorIndisponivelIntercambio("pub1", "2026-08-26", fontes), false);
});

test("conflito: dataRaw inválida retorna false", () => {
  assert.equal(
    oradorIndisponivelIntercambio("pub1", "23/08/2026", baseFontes()),
    false,
  );
});

test("intercambiosPorMes agrupa por MM e ordena por dataRaw", () => {
  const mk = (dataRaw: string) =>
    ({ id: dataRaw, dataRaw, dataExibicao: "", dataExpiracao: "", oradorId: "", oradorNome: "", temaId: "", temaNumero: null, temaTitulo: "", congregacao: "", horario: "", detalhes: "", status: "pendente", concluido: false, criadoEm: null, atualizadoEm: null, colecao: "programacao_intercambio" }) as Intercambio;
  const mapa = intercambiosPorMes(
    [mk("2026-08-23"), mk("2026-08-02"), mk("2027-01-05"), mk("2026-08-10")],
    2026,
  );
  assert.equal(mapa.get("08")?.length, 3);
  assert.equal(mapa.get("08")?.[0].dataRaw, "2026-08-02");
  assert.equal(mapa.get("01"), undefined);
});

test("sugestoesCongregacao: distintos, sem vazios, ordenados", () => {
  const mk = (congregacao: string) =>
    ({ congregacao }) as Intercambio;
  assert.deepEqual(
    sugestoesCongregacao([mk("Sul Brasília"), mk("Oeste Guará"), mk(""), mk("Sul Brasília")]),
    ["Oeste Guará", "Sul Brasília"],
  );
});
