import { useEffect, useState } from "react";
import { WifiOff, X } from "lucide-react";

export default function OfflineBanner() {
  const [online, setOnline] = useState(() =>
    typeof navigator === "undefined" ? true : navigator.onLine,
  );
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const handleOnline = () => {
      setOnline(true);
      setDismissed(false);
    };
    const handleOffline = () => setOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  if (online || dismissed) return null;

  return (
    <div
      role="status"
      className="fixed inset-x-0 top-0 z-[70] flex items-center justify-center gap-2 bg-amber-500 px-4 py-2 text-center text-xs font-extrabold text-amber-950 shadow-lg"
    >
      <WifiOff size={15} aria-hidden="true" />
      <span>
        You are offline. Cached announcements and services remain available;
        changes will need a connection.
      </span>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label="Dismiss offline notice"
        className="ml-1 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-950/10 hover:bg-amber-950/20"
      >
        <X size={14} />
      </button>
    </div>
  );
}
