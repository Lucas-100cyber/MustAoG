import { ChevronRight } from "lucide-react";

export default function SectionHeading({ title, subtitle, action, onAction }) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4">
      <div className="min-w-0">
        <div className="flex items-center gap-2.5">
          <span className="h-4 w-1 rounded-full bg-gradient-to-b from-indigo-400 to-indigo-700" />
          <h2 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {title}
          </h2>
        </div>
        {subtitle && (
          <p className="mt-1 pl-3.5 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
            {subtitle}
          </p>
        )}
      </div>

      {action && (
        <button
          type="button"
          onClick={onAction}
          className="group flex shrink-0 items-center gap-1 rounded-full border border-transparent px-3 py-1.5 text-sm font-bold text-indigo-700 transition hover:border-indigo-100 hover:bg-indigo-50 hover:text-indigo-800 dark:text-indigo-300 dark:hover:border-white/10 dark:hover:bg-white/10 dark:hover:text-indigo-200"
        >
          {action}
          <ChevronRight
            size={16}
            className="transition-transform duration-150 group-hover:translate-x-0.5"
          />
        </button>
      )}
    </div>
  );
}
