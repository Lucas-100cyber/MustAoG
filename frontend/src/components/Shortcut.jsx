import { motion } from "framer-motion";

function Shortcut({ icon: Icon, label, color, onClick }) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.94 }}
      onClick={onClick}
      className="group flex min-w-0 flex-col items-center gap-2.5"
    >
      <div
        className={`flex h-14 w-14 items-center justify-center rounded-[20px] ${color} shadow-sm ring-1 ring-inset ring-black/[0.04] transition-transform duration-200 group-hover:-translate-y-0.5 dark:ring-white/[0.06]`}
      >
        <Icon size={22} strokeWidth={2} />
      </div>

      <span className="text-center text-xs font-semibold tracking-tight text-slate-700 dark:text-slate-200">
        {label}
      </span>
    </motion.button>
  );
}
export default Shortcut;