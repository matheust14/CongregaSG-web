import type { Timestamp } from "firebase/firestore";

export interface Tema {
  numero: number;
  tema: string;
  bloqueado: boolean;
  atualizadoEm: Timestamp | null;
}
