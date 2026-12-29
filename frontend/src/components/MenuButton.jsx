import { Menu, X } from "lucide-react";

export default function MenuButton({
  onClick,
  className = "",
  size = 22,
  children,
  open = false,
  label = open ? "Close menu" : "Open menu",
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        className ||
        "rounded-full p-2 text-slate-700 hover:bg-[#f3f4f6] dark:text-white dark:hover:bg-slate-800"
      }
      aria-label={label}
    >
      {open ? <X size={size} /> : <Menu size={size} />}
      {children}
    </button>
  );
}
