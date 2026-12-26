import type { Timestamp } from "firebase/firestore";
import type { StatusDesignacao } from "./designacao";

/** Documento da coleção "programacao_intercambio". */
export interface Intercambio {
  /** ID do documento no Firestore. */
  id: string;
  /** Data de exibição no formato DD/MM/AAAA. */
  dataExibicao: string;
  /** Data no formato AAAA-MM-DD (usada em consultas). */
  dataRaw: string;
  /** Dia seguinte à dataRaw (AAAA-MM-DD). */
  dataExpiracao: string;
  /** publicadorId do orador em oradores_locais. */
  oradorId: string;
  oradorNome: string;
  temaId: string;
  temaNumero: number | null;
  temaTitulo: string;
  /** Congregação de destino do intercâmbio. */
  congregacao: string;
  /** Horário da reunião no formato HH:MM. */
  horario: string;
  detalhes: string;
  status: StatusDesignacao;
  concluido: boolean;
  /** Status que o documento tinha antes da última edição web. */
  statusAnterior?: StatusDesignacao | null;
  criadoEm: Timestamp | null;
  atualizadoEm: Timestamp | null;
  colecao: string;
}
