import { motion, useReducedMotion } from "framer-motion";

function Shortcut({ icon: Icon, label, onClick, badge = 0, badgeLabel = "new", id }) {
  const shouldReduceMotion = useReducedMotion();
  const badgeCount = Number.isFinite(Number(badge))
    ? Math.max(0, Math.floor(Number(badge)))
    : 0;

  return (
    <motion.button
      type="button"
      id={id}
      whileTap={shouldReduceMotion ? undefined : { scale: 0.94 }}
      whileHover={shouldReduceMotion ? undefined : { y: -3 }}
      transition={{ type: "spring", stiffness: 420, damping: 26 }}
      onClick={onClick}
      aria-label={badgeCount > 0 ? `${label}, ${badgeCount} ${badgeLabel}` : label}
      className="group flex min-w-0 flex-col items-center gap-2.5"
    >
      <span className="relative flex h-14 w-14 items-center justify-center rounded-[20px] border border-indigo-100/80 bg-gradient-to-br from-white to-indigo-50 text-indigo-600 shadow-[0_10px_24px_-14px_rgba(81,71,229,0.55)] transition-all duration-200 group-hover:border-indigo-200 group-hover:shadow-[0_14px_28px_-14px_rgba(81,71,229,0.65)] dark:border-white/10 dark:from-white/[0.07] dark:to-indigo-500/10 dark:text-indigo-300">
        <span className="absolute inset-1 rounded-2xl bg-indigo-500/0 blur-md transition-colors duration-300 group-hover:bg-indigo-500/10" />
        <Icon size={22} strokeWidth={1.9} className="relative z-10" />
        {badgeCount > 0 && (
          <span className="absolute -right-1.5 -top-1.5 z-20 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1.5 text-[10px] font-extrabold leading-none text-white shadow-sm ring-2 ring-white dark:ring-[#0c0d12]">
            {badgeCount > 99 ? "99+" : badgeCount}
          </span>
        )}
      </span>
      <span className="text-center text-[11px] font-bold leading-tight tracking-tight text-slate-600 transition-colors group-hover:text-indigo-700 dark:text-slate-300 dark:group-hover:text-indigo-200">
        {label}
      </span>
    </motion.button>
  );
}

export default Shortcut;
