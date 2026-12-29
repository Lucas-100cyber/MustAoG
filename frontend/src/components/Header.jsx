import { AnimatePresence, motion } from "framer-motion";
import { Bell, Moon, Search, Sun } from "lucide-react";
import { useCallback, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import useTheme from "../hooks/useTheme";
import useUnreadNotifications from "../hooks/useUnreadNotifications";
import logo from "../assets/logo.jpeg";

import MenuButton from "./MenuButton.jsx";
import MenuPanel from "./MenuPanel.jsx";

export default function Header({
  portalLabel = "MEMBER PORTAL",
  onMenu,
  menuOpen: controlledMenuOpen = false,
  leading,
  actions,
  className = "",
  showSearch = false,
  searchOpen = false,
  search = "",
  onSearchToggle,
  onSearchChange,
  onNotifications,
  showNotifications = true,
}) {
  const navigate = useNavigate();
  const [localMenuOpen, setLocalMenuOpen] = useState(false);
  const menuOpen = onMenu ? controlledMenuOpen : localMenuOpen;
  const { unreadCount, markRead } = useUnreadNotifications();
  const { theme, toggleTheme } = useTheme();

  const handleMenuToggle = useCallback(() => {
    if (onMenu) {
      onMenu(!menuOpen);
      return;
    }
    setLocalMenuOpen((open) => !open);
  }, [menuOpen, onMenu]);

  const handleMenuClose = useCallback(() => {
    if (onMenu) {
      onMenu(false);
      return;
    }
    setLocalMenuOpen(false);
  }, [onMenu]);

  const handleNavigate = useCallback(
    (item) => {
      setLocalMenuOpen(false);

      if (typeof item === "object" && item.href) {
        navigate(item.href);
      }
    },
    [navigate]
  );

  const handleProfile = useCallback(() => {
    setLocalMenuOpen(false);
    navigate("/member/profile");
  }, [navigate]);

  const handleNotifications = () => {
    markRead();

    if (onNotifications) {
      onNotifications();
    } else {
      navigate("/member/notifications");
    }
  };

  return (
    <>
      <header
        className={`app-navbar sticky top-3 ${menuOpen ? "z-[80]" : "z-40"} mx-3 mt-3 rounded-full border px-3 py-2 text-white shadow-xl shadow-indigo-950/15 backdrop-blur-2xl transition-colors sm:mx-6 sm:px-5 lg:mx-8 ${className}`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {leading || (
              <MenuButton
                onClick={handleMenuToggle}
                open={menuOpen}
                className="rounded-full p-2 text-white/80 hover:bg-white/10 hover:text-white"
              />
            )}
            <Link to="/" className="flex items-center gap-2.5 rounded-xl" aria-label="MUST Assemblies of God home">
              <img src={logo} alt="" className="h-10 w-10 rounded-full border border-white/15 object-cover shadow-sm" />
              <span>
                <span className="block text-sm font-extrabold tracking-tight">
                  MUST <span className="font-black text-indigo-300">AoG</span>
                </span>
                <span className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-white/55">
                  {portalLabel}
                </span>
              </span>
            </Link>
          </div>

          <div className="flex items-center gap-1">
            {showSearch && (
              <button
                type="button"
                onClick={onSearchToggle}
                aria-label="Search"
                className="rounded-full p-2.5 text-white/75 transition hover:bg-white/10 hover:text-white"
              >
                <Search size={20} />
              </button>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="rounded-full p-2.5 text-white/75 transition hover:bg-white/10 hover:text-white"
            >
              {theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}
            </button>

            {showNotifications && (
              <button
                type="button"
                onClick={handleNotifications}
                aria-label={`${unreadCount} unread notifications`}
                className="relative rounded-full p-2.5 text-white/75 transition hover:bg-white/10 hover:text-white"
              >
                <Bell size={20} />
                {unreadCount > 0 && (
                  <span                   className="absolute -right-0.5 -top-0.5 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-extrabold text-white ring-2 ring-[#0c0d12]">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </button>
            )}

            {actions}
          </div>
        </div>

        <AnimatePresence>
          {searchOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3, ease: "easeInOut" }}
              className="overflow-hidden"
            >
              <div className="relative mt-3">
                <Search
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  value={search}
                  onChange={(event) => onSearchChange?.(event.target.value)}
                  placeholder="Search services..."
                  className="w-full rounded-2xl border border-[#e5e7eb] bg-[#f8f9fb] py-3 pl-11 pr-4 text-sm outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15 dark:border-white/10 dark:bg-slate-900 dark:text-white"
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {!onMenu && (
        <MenuPanel
          open={menuOpen}
          onClose={handleMenuClose}
          activeItem="Dashboard"
          onProfile={handleProfile}
          items={[
            { label: "Dashboard", href: "/superadmin" },
            { label: "Settings", href: "/member/settings" },
          ]}
          onNavigate={handleNavigate}
        />
      )}
    </>
  );
}
