import { useEffect, useState } from "react";
import { getUltimasDatasPorTema } from "../services/historicoService";

interface UltimasDatasProps {
  numero: number;
}

/**
 * Exibe as últimas datas de exibição do tema.
 * Por enquanto a coleção historico_discursos ainda não existe,
 * então o serviço retorna [] e exibimos "—".
 */
export default function UltimasDatas({ numero }: UltimasDatasProps) {
  const [datas, setDatas] = useState<string[] | null>(null);

  useEffect(() => {
    let ativo = true;
    getUltimasDatasPorTema(numero)
      .then((d) => {
        if (ativo) setDatas(d);
      })
      .catch(() => {
        if (ativo) setDatas([]);
      });
    return () => {
      ativo = false;
    };
  }, [numero]);

  if (!datas || datas.length === 0) {
    return <span className="text-slate-400">—</span>;
  }

  return <span className="text-slate-700">{datas.join(", ")}</span>;
}
