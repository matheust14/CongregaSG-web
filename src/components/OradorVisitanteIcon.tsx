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
  const aviao = Math.max(10, Math.round(size * 0.55));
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
        strokeWidth={2.25}
        className="absolute -bottom-0.5 -right-0.5 text-brand"
      />
    </span>
  );
}
