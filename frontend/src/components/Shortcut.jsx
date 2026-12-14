import { motion } from "framer-motion";

function Shortcut({ icon: Icon, label, color, onClick }) {
  return (
    <motion.button
      whileTap={{ scale: 0.94 }}
      onClick={onClick}
      className="group flex min-w-0 flex-col items-center gap-2"
    >
      <div
        className={`flex h-14 w-14 items-center justify-center rounded-[22px] ${color} transition-transform duration-200 group-hover:-translate-y-1`}
      >
        <Icon size={23} strokeWidth={1.8} />
      </div>

      <span className="text-center text-xs font-semibold text-slate-600 dark:text-slate-300">
        {label}
      </span>
    </motion.button>
  );
}
export default Shortcut;