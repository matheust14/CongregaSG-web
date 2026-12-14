import { useCallback, useEffect, useMemo, useState } from "react";
import {
  alternarBloqueio,
  assinarTemas,
  mensagemErroFirestore,
} from "../services/temasService";
import { normalizarTexto } from "../utils/normalizarTexto";
import type { Tema } from "../types/tema";

const CHAVE_BUSCA = "temas-busca";
const CHAVE_SCROLL = "temas-scroll";
const DEBOUNCE_MS = 250;

function lerStorage(chave: string): string | null {
  try {
    return sessionStorage.getItem(chave);
  } catch {
    return null;
  }
}

function gravarStorage(chave: string, valor: string) {
  try {
    sessionStorage.setItem(chave, valor);
  } catch {
    /* storage indisponível */
  }
}

interface UseTemasResult {
  temas: Tema[] | null;
  filtrados: Tema[];
  /** Termo efetivamente aplicado na busca (após debounce). */
  termoBusca: string;
  erroLeitura: string | null;
  busca: string;
  setBusca: (v: string) => void;
  tentarNovamente: () => void;
  toggleBloqueio: (tema: Tema) => Promise<void>;
}

export function useTemas(): UseTemasResult {
  const [temas, setTemas] = useState<Tema[] | null>(null);
  const [erroLeitura, setErroLeitura] = useState<string | null>(null);
  const [busca, setBuscaState] = useState(() => lerStorage(CHAVE_BUSCA) ?? "");
  const [termoBusca, setTermoBusca] = useState(busca);
  const [recarga, setRecarga] = useState(0);

  // Debounce da busca (250ms)
  useEffect(() => {
    const t = window.setTimeout(() => setTermoBusca(busca), DEBOUNCE_MS);
    return () => window.clearTimeout(t);
  }, [busca]);

  // Persiste o termo da busca na sessão
  useEffect(() => {
    gravarStorage(CHAVE_BUSCA, busca);
  }, [busca]);

  // Restaura a rolagem ao voltar para a tela e salva ao sair
  useEffect(() => {
    const salvo = lerStorage(CHAVE_SCROLL);
    if (salvo) {
      const y = Number(salvo);
      if (Number.isFinite(y) && y > 0) {
        requestAnimationFrame(() => window.scrollTo(0, y));
      }
    }
    return () => {
      gravarStorage(CHAVE_SCROLL, String(window.scrollY));
    };
  }, []);

  const setBusca = useCallback((v: string) => setBuscaState(v), []);

  useEffect(() => {
    setTemas(null);
    setErroLeitura(null);
    const unsub = assinarTemas(
      (dados) => {
      if (dados.length === 0) {
        console.warn(
          "temas_discursos retornou 0 documentos. Verifique se a coleção existe no Firestore e se as regras permitem leitura para usuários autenticados.",
        );
      }
      setTemas(dados);
    },
      (erro) => {
        console.error("Erro ao ler temas_discursos:", erro);
        const code =
          typeof erro === "object" && erro !== null && "code" in erro
            ? String((erro as { code: unknown }).code)
            : "";
        if (code === "permission-denied") {
          console.error(
            "Regra do Firestore bloqueando leitura de temas_discursos. " +
              "Libere 'allow read' para usuários autenticados nessa coleção.",
          );
        }
        setErroLeitura(mensagemErroFirestore(erro));
      },
    );
    return unsub;
  }, [recarga]);

  const filtrados = useMemo(() => {
    if (!temas) return [];
    const termo = normalizarTexto(termoBusca.trim());
    if (!termo) return temas;
    return temas.filter(
      (t) =>
        normalizarTexto(String(t.numero)).includes(termo) ||
        normalizarTexto(t.tema).includes(termo),
    );
  }, [temas, termoBusca]);

  const tentarNovamente = useCallback(() => setRecarga((c) => c + 1), []);

  const toggleBloqueio = useCallback(
    async (tema: Tema) => {
      const anterior = temas;
      setTemas(
        (prev) =>
          prev?.map((t) =>
            t.numero === tema.numero ? { ...t, bloqueado: !t.bloqueado } : t,
          ) ?? prev,
      );
      try {
        await alternarBloqueio(tema);
      } catch (e) {
        setTemas(anterior);
        throw e;
      }
    },
    [temas],
  );

  return {
    temas,
    filtrados,
    termoBusca,
    erroLeitura,
    busca,
    setBusca,
    tentarNovamente,
    toggleBloqueio,
  };
}
