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
      <UserRound size={size} strokeWidth={strokeWidth} aria-hidden="true" />
      <Plane
        aria-hidden="true"
        size={aviao}
        strokeWidth={2.5}
        className="absolute -bottom-1 -right-1 text-brand drop-shadow-[0_1px_1px_rgba(255,255,255,0.9)]"
      />
    </span>
  );
}
