import { useMemo, useState } from "react";
import {
  FileText,
  Plus,
  RefreshCw,
  Search,
  SearchX,
} from "lucide-react";
import { useTemas, type FiltroTemas } from "../hooks/useTemas";
import { mensagemErroFirestore } from "../services/temasService";
import { useToast } from "./Toast";
import TemaItem, { AcoesTema, StatusBadge } from "./TemaItem";
import TemaFormModal from "./TemaFormModal";
import UltimasDatas from "./UltimasDatas";
import type { Tema } from "../types/tema";

const FILTROS: { id: FiltroTemas; label: string }[] = [
  { id: "todos", label: "Todos" },
  { id: "disponiveis", label: "Disponíveis" },
  { id: "bloqueados", label: "Bloqueados" },
];

export default function TemasPage() {
  const {
    temas,
    filtrados,
    contadores,
    erroLeitura,
    busca,
    setBusca,
    filtro,
    setFiltro,
    tentarNovamente,
    toggleBloqueio,
  } = useTemas();
  const { toast } = useToast();

  const [modal, setModal] = useState<
    { modo: "criar" } | { modo: "editar"; tema: Tema } | null
  >(null);
  const [acaoPendente, setAcaoPendente] = useState<number | null>(null);

  const proximoNumero = useMemo(() => {
    if (!temas || temas.length === 0) return 1;
    return Math.max(...temas.map((t) => t.numero)) + 1;
  }, [temas]);

  const handleToggle = async (tema: Tema) => {
    setAcaoPendente(tema.numero);
    try {
      await toggleBloqueio(tema);
      toast(
        "success",
        tema.bloqueado ? "Tema desbloqueado." : "Tema bloqueado.",
      );
    } catch (e) {
      toast("error", mensagemErroFirestore(e));
    } finally {
      setAcaoPendente(null);
    }
  };

  const temFiltroAtivo = busca.trim().length > 0 || filtro !== "todos";

  return (
    <div className="animate-card-in">
      {/* Cabeçalho */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <nav aria-label="Breadcrumb" className="mb-1">
            <ol className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <li>Arranjo de Oradores</li>
              <li aria-hidden="true">/</li>
              <li className="text-slate-700">Temas de discursos</li>
            </ol>
          </nav>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            Temas de discursos
          </h1>
          <p className="mt-1 text-sm font-medium text-slate-500">
            Gerencie os temas disponíveis para os discursos.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModal({ modo: "criar" })}
          className="inline-flex h-11 items-center justify-center gap-2 self-start rounded-xl bg-gradient-to-r from-blue-700 via-blue-600 to-blue-500 px-5 text-sm font-semibold text-white shadow-md shadow-blue-600/25 transition-all duration-300 ease-smooth hover:-translate-y-0.5 hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50 focus-visible:ring-offset-2 active:scale-[0.98] sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          Novo tema
        </button>
      </div>

      {/* Barra de busca e filtros */}
      <div className="mb-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar por número ou tema..."
              aria-label="Buscar temas"
              className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 text-base text-slate-900 placeholder:text-slate-400 transition-all duration-300 ease-smooth hover:border-slate-300 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10 sm:text-sm"
            />
          </div>
          <div
            role="group"
            aria-label="Filtrar temas"
            className="flex rounded-xl border border-slate-200 bg-slate-50 p-1"
          >
            {FILTROS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFiltro(f.id)}
                aria-pressed={filtro === f.id}
                className={`rounded-lg px-3 py-2 text-sm font-semibold transition-all duration-300 ease-smooth focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 ${
                  filtro === f.id
                    ? "bg-white text-blue-700 shadow-sm"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                {f.label}
                <span className="ml-1.5 text-xs font-medium text-slate-400">
                  {contadores[f.id]}
                </span>
              </button>
            ))}
          </div>
        </div>
        <p className="mt-3 text-xs font-medium text-slate-500">
          {filtrados.length}{" "}
          {filtrados.length === 1 ? "resultado" : "resultados"}
        </p>
      </div>

      {/* Estados e listagem */}
      {erroLeitura ? (
        <div className="flex flex-col items-center rounded-3xl border border-red-100 bg-red-50/60 px-6 py-12 text-center">
          <p className="text-sm font-medium text-red-700">{erroLeitura}</p>
          <button
            type="button"
            onClick={tentarNovamente}
            className="mt-4 inline-flex h-10 items-center gap-2 rounded-xl border border-red-200 bg-white px-4 text-sm font-semibold text-red-700 transition-all duration-300 ease-smooth hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/40 active:scale-[0.98]"
          >
            <RefreshCw className="h-4 w-4" />
            Tentar novamente
          </button>
        </div>
      ) : temas === null ? (
        <ul className="space-y-3" aria-label="Carregando temas">
          {Array.from({ length: 6 }).map((_, i) => (
            <li
              key={i}
              className="animate-pulse rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-slate-200" />
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 w-2/3 rounded bg-slate-200" />
                  <div className="h-3 w-1/3 rounded bg-slate-200" />
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : filtrados.length === 0 ? (
        <div className="flex flex-col items-center rounded-3xl border border-slate-200 bg-white px-6 py-14 text-center shadow-sm">
          {temFiltroAtivo ? (
            <>
              <SearchX className="mb-4 h-10 w-10 text-slate-300" />
              <h2 className="text-base font-bold text-slate-800">
                Nenhum tema encontrado
              </h2>
              <p className="mt-1 max-w-sm text-sm font-medium text-slate-500">
                Tente ajustar a busca ou os filtros para encontrar o tema
                desejado.
              </p>
              <button
                type="button"
                onClick={() => {
                  setBusca("");
                  setFiltro("todos");
                }}
                className="mt-5 h-10 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-600 transition-all duration-300 ease-smooth hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 active:scale-[0.98]"
              >
                Limpar filtros
              </button>
            </>
          ) : (
            <>
              <FileText className="mb-4 h-10 w-10 text-slate-300" />
              <h2 className="text-base font-bold text-slate-800">
                Nenhum tema cadastrado
              </h2>
              <p className="mt-1 max-w-sm text-sm font-medium text-slate-500">
                Comece cadastrando o primeiro tema de discurso.
              </p>
              <button
                type="button"
                onClick={() => setModal({ modo: "criar" })}
                className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-blue-700 via-blue-600 to-blue-500 px-4 text-sm font-semibold text-white shadow-md shadow-blue-600/25 transition-all duration-300 ease-smooth hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50 active:scale-[0.98]"
              >
                <Plus className="h-4 w-4" />
                Novo tema
              </button>
            </>
          )}
        </div>
      ) : (
        <>
          {/* Mobile: cartões */}
          <ul className="space-y-3 sm:hidden">
            {filtrados.map((tema) => (
              <TemaItem
                key={tema.numero}
                tema={tema}
                acaoPendente={acaoPendente === tema.numero}
                onEditar={() => setModal({ modo: "editar", tema })}
                onToggleBloqueio={() => void handleToggle(tema)}
              />
            ))}
          </ul>

          {/* Desktop: tabela */}
          <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm sm:block">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <th scope="col" className="px-4 py-3">Nº</th>
                  <th scope="col" className="px-4 py-3">Tema</th>
                  <th scope="col" className="px-4 py-3">Últimas datas</th>
                  <th scope="col" className="px-4 py-3">Status</th>
                  <th scope="col" className="px-4 py-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody>
                {filtrados.map((tema) => (
                  <tr
                    key={tema.numero}
                    className={`border-b border-slate-100 transition-colors duration-200 last:border-0 hover:bg-slate-50/60 ${
                      tema.bloqueado ? "opacity-60" : ""
                    }`}
                  >
                    <td className="px-4 py-3">
                      <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-sm font-extrabold text-blue-700">
                        {tema.numero}
                      </span>
                    </td>
                    <td className="max-w-md px-4 py-3 font-medium text-slate-800">
                      {tema.tema}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      <UltimasDatas numero={tema.numero} />
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge bloqueado={tema.bloqueado} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end">
                        <AcoesTema
                          tema={tema}
                          desabilitado={acaoPendente === tema.numero}
                          onEditar={() => setModal({ modo: "editar", tema })}
                          onToggleBloqueio={() => void handleToggle(tema)}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <TemaFormModal
        aberto={modal !== null}
        modo={modal?.modo ?? "criar"}
        tema={modal?.modo === "editar" ? modal.tema : null}
        proximoNumero={proximoNumero}
        onFechar={() => setModal(null)}
      />
    </div>
  );
}
