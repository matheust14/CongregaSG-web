import type { Timestamp } from "firebase/firestore";

export type TipoOrador = "local" | "visitante";
export type StatusDesignacao = "pendente" | "aceito" | "recusado";

/** Documento da coleção "programacao_discursos". */
export interface Designacao {
  /** ID do documento no Firestore. */
  id: string;
  /** Data de exibição no formato DD/MM/AAAA. */
  dataExibicao: string;
  /** Data no formato AAAA-MM-DD (usada em consultas). */
  dataRaw: string;
  /** Dia seguinte à dataRaw (AAAA-MM-DD). */
  dataExpiracao: string;
  tipoOrador: TipoOrador;
  /** Local: publicadorId. Visitante: ID do documento em oradores_visitantes. */
  oradorId: string;
  oradorNome: string;
  temaNumero: number | null;
  temaTitulo: string;
  /** ID do documento do tema (= String(numero)). */
  temaId: string;
  congregacao: string;
  status: StatusDesignacao;
  concluido: boolean;
  criadoEm: Timestamp | null;
  atualizadoEm: Timestamp | null;
  colecao: string;
}

/** Documento da coleção "historico_discursos" (ID do documento = dataRaw). */
export interface HistoricoDiscurso {
  oradorNome: string;
  oradorId: string;
  dataRaw: string;
  dataExibicao: string;
  temaNumero: number | null;
  temaTitulo: string;
  temaId: string;
  tipoOrador: TipoOrador;
  congregacao: string;
  atualizadoEm: Timestamp | null;
}

/** Registro da coleção "ausencias" (campos inicio/fim são Timestamp). */
export interface Ausencia {
  id: string;
  publicadorId: string;
  inicio: Timestamp | null;
  fim: Timestamp | null;
}

/** Documento de conflito genérico (programacao_* / *_ls). */
export interface DesignacaoConflito {
  oradorId?: unknown;
  status?: unknown;
}

/** Informações da reunião (configuracoes/reunioes). */
export interface ReuniaoInfo {
  fimSemana?: { horario?: string; dia?: number };
  meioSemana?: { horario?: string; dia?: number };
}

/** Orador unificado para seleção (local ou visitante). */
export interface OradorOpcao {
  /** Valor gravado em oradorId: publicadorId (local) ou id do doc (visitante). */
  oradorId: string;
  nome: string;
  congregacao: string;
  /** IDs dos temas como string (comparados com String(tema.numero)). */
  temasIds: string[];
  tipo: TipoOrador;
}
