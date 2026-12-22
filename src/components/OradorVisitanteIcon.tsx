import { Plane, UserRound } from "lucide-react";

interface OradorVisitanteIconProps {
  size?: number;
  strokeWidth?: number;
  className?: string;
  "aria-hidden"?: boolean | "true" | "false";
}

/**
 * Ícone de orador visitante: boneco (UserRound) com um pequeno
 * avião em badge no canto inferior direito.
 */
export default function OradorVisitanteIcon({
  size = 18,
  strokeWidth = 1.75,
  className = "",
  ...rest
}: OradorVisitanteIconProps) {
  const badge = Math.max(11, Math.round(size * 0.45));
  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center ${className}`}
      style={{ width: size, height: size }}
      {...rest}
    >
      <UserRound size={size} strokeWidth={strokeWidth} aria-hidden="true" />
      <span
        aria-hidden="true"
        className="absolute -bottom-0.5 -right-0.5 flex items-center justify-center rounded-full border border-white bg-brand text-white shadow-sm"
        style={{ width: badge, height: badge }}
      >
        <Plane
          size={Math.round(badge * 0.6)}
          strokeWidth={2.5}
          fill="currentColor"
        />
      </span>
    </span>
  );
}
