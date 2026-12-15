import type { Timestamp } from "firebase/firestore";

export interface OradorLocal {
  /** ID do documento no Firestore. */
  id: string;
  publicadorId: string;
  nome: string;
  /** IDs dos temas como string (ex.: "113", "12"). */
  temasIds: string[];
  criadoEm: Timestamp | null;
  atualizadoEm: Timestamp | null;
}
