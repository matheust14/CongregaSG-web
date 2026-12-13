import { useSyncExternalStore } from "react";
import { WifiOff } from "lucide-react";

function assinar(cb: () => void) {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
}

/** Aviso discreto exibido quando o dispositivo fica sem conexão. */
export default function OfflineBanner() {
  const online = useSyncExternalStore(
    assinar,
    () => navigator.onLine,
    () => true,
  );

  if (online) return null;

  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-0 top-[72px] z-40 flex justify-center px-4"
    >
      <p className="flex items-center gap-2 rounded-full bg-slate-900/90 px-4 py-2 text-xs font-semibold text-white shadow-lg backdrop-blur">
        <WifiOff size={14} aria-hidden="true" />
        Sem conexão com a internet
      </p>
    </div>
  );
}
