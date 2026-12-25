import { test } from "node:test";
import assert from "node:assert/strict";
import {
  calcularExpiracao,
  dataLocalDeRaw,
  exibicaoDeRaw,
  faixaDoMes,
  filtrarOradores,
  filtrarTemas,
  formatarReuniao,
  montarOradores,
  oradorConflita,
  rawDeDataLocal,
  rawValido,
  temasParaOrador,
  ultimaUtilizacaoPorTema,
  ultimasDesignacoesPorOrador,
  type AusenciaPeriodo,
  type DocConflito,
  type FontesConflito,
  type ItemHistorico,
} from "./designacao.ts";
import type { Tema } from "../types/tema.ts";
import type { OradorOpcao } from "../types/designacao.ts";

/* ---------- Datas ---------- */

test("calcularExpiracao: dia comum", () => {
  assert.equal(calcularExpiracao("2026-12-20"), "2026-12-21");
});

test("calcularExpiracao: virada de ano 31/12 -> 01/01", () => {
  assert.equal(calcularExpiracao("2026-12-31"), "2027-01-01");
});

test("calcularExpiracao: fim de mês 30/04 -> 01/05", () => {
  assert.equal(calcularExpiracao("2026-04-30"), "2026-05-01");
});

test("calcularExpiracao: bissexto 29/02/2028 -> 01/03", () => {
  assert.equal(calcularExpiracao("2028-02-29"), "2028-03-01");
});

test("calcularExpiracao: não bissexto 28/02/2027 -> 01/03", () => {
  assert.equal(calcularExpiracao("2027-02-28"), "2027-03-01");
});

test("exibicaoDeRaw formata DD/MM/AAAA", () => {
  assert.equal(exibicaoDeRaw("2026-12-31"), "31/12/2026");
});

test("rawDeDataLocal usa componentes locais", () => {
  assert.equal(rawDeDataLocal(new Date(2026, 0, 5)), "2026-01-05");
});

test("dataLocalDeRaw cria meia-noite local", () => {
  const d = dataLocalDeRaw("2026-12-31");
  assert.equal(d.getFullYear(), 2026);
  assert.equal(d.getMonth(), 11);
  assert.equal(d.getDate(), 31);
  assert.equal(d.getHours(), 0);
});

test("faixaDoMes cobre o mês inteiro", () => {
  assert.deepEqual(faixaDoMes("2026-02"), { inicio: "2026-02-01", fim: "2026-02-28" });
  assert.deepEqual(faixaDoMes("2028-02"), { inicio: "2028-02-01", fim: "2028-02-29" });
});

test("rawValido rejeita formatos errados", () => {
  assert.equal(rawValido("2026-12-20"), true);
  assert.equal(rawValido("20/12/2026"), false);
  assert.equal(rawValido("2026-1-5"), false);
});

/* ---------- Oradores e temas ---------- */

const local1: OradorOpcao = {
  oradorId: "pub-1",
  nome: "José Silva",
  congregacao: "Local",
  temasIds: ["10", "20"],
  tipo: "local",
};
const visitante1: OradorOpcao = {
  oradorId: "doc-vis-1",
  nome: "Maria Souza",
  congregacao: "Congregação Norte",
  temasIds: [],
  tipo: "visitante",
};

test("montarOradores une locais e visitantes ordenados por nome", () => {
  const lista = montarOradores(
    [{ id: "d1", publicadorId: "pub-1", nome: "José Silva", temasIds: ["10"], criadoEm: null, atualizadoEm: null }],
    [{ id: "doc-vis-1", nome: "Maria Souza", congregacao: "Norte", telefone: "", temasIds: [], criadoEm: null, atualizadoEm: null }],
  );
  assert.equal(lista.length, 2);
  assert.equal(lista[0].oradorId, "pub-1");
  assert.equal(lista[0].tipo, "local");
  assert.equal(lista[0].congregacao, "Local");
  assert.equal(lista[1].oradorId, "doc-vis-1");
  assert.equal(lista[1].tipo, "visitante");
});

test("filtrarOradores ignora acentos e maiúsculas", () => {
  const lista = [local1, visitante1];
  assert.deepEqual(filtrarOradores(lista, "JOSÉ"), [local1]);
  assert.deepEqual(filtrarOradores(lista, "norte"), [visitante1]);
  assert.equal(filtrarOradores(lista, "").length, 2);
});

const temas: Tema[] = [
  { numero: 30, tema: "Estudo bíblico", bloqueado: false, atualizadoEm: null },
  { numero: 10, tema: "Oração", bloqueado: false, atualizadoEm: null },
  { numero: 20, tema: "Oculto", bloqueado: true, atualizadoEm: null },
  { numero: 5, tema: " evangelho ", bloqueado: false, atualizadoEm: null },
];

test("temasParaOrador oculta bloqueados e respeita temasIds", () => {
  // local1 tem temasIds ["10","20"] -> só tema 10 (20 está bloqueado)
  const t = temasParaOrador(temas, local1);
  assert.deepEqual(t.map((x) => x.numero), [10]);
  // visitante sem vínculo -> todos não bloqueados, ordem crescente
  const tv = temasParaOrador(temas, visitante1);
  assert.deepEqual(tv.map((x) => x.numero), [5, 10, 30]);
});

test("filtrarTemas busca por número e título sem acento", () => {
  const base = temasParaOrador(temas, visitante1);
  assert.deepEqual(filtrarTemas(base, "ESTUDO").map((x) => x.numero), [30]);
  assert.deepEqual(filtrarTemas(base, "10").map((x) => x.numero), [10]);
});

/* ---------- Conflitos ---------- */

const progConflito: DocConflito = {
  oradorId: "pub-1",
  status: "pendente",
  dataRaw: "2026-12-20",
};
const progRecusado: DocConflito = {
  oradorId: "pub-1",
  status: "recusado",
  dataRaw: "2026-12-20",
};
const progOutro: DocConflito = {
  oradorId: "pub-2",
  status: "aceito",
  dataRaw: "2026-12-20",
};
const progOutraData: DocConflito = {
  oradorId: "pub-1",
  status: "pendente",
  dataRaw: "2026-12-21",
};

function fontes(parcial: Partial<FontesConflito>): FontesConflito {
  return { programacao: [], intercambios: [], ausencias: [], ...parcial };
}

test("conflito: designação pendente na data bloqueia", () => {
  assert.equal(
    oradorConflita("pub-1", "local", "2026-12-20", fontes({ programacao: [progConflito] })),
    true,
  );
});

test("conflito: status recusado não bloqueia programação", () => {
  assert.equal(
    oradorConflita("pub-1", "local", "2026-12-20", fontes({ programacao: [progRecusado] })),
    false,
  );
  assert.equal(
    oradorConflita("pub-1", "local", "2026-12-20", fontes({ intercambios: [progRecusado] })),
    false,
  );
});

test("conflito: outro orador não bloqueia", () => {
  assert.equal(
    oradorConflita("pub-1", "local", "2026-12-20", fontes({ programacao: [progOutro] })),
    false,
  );
});

test("conflito: mesma designação em OUTRA data não bloqueia", () => {
  assert.equal(
    oradorConflita("pub-1", "local", "2026-12-20", fontes({ programacao: [progOutraData] })),
    false,
  );
});

test("conflito: intercâmbio bloqueia orador local", () => {
  assert.equal(
    oradorConflita("pub-1", "local", "2026-12-20", fontes({ intercambios: [progConflito] })),
    true,
  );
});

test("conflito: ausência cobre primeiro e último dia (datas locais)", () => {
  const ausencias: AusenciaPeriodo[] = [
    {
      publicadorId: "pub-1",
      inicio: new Date(2026, 11, 4), // 04/12/2026 local
      fim: new Date(2026, 11, 28), // 28/12/2026 local
    },
  ];
  const f = fontes({ ausencias });
  assert.equal(oradorConflita("pub-1", "local", "2026-12-04", f), true); // primeiro dia
  assert.equal(oradorConflita("pub-1", "local", "2026-12-28", f), true); // último dia
  assert.equal(oradorConflita("pub-1", "local", "2026-12-29", f), false);
  assert.equal(oradorConflita("pub-1", "local", "2026-12-03", f), false);
});

test("conflito: ausência NÃO se aplica a visitante", () => {
  const ausencias: AusenciaPeriodo[] = [
    {
      publicadorId: "doc-vis-1",
      inicio: new Date(2026, 11, 4),
      fim: new Date(2026, 11, 28),
    },
  ];
  assert.equal(
    oradorConflita("doc-vis-1", "visitante", "2026-12-10", fontes({ ausencias })),
    false,
  );
});

/* ---------- Estatísticas ---------- */

function hist(parcial: Partial<ItemHistorico>): ItemHistorico {
  return {
    oradorId: "o1",
    oradorNome: "Orador Um",
    dataRaw: "2026-01-01",
    temaId: "10",
    temaNumero: 10,
    tipoOrador: "local",
    ...parcial,
  };
}

test("ultimasDesignacoesPorOrador: 3 mais recentes por orador, ordem crescente", () => {
  const hs: ItemHistorico[] = [
    hist({ oradorId: "a", dataRaw: "2026-01-10" }),
    hist({ oradorId: "a", dataRaw: "2026-01-05" }),
    hist({ oradorId: "a", dataRaw: "2026-01-20" }),
    hist({ oradorId: "a", dataRaw: "2026-01-15" }), // 4ª mais recente -> fora
    hist({ oradorId: "a", dataRaw: "2026-01-25" }),
    hist({ oradorId: "b", oradorNome: "Orador Dois", dataRaw: "2026-01-12" }),
  ];
  const r = ultimasDesignacoesPorOrador(hs);
  const deA = r.filter((x) => x.oradorId === "a");
  assert.equal(deA.length, 3);
  assert.deepEqual(deA.map((x) => x.dataRaw), ["2026-01-15", "2026-01-20", "2026-01-25"]);
  // saída global em ordem crescente de dataRaw
  assert.deepEqual(r.map((x) => x.dataRaw), ["2026-01-12", "2026-01-15", "2026-01-20", "2026-01-25"]);
});

test("ultimaUtilizacaoPorTema: data mais recente por temaId", () => {
  const hs: ItemHistorico[] = [
    hist({ temaId: "10", temaNumero: 10, dataRaw: "2026-01-01" }),
    hist({ temaId: "10", temaNumero: 10, dataRaw: "2026-03-01" }),
    hist({ temaId: "", temaNumero: 77, dataRaw: "2026-02-01" }), // fallback temaNumero
  ];
  const r = ultimaUtilizacaoPorTema(hs);
  const t10 = r.find((x) => x.temaChave === "10");
  assert.equal(t10?.ultimaDataRaw, "2026-03-01");
  const t77 = r.find((x) => x.temaChave === "77");
  assert.equal(t77?.ultimaDataRaw, "2026-02-01");
});

/* ---------- Reuniões ---------- */

test("formatarReuniao monta texto com dia e horário", () => {
  assert.equal(formatarReuniao({ dia: 0, horario: "19:00" }), "domingo às 19:00");
  assert.equal(formatarReuniao({ dia: 4, horario: "19:30" }), "quinta-feira às 19:30");
  assert.equal(formatarReuniao({ horario: "19:00" }), "às 19:00");
  assert.equal(formatarReuniao(null), null);
});
