
import { AnimatePresence, motion } from "framer-motion";

import {
  Bell,
  Sun,
  Search,
  Moon,
} from "lucide-react";

import { useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";

import useTheme from "../hooks/useTheme";
import useUnreadNotifications from "../hooks/useUnreadNotifications";

import MenuButton from "./MenuButton.jsx";
import MenuPanel from "./MenuPanel.jsx";

export default function Header({
  onMenu,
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

  const [menuOpen, setMenuOpen] = useState(false);

  const { unreadCount, markRead } = useUnreadNotifications();

  const { theme, toggleTheme } = useTheme();

  // Open menu
  const handleMenuOpen = useCallback(() => {
    setMenuOpen(true);
    onMenu?.();
  }, [onMenu]);

  // Close menu
  const handleMenuClose = useCallback(() => {
    setMenuOpen(false);
  }, []);

  // Navigate from menu
  const handleNavigate = useCallback(
    (item) => {
      setMenuOpen(false);

      if (typeof item === "object" && item.href) {
        navigate(item.href);
      }
    },
    [navigate]
  );

  // Open profile
  const handleProfile = useCallback(() => {
    setMenuOpen(false);
    navigate("/member/profile");
  }, [navigate]);

  // Notifications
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
      {/* =================================
          HEADER
      ================================= */}

      <header
        className={`
          sticky top-0 z-40 w-full
          border-b border-slate-200/70
          bg-white/95 px-4 py-3
          text-slate-900 backdrop-blur-xl
          transition-colors
          dark:border-slate-800
          dark:bg-slate-950/95
          dark:text-slate-100
          sm:px-6 lg:px-10
          ${className}
        `}
      >
        <div className="flex items-center justify-between">

          {/* LEFT SIDE */}
          <div className="flex items-center gap-3">
            {leading || (
              <MenuButton onClick={handleMenuOpen} />
            )}
          </div>

          {/* RIGHT SIDE */}
          <div className="flex items-center gap-1">

            {/* SEARCH */}
            {showSearch && (
              <button
                type="button"
                onClick={onSearchToggle}
                aria-label="Search"
                className="
                  rounded-full p-2.5
                  text-slate-600
                  transition hover:bg-slate-100
                  dark:text-slate-300
                  dark:hover:bg-slate-800
                "
              >
                <Search size={20} />
              </button>
            )}

            {/* THEME */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="
                rounded-full p-2.5
                text-slate-600
                transition hover:bg-slate-100
                dark:text-slate-300
                dark:hover:bg-slate-800
              "
            >
              {theme === "dark" ? (
                <Sun size={20} />
              ) : (
                <Moon size={20} />
              )}
            </button>

            {/* NOTIFICATIONS */}
            {showNotifications && (
              <button
                type="button"
                onClick={handleNotifications}
                aria-label={`${unreadCount} unread notifications`}
                className="
                  relative rounded-full p-2.5
                  text-slate-600
                  transition hover:bg-slate-100
                  dark:text-slate-300
                  dark:hover:bg-slate-800
                "
              >
                <Bell size={20} />

                {unreadCount > 0 && (
                  <span
                    className="
                      absolute -right-0.5 -top-0.5
                      flex min-h-5 min-w-5
                      items-center justify-center
                      rounded-full bg-rose-500
                      px-1 text-[10px] font-extrabold
                      text-white ring-2 ring-white
                      dark:ring-slate-950
                    "
                  >
                    {unreadCount > 99
                      ? "99+"
                      : unreadCount}
                  </span>
                )}
              </button>
            )}

            {/* CUSTOM ACTIONS */}
            {actions}
          </div>
        </div>

        {/* =================================
            SEARCH INPUT
        ================================= */}

        <AnimatePresence>
          {searchOpen && (
            <motion.div
              initial={{
                height: 0,
                opacity: 0,
              }}
              animate={{
                height: "auto",
                opacity: 1,
              }}
              exit={{
                height: 0,
                opacity: 0,
              }}
              transition={{
                duration: 0.3,
                ease: "easeInOut",
              }}
              className="overflow-hidden"
            >
              <div className="relative mt-3">
                <Search
                  size={18}
                  className="
                    absolute left-4 top-1/2
                    -translate-y-1/2
                    text-slate-400
                  "
                />

                <input
                  value={search}
                  onChange={(event) =>
                    onSearchChange?.(event.target.value)
                  }
                  placeholder="Search services..."
                  className="
                    w-full rounded-2xl
                    border border-slate-200
                    bg-slate-50 py-3 pl-11 pr-4
                    text-sm outline-none
                    focus:border-emerald-500
                    dark:border-slate-700
                    dark:bg-slate-900
                    dark:text-white
                  "
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* =================================
          NAVIGATION DRAWER
      ================================= */}

      <MenuPanel
        open={menuOpen}
        onClose={handleMenuClose}
        activeItem="Dashboard"
        onProfile={handleProfile}
        items={[
          {
            label: "Dashboard",
            href: "/superadmin",
          },
          {
            label: "Settings",
            href: "/member/settings",
          },
        ]}
        onNavigate={handleNavigate}
      />
    </>
  );
}
