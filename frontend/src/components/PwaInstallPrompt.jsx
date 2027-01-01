import { useEffect, useState } from "react";
import { Download, Share, Smartphone, X } from "lucide-react";
import { useLocation } from "react-router-dom";

const HIDDEN_KEY = "must-aog-install-prompt-hidden";

function isStandaloneMode() {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true
  );
}

function isIosDevice() {
  if (typeof navigator === "undefined") return false;
  const userAgent = navigator.userAgent || "";
  return (
    /iphone|ipad|ipod/i.test(userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
}

export default function PwaInstallPrompt() {
  const { pathname } = useLocation();
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [visible, setVisible] = useState(false);
  const [showIosSteps, setShowIosSteps] = useState(false);

  useEffect(() => {
    if (isStandaloneMode() || sessionStorage.getItem(HIDDEN_KEY) === "1") {
      return undefined;
    }

    let iosTimer;
    const handleBeforeInstallPrompt = (event) => {
      event.preventDefault();
      setDeferredPrompt(event);
      setVisible(true);
    };
    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setVisible(false);
      setShowIosSteps(false);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    if (isIosDevice()) {
      iosTimer = window.setTimeout(() => setVisible(true), 1800);
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
      window.clearTimeout(iosTimer);
    };
  }, []);

  const dismiss = () => {
    sessionStorage.setItem(HIDDEN_KEY, "1");
    setVisible(false);
    setShowIosSteps(false);
  };

  const install = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      try {
        await deferredPrompt.userChoice;
      } finally {
        setDeferredPrompt(null);
        setVisible(false);
      }
      return;
    }
    setShowIosSteps(true);
  };

  if (!visible || pathname === "/notebook" || pathname.startsWith("/tools/")) {
    return null;
  }

  const hasNativePrompt = Boolean(deferredPrompt);
  const isIos = !hasNativePrompt && isIosDevice();
  const aboveMobileNav = !["/", "/login", "/register"].includes(pathname);

  return (
    <aside
      role="region"
      aria-label="Install MustAG app"
      className={`fixed inset-x-3 z-[60] mx-auto max-w-md rounded-3xl border border-[var(--app-border)] bg-[var(--app-surface)] p-3.5 shadow-[0_18px_50px_-18px_rgba(15,23,42,0.45)] lg:inset-x-auto lg:bottom-5 lg:left-[17rem] lg:mx-0 ${
        aboveMobileNav
          ? "bottom-[calc(max(env(safe-area-inset-bottom),0.75rem)+5.5rem)]"
          : "bottom-[max(env(safe-area-inset-bottom),1rem)]"
      }`}
    >
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-200">
          {isIos ? <Smartphone size={19} /> : <Download size={19} />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-extrabold text-[var(--app-text)]">
            Install the MustAG app
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-[var(--app-muted)]">
            {hasNativePrompt
              ? "Add MustAG to your home screen for quick,native feel access."
              : "Add MustAG to your Home Screen for quick,native feel access."}
          </p>
        </div>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss install prompt"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--app-muted)] transition hover:bg-black/5 hover:text-[var(--app-text)] dark:hover:bg-white/10"
        >
          <X size={16} />
        </button>
      </div>

      {showIosSteps && (
        <ol className="mt-3 space-y-1.5 rounded-2xl bg-[var(--app-bg)] p-3 text-xs leading-relaxed text-[var(--app-text)]">
          <li className="flex items-center gap-2">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-[10px] font-black text-indigo-700 dark:bg-indigo-950 dark:text-indigo-200">
              1
            </span>
            Tap the <Share size={13} className="inline text-indigo-600 dark:text-indigo-300" /> Share button in your browser.
          </li>
          <li className="flex items-center gap-2">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-[10px] font-black text-indigo-700 dark:bg-indigo-950 dark:text-indigo-200">
              2
            </span>
            Choose <strong>Add to Home Screen</strong>, then tap Add.
          </li>
        </ol>
      )}

      <div className="mt-3 flex items-center gap-2">
        <button
          type="button"
          onClick={showIosSteps ? dismiss : install}
          className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-full bg-indigo-700 px-4 text-sm font-bold text-white transition hover:bg-indigo-800"
        >
          {!showIosSteps && <Download size={15} />}
          {hasNativePrompt ? "Install app" : showIosSteps ? "Got it" : "How to install"}
        </button>
        <button
          type="button"
          onClick={dismiss}
          className="inline-flex h-10 items-center justify-center rounded-full border border-[var(--app-border)] bg-[var(--app-bg)] px-4 text-sm font-semibold text-[var(--app-muted)] transition hover:text-[var(--app-text)]"
        >
          Not now
        </button>
      </div>
    </aside>
  );
}
