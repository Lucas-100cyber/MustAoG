import { ChevronRight } from "lucide-react";

export default function SectionHeading({ title, subtitle, action, onAction }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-3">
      <div>
        <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
          {title}
        </h2>
        {subtitle && (
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {subtitle}
          </p>
        )}
      </div>

      {action && (
        <button
          onClick={onAction}
          className="flex shrink-0 items-center gap-1 text-sm font-semibold text-emerald-700 dark:text-emerald-400"
        >
          {action}
          <ChevronRight size={16} />
        </button>
      )}
    </div>
  );
}