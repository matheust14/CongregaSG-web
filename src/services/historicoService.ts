/**
 * Serviço de histórico de discursos.
 *
 * A coleção "historico_discursos" será criada futuramente nas designações
 * de discurso (depende do cadastro de oradores) e este SPA apenas a consulta.
 */
export async function getUltimasDatasPorTema(_numero: number): Promise<string[]> {
  // TODO: quando a coleção existir, implementar:
  // 1. Consultar "historico_discursos" com where("temaNumero", "==", numero)
  // 2. Ordenar por dataRaw (timestamp) desc
  // 3. Retornar as últimas datas de exibição (campo dataExibicao, dd/MM/yyyy)
  // 4. Esta tela nunca escreve na coleção.
  return [];
}
