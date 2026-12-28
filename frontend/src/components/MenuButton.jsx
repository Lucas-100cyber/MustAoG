import { Menu } from "lucide-react";

export default function MenuButton({
  onClick,
  className = "",
  size = 22,
  children,
  label = "Open menu",
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        className ||
        "rounded-full p-2 text-slate-700 hover:bg-[#f0effa] dark:text-white dark:hover:bg-slate-800"
      }
      aria-label={label}
    >
      <Menu size={size} />
      {children}
    </button>
  );
}
