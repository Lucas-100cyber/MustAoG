import { Bell, Menu } from "lucide-react";
import useScollDirection from "../hooks/useScrollDirection";
import useTheme from "../hooks/useTheme.js";

export default function Header() {
  const { theme } = useTheme();
  const { direction, isAtTop, isScrolling } = useScollDirection();
  const isVisible = isAtTop || direction === "up" || (!isScrolling);
  const isDark = theme === "dark";

  return (
    <header
      className={`sticky top-0 z-50 flex items-center justify-end gap-2 px-4 py-3 transition-colors ${
        isVisible ? "opacity-100" : "pointer-events-none opacity-0"
      } ${isDark ? "border-b border-gray-800 bg-gray-900 text-white" : "border-b border-gray-200 bg-white text-gray-900"}`}
    >
      <Bell
        size={24}
        className={`h-9 w-9 rounded-full p-2 transition-colors ${isDark ? "text-white hover:bg-white/10" : "text-gray-900 hover:bg-gray-100"}`}
      />
      <Menu
        size={24}
        className={`h-9 w-9 rounded-full p-2 transition-colors ${isDark ? "text-white hover:bg-white/10" : "text-gray-900 hover:bg-gray-100"}`}
      />
    </header>
  );
}