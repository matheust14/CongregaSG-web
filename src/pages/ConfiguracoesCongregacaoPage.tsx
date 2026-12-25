import { useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Building2,
  CalendarClock,
  ChevronDown,
  FileText,
  Hash,
  MapPin,
} from "lucide-react";
import { usePageMeta } from "../hooks/usePageMeta";

const DIAS_SEMANA = [
  "Domingo",
  "Segunda-feira",
  "Terça-feira",
  "Quarta-feira",
  "Quinta-feira",
  "Sexta-feira",
  "Sábado",
];

const CLASSE_CAMPO =
  "h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 pl-4 pr-11 text-[15px] text-ink placeholder:text-slate-400 transition-[border-color,background-color,box-shadow] duration-200 focus:border-brand focus:bg-white focus:outline-none focus:ring-4 focus:ring-brand/10";

function CampoComIcone({
  id,
  rotulo,
  placeholder,
  icone: Icone,
  children,
}: {
  id: string;
  rotulo: string;
  placeholder: string;
  icone: typeof Building2;
  children?: ReactNode;
}) {
  return (
    <div>
      <label
        htmlFor={id}
        className="text-[11px] font-bold uppercase tracking-wide text-ink-faint"
      >
        {rotulo}
      </label>
      <div className="relative mt-1.5">
        {children ?? (
          <input
            id={id}
            type="text"
            placeholder={placeholder}
            autoComplete="off"
            className={CLASSE_CAMPO}
          />
        )}
        <Icone
          size={18}
          className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-brand"
          aria-hidden="true"
        />
      </div>
    </div>
  );
}

function SeletorDia({ id, rotulo }: { id: string; rotulo: string }) {
  return (
    <div>
      <label
        htmlFor={id}
        className="text-[11px] font-bold uppercase tracking-wide text-ink-faint"
      >
        {rotulo}
      </label>
      <div className="relative mt-1.5">
        <select
          id={id}
          defaultValue=""
          className={`${CLASSE_CAMPO} appearance-none`}
        >
          <option value="" disabled>
            Selecione o dia
          </option>
          {DIAS_SEMANA.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
        <ChevronDown
          size={18}
          className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-brand"
          aria-hidden="true"
        />
      </div>
    </div>
  );
}

function HorarioReuniao({
  titulo,
  idPrefixo,
}: {
  titulo: string;
  idPrefixo: string;
}) {
  return (
    <div className="rounded-3xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_rgba(16,24,40,0.06)]">
      <p className="text-sm font-bold text-ink">{titulo}</p>
      <div className="mt-4 flex flex-col gap-4">
        <SeletorDia id={`${idPrefixo}-dia`} rotulo="Dia" />
        <CampoComIcone
          id={`${idPrefixo}-horario`}
          rotulo="Horário"
          placeholder="Ex.: 19:30"
          icone={CalendarClock}
        >
          <input
            id={`${idPrefixo}-horario`}
            type="time"
            className={CLASSE_CAMPO}
          />
        </CampoComIcone>
      </div>
    </div>
  );
}

export default function ConfiguracoesCongregacaoPage() {
  usePageMeta("Configurações da Congregação");
  const navigate = useNavigate();
  const [aba, setAba] = useState<"dados" | "horarios">("dados");

  const aoVoltar = () => {
    const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0;
    if (idx > 0) navigate(-1);
    else navigate("/configuracoes");
  };

  return (
    <div className="animate-fade-up min-h-dvh bg-page">
      <header className="fixed inset-x-0 top-0 z-30 border-b border-line bg-white/80 backdrop-blur-md">
        <div className="flex h-16 w-full items-center gap-3 px-4">
          <button
            type="button"
            onClick={aoVoltar}
            aria-label="Voltar"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] text-ink transition-[background-color,color,transform] duration-(--dur-fast) ease-(--ease-out) hover:bg-brand hover:text-white focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/35 active:scale-95"
          >
            <ArrowLeft size={20} strokeWidth={2} />
          </button>
          <h1 className="text-lg font-semibold tracking-tight text-ink focus:outline-none">
            Configurações da Congregação
          </h1>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-col gap-4 px-4 pb-[140px] pt-24">
        {/* Abas */}
        <div
          role="tablist"
          aria-label="Seções de configurações da congregação"
          className="flex gap-1 rounded-full border border-line bg-white/70 p-1 shadow-sm backdrop-blur"
        >
          {(
            [
              { id: "dados", label: "Dados da Congregação", Icon: Building2 },
              { id: "horarios", label: "Horários da Reunião", Icon: CalendarClock },
            ] as const
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={aba === id}
              onClick={() => setAba(id)}
              className={`flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full px-2 text-xs font-semibold transition-[background-color,color,box-shadow] duration-(--dur-fast) ease-(--ease-out) sm:text-sm ${
                aba === id
                  ? "bg-brand text-white shadow-sm"
                  : "text-ink-soft hover:text-ink"
              }`}
            >
              <Icon size={15} strokeWidth={1.75} aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>

        {aba === "dados" ? (
          <section
            role="tabpanel"
            aria-label="Dados da congregação"
            className="animate-fade-up flex flex-col gap-4"
          >
            <div className="rounded-3xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_rgba(16,24,40,0.06)]">
              <p className="mb-4 flex items-center gap-2 text-sm font-bold text-ink">
                <Building2 size={16} className="text-brand" aria-hidden="true" />
                Identificação
              </p>
              <div className="flex flex-col gap-4">
                <CampoComIcone
                  id="cong-nome"
                  rotulo="Nome da Congregação"
                  placeholder="Ex.: Congregação Sul Guará"
                  icone={FileText}
                />
                <CampoComIcone
                  id="cong-cidade"
                  rotulo="Cidade"
                  placeholder="Ex.: Brasília"
                  icone={MapPin}
                />
                <CampoComIcone
                  id="cong-estado"
                  rotulo="Estado"
                  placeholder="Ex.: DF"
                  icone={MapPin}
                />
                <CampoComIcone
                  id="cong-numero"
                  rotulo="Número da Congregação"
                  placeholder="Ex.: 12345"
                  icone={Hash}
                />
              </div>
            </div>
          </section>
        ) : (
          <section
            role="tabpanel"
            aria-label="Horários da reunião"
            className="animate-fade-up flex flex-col gap-4"
          >
            <HorarioReuniao
              titulo="Reunião do Meio de Semana"
              idPrefixo="meio-semana"
            />
            <HorarioReuniao titulo="Reunião do Fim de Semana" idPrefixo="fim-semana" />
          </section>
        )}
      </main>
    </div>
  );
}
