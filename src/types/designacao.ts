import type { Timestamp } from "firebase/firestore";

export interface Designacao {
  id: string;
  /** Rótulo da designação (ex.: "Leitor", "Orador"). */
  tipo: string;
  /** Data da designação. */
  data: Timestamp | null;
  /** Status: "pendente" | "aceito" | "recusado" (demais valores tratados como texto). */
  status: string;
  /** Campos extras preservados do documento. */
  [key: string]: unknown;
}
