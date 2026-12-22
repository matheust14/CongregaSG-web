import type { Timestamp } from "firebase/firestore";

export interface OradorVisitante {
  /** ID do documento no Firestore. */
  id: string;
  nome: string;
  congregacao: string;
  telefone: string;
  /** IDs dos temas como string (ex.: "113", "12"). */
  temasIds: string[];
  criadoEm: Timestamp | null;
  atualizadoEm: Timestamp | null;
}
