import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar.jsx";

export default function EmbeddedTool({ title, url }) {
  const navigate = useNavigate();

  return (
    <>
      <Sidebar title={title} backPath="/more" />
      <div className="app-shell fixed inset-0 z-30 flex h-dvh w-full flex-col overflow-hidden bg-[var(--app-bg)] text-[var(--app-text)] lg:left-64 lg:w-auto">
        <header className="flex shrink-0 items-center gap-3 border-b border-[var(--app-border)] bg-[var(--app-surface)] px-3 py-2.5 sm:px-5 lg:hidden">
        <button
          type="button"
          onClick={() => navigate("/more")}
          aria-label={`Back from ${title}`}
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--app-border)] bg-[var(--app-bg)] text-[var(--app-muted)] transition hover:border-indigo-200 hover:text-indigo-600 active:scale-95 dark:hover:border-indigo-500/40 dark:hover:text-indigo-300"
        >
          <ArrowLeft size={19} strokeWidth={2} />
        </button>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--app-muted)]">
            In app
          </p>
          <h1 className="truncate text-base font-extrabold tracking-tight">{title}</h1>
        </div>
      </header>

      <div className="relative min-h-0 flex-1 overflow-hidden bg-white">
        <div className="embedded-tool-bottom-space absolute inset-0 bg-white">
          <iframe
            title={title}
            src={url}
            className="block h-full w-full border-0 bg-white"
            allow="accelerometer; autoplay; clipboard-read; clipboard-write; fullscreen; microphone; camera"
            allowFullScreen
            referrerPolicy="no-referrer-when-downgrade"
            sandbox="allow-scripts allow-same-origin allow-forms allow-modals allow-downloads allow-presentation"
          />
        </div>
      </div>
      </div>
    </>
  );
}
