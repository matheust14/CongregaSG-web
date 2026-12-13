import { useCallback, useEffect, useState } from "react";
import {
  assinarDesignacoes,
  responderDesignacao,
} from "../services/designacoesService";
import type { Designacao } from "../types/designacao";

interface UseDesignacoesResult {
  designacoes: Designacao[];
  carregando: boolean;
  erro: string | null;
  pendentes: number;
  responder: (id: string, status: "aceito" | "recusado") => Promise<void>;
  tentarNovamente: () => void;
}

export function useDesignacoes(publicadorId?: string): UseDesignacoesResult {
  const [designacoes, setDesignacoes] = useState<Designacao[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [tentativa, setTentativa] = useState(0);

  const tentarNovamente = useCallback(() => {
    setTentativa((t) => t + 1);
    setCarregando(true);
    setErro(null);
  }, []);

  useEffect(() => {
    if (!publicadorId) {
      setDesignacoes([]);
      setCarregando(false);
      return;
    }
    setCarregando(true);
    setErro(null);
    const unsub = assinarDesignacoes(
      publicadorId,
      (dados) => {
        setDesignacoes(dados);
        setCarregando(false);
      },
      (e) => {
        console.error("Erro ao ler designacoes:", e);
        setErro("Não foi possível carregar suas designações.");
        setCarregando(false);
      },
    );
    return unsub;
  }, [publicadorId, tentativa]);

  const pendentes = designacoes.filter((d) => d.status === "pendente").length;

  const responder = useCallback(
    async (id: string, status: "aceito" | "recusado") => {
      await responderDesignacao(id, status);
    },
    [],
  );

  return { designacoes, carregando, erro, pendentes, responder, tentarNovamente };
}
