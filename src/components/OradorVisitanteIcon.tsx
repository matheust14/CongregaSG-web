import { Plane, UserRound } from "lucide-react";

interface OradorVisitanteIconProps {
  size?: number;
  strokeWidth?: number;
  className?: string;
  "aria-hidden"?: boolean | "true" | "false";
}

/**
 * Ícone de orador visitante: boneco (UserRound) com o avião
 * sobreposto no canto inferior direito, no mesmo estilo de traço.
 */
export default function OradorVisitanteIcon({
  size = 18,
  strokeWidth = 1.75,
  className = "",
  ...rest
}: OradorVisitanteIconProps) {
  const aviao = Math.max(12, Math.round(size * 0.68));
  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center ${className}`}
      style={{ width: size, height: size }}
      {...rest}
    >
      <span
        aria-hidden="true"
        className="absolute -bottom-1.5 -right-1.5 flex items-center justify-center rounded-full border border-line bg-white shadow-sm"
        style={{ width: aviao + 4, height: aviao + 4 }}
      >
        <Plane
          size={aviao}
          strokeWidth={2}
          fill="currentColor"
          className="text-brand"
        />
      </span>
      <UserRound size={size} strokeWidth={strokeWidth} aria-hidden="true" />
    </span>
  );
}
