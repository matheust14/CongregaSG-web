import { useCallback, useEffect, useMemo, useState } from "react";
import {
  alternarBloqueio,
  assinarTemas,
  mensagemErroFirestore,
} from "../services/temasService";
import { normalizarTexto } from "../utils/normalizarTexto";
import type { Tema } from "../types/tema";

interface UseTemasResult {
  temas: Tema[] | null;
  filtrados: Tema[];
  erroLeitura: string | null;
  busca: string;
  setBusca: (v: string) => void;
  tentarNovamente: () => void;
  toggleBloqueio: (tema: Tema) => Promise<void>;
}

export function useTemas(): UseTemasResult {
  const [temas, setTemas] = useState<Tema[] | null>(null);
  const [erroLeitura, setErroLeitura] = useState<string | null>(null);
  const [busca, setBusca] = useState("");
  const [recarga, setRecarga] = useState(0);

  useEffect(() => {
    setTemas(null);
    setErroLeitura(null);
    const unsub = assinarTemas(
      (dados) => setTemas(dados),
      (erro) => {
        console.error("Erro ao ler temas_discursos:", erro);
        setErroLeitura(mensagemErroFirestore(erro));
      },
    );
    return unsub;
  }, [recarga]);

  const filtrados = useMemo(() => {
    if (!temas) return [];
    const termo = normalizarTexto(busca.trim());
    if (!termo) return temas;
    return temas.filter(
      (t) =>
        normalizarTexto(String(t.numero)).includes(termo) ||
        normalizarTexto(t.tema).includes(termo),
    );
  }, [temas, busca]);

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
    erroLeitura,
    busca,
    setBusca,
    tentarNovamente,
    toggleBloqueio,
  };
}
