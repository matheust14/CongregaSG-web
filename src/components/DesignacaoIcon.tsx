import { CalendarDays, UserRound } from "lucide-react";

interface DesignacaoIconProps {
  size?: number;
  strokeWidth?: number;
  className?: string;
  "aria-hidden"?: boolean | "true" | "false";
}

/**
 * Ícone de designação de discursos públicos: boneco (UserRound)
 * com o calendário sobreposto no canto inferior direito,
 * no mesmo estilo de traço do OradorVisitanteIcon.
 */
export default function DesignacaoIcon({
  size = 18,
  strokeWidth = 1.75,
  className = "",
  ...rest
}: DesignacaoIconProps) {
  const calendario = Math.max(12, Math.round(size * 0.68));
  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center ${className}`}
      style={{ width: size, height: size }}
      {...rest}
    >
      <span
        aria-hidden="true"
        className="absolute -bottom-1.5 -right-1.5 flex items-center justify-center rounded-full border border-line bg-white shadow-sm"
        style={{ width: calendario + 4, height: calendario + 4 }}
      >
        <CalendarDays
          size={calendario}
          strokeWidth={2}
          className="text-brand"
        />
      </span>
      <UserRound size={size} strokeWidth={strokeWidth} aria-hidden="true" />
    </span>
  );
}
