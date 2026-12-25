import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CalendarDays } from "lucide-react";
import BottomSheet from "../BottomSheet";
import DatePicker, { type DatePickerProps } from "./DatePicker";
import { formatarDataPorExtenso } from "../../utils/datas";

interface DateFieldProps
  extends Omit<DatePickerProps, "onFechar" | "rotulo"> {
  id: string;
  rotulo: string;
  obrigatorio?: boolean;
  placeholder?: string;
  /** Mensagem de erro exibida abaixo do campo. */
  erro?: string;
  className?: string;
}

function useEhMobile(): boolean {
  const [mobile, setMobile] = useState(
    () => window.matchMedia("(max-width: 767px)").matches,
  );
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const aoMudar = () => setMobile(mq.matches);
    mq.addEventListener("change", aoMudar);
    return () => mq.removeEventListener("change", aoMudar);
  }, []);
  return mobile;
}

/**
 * Campo de data clicável: mostra a data por extenso e abre o DatePicker.
 * No celular abre um painel (BottomSheet) subindo de baixo;
 * no computador, um popover ancorado ao campo.
 * Fecha ao escolher, clicar fora ou apertar Esc.
 */
export default function DateField({
  id,
  rotulo,
  obrigatorio = false,
  placeholder = "Selecionar data",
  value,
  onChange,
  opcional = false,
  ocupadas,
  destacadas,
  desabilitar,
  erro,
  className = "",
}: DateFieldProps) {
  const [aberto, setAberto] = useState(false);
  const mobile = useEhMobile();
  const gatilhoRef = useRef<HTMLButtonElement>(null);
  const painelRef = useRef<HTMLDivElement>(null);

  const fechar = () => {
    setAberto(false);
    // Devolve o foco ao campo após o fechamento
    requestAnimationFrame(() => gatilhoRef.current?.focus());
  };

  // Esc fecha o popover (o BottomSheet já trata Esc internamente)
  useEffect(() => {
    if (!aberto || mobile) return;
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === "Escape") fechar();
    };
    document.addEventListener("keydown", aoTeclar);
    return () => document.removeEventListener("keydown", aoTeclar);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aberto, mobile]);

  // Clique fora fecha o popover
  useEffect(() => {
    if (!aberto || mobile) return;
    const aoClicar = (e: MouseEvent) => {
      const alvo = e.target as Node;
      if (
        painelRef.current &&
        !painelRef.current.contains(alvo) &&
        gatilhoRef.current &&
        !gatilhoRef.current.contains(alvo)
      ) {
        fechar();
      }
    };
    document.addEventListener("mousedown", aoClicar);
    return () => document.removeEventListener("mousedown", aoClicar);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aberto, mobile]);

  const picker = (
    <DatePicker
      value={value}
      onChange={onChange}
      opcional={opcional}
      ocupadas={ocupadas}
      destacadas={destacadas}
      desabilitar={desabilitar}
      rotulo={rotulo}
      onFechar={fechar}
    />
  );

  return (
    <div className={`relative ${className}`}>
      <span
        id={`${id}-rotulo`}
        className="text-sm font-semibold text-ink"
      >
        {rotulo}
        {obrigatorio && <span className="text-danger"> *</span>}
      </span>

      <button
        ref={gatilhoRef}
        id={id}
        type="button"
        aria-labelledby={`${id}-rotulo`}
        aria-haspopup="dialog"
        aria-expanded={aberto}
        aria-invalid={erro ? true : undefined}
        onClick={() => setAberto((a) => !a)}
        className={`mt-2 flex h-12 w-full items-center gap-3 rounded-2xl border bg-slate-50 px-4 text-left text-[15px] transition-[border-color,background-color,box-shadow] duration-200 focus:outline-none focus:ring-4 ${
          erro
            ? "border-danger/50 focus:border-danger focus:bg-white focus:ring-danger/10"
            : "border-slate-200 focus:border-brand focus:bg-white focus:ring-brand/10"
        }`}
      >
        <CalendarDays
          size={18}
          className={`shrink-0 ${value ? "text-brand" : "text-ink-faint"}`}
          aria-hidden="true"
        />
        <span
          className={`min-w-0 flex-1 truncate ${value ? "font-medium text-ink" : "text-ink-faint"}`}
        >
          {value ? formatarDataPorExtenso(value) : placeholder}
        </span>
      </button>

      {erro && (
        <p role="alert" className="mt-1.5 text-xs font-medium text-danger">
          {erro}
        </p>
      )}

      {/* Painel mobile */}
      {mobile &&
        createPortal(
          <BottomSheet
            aberto={aberto}
            onFechar={fechar}
            rotulo={rotulo}
          >
            <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-6 pt-1">
              {picker}
            </div>
          </BottomSheet>,
          document.body,
        )}

      {/* Popover desktop */}
      {!mobile && aberto && (
        <div
          ref={painelRef}
          className="absolute left-0 right-0 top-full z-50 mt-2 rounded-3xl border border-line bg-white p-4 shadow-[0_12px_40px_rgba(16,24,40,0.16)] animate-scale-in sm:left-0 sm:right-auto sm:w-[21rem]"
        >
          {picker}
        </div>
      )}
    </div>
  );
}
