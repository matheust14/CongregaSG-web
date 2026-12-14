import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import { auth, db } from "../firebase";
import { normalizarEmail } from "../services/usuarioAccess";
import { mensagemErroFirestore } from "../services/temasService";

export interface ResultadoEtapa {
  etapa: string;
  ok: boolean;
  detalhe: string;
  tempoMs: number;
}

const PROJECT_ID_ESPERADO = "congregasg-web";

function msgErro(e: unknown): string {
  const code =
    typeof e === "object" && e !== null && "code" in e
      ? String((e as { code: unknown }).code)
      : "";
  if (code) return `${mensagemErroFirestore(e)} [${code}]`;
  return mensagemErroFirestore(e);
}

/**
 * Verificação de saúde do Firestore/Auth do projeto.
 * Executa cada etapa isoladamente — uma falha não impede as demais.
 * Não grava nada fora da coleção "_healthcheck".
 */
export async function verificarBanco(): Promise<ResultadoEtapa[]> {
  const resultados: ResultadoEtapa[] = [];

  async function rodar(
    etapa: string,
    fn: () => Promise<string>,
  ): Promise<void> {
    const t0 = performance.now();
    try {
      const detalhe = await fn();
      resultados.push({
        etapa,
        ok: true,
        detalhe,
        tempoMs: Math.round(performance.now() - t0),
      });
    } catch (e) {
      console.error(`[diagnostico] ${etapa}:`, e);
      resultados.push({
        etapa,
        ok: false,
        detalhe: msgErro(e),
        tempoMs: Math.round(performance.now() - t0),
      });
    }
  }

  // 1. Configuração do Firebase
  await rodar("Configuração", async () => {
    const env = import.meta.env;
    const chaves = [
      "VITE_FIREBASE_API_KEY",
      "VITE_FIREBASE_AUTH_DOMAIN",
      "VITE_FIREBASE_PROJECT_ID",
      "VITE_FIREBASE_APP_ID",
    ];
    const faltando = chaves.filter((k) => !env[k]);
    if (faltando.length > 0) {
      throw new Error(`Variáveis ausentes: ${faltando.join(", ")}`);
    }
    const projectId = String(env.VITE_FIREBASE_PROJECT_ID);
    if (projectId !== PROJECT_ID_ESPERADO) {
      throw new Error(
        `projectId "${projectId}" difere do esperado "${PROJECT_ID_ESPERADO}"`,
      );
    }
    return `projectId ${projectId} configurado corretamente`;
  });

  // 2. Autenticação
  const usuario = auth.currentUser;
  await rodar("Autenticação", async () => {
    if (!usuario?.email) {
      throw new Error("Nenhum usuário autenticado no momento.");
    }
    return `Logado como ${usuario.email}`;
  });

  // 3. Leitura em temas_discursos
  await rodar("Leitura: temas_discursos", async () => {
    const snap = await getDocs(
      query(collection(db, "temas_discursos"), limit(1)),
    );
    return `${snap.size} documento(s) retornado(s)`;
  });

  // 4. Leitura do próprio documento em usuarios
  await rodar("Leitura: usuarios", async () => {
    if (!usuario?.email) {
      throw new Error("Sem usuário autenticado para consultar usuarios.");
    }
    const emailNorm = normalizarEmail(usuario.email);
    const snap = await getDoc(doc(db, "usuarios", emailNorm));
    if (!snap.exists()) {
      throw new Error(`Documento usuarios/${emailNorm} não encontrado.`);
    }
    return `Documento ${emailNorm} acessível`;
  });

  // 5. Escrita + leitura + exclusão em _healthcheck
  await rodar("Escrita/exclusão: _healthcheck", async () => {
    if (!usuario) {
      throw new Error("Sem usuário autenticado para gravar.");
    }
    const ref = doc(db, "_healthcheck", usuario.uid);
    await setDoc(ref, { atualizadoEm: serverTimestamp() });
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      throw new Error("Documento gravado não pôde ser lido de volta.");
    }
    await deleteDoc(ref);
    return "Ciclo gravar → ler → excluir concluído";
  });

  return resultados;
}
