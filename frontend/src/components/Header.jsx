import { AnimatePresence, motion } from "framer-motion";
import { Bell, Sun, Search , Moon} from "lucide-react";
import useTheme from "../hooks/useTheme";
import { useEffect } from "react";
import useUnreadNotifications from "../hooks/useUnreadNotifications";
import { useState } from "react";
import MenuButton from "./MenuButton.jsx";
import MenuPanel from "./MenuPanel.jsx";
import { useNavigate } from "react-router-dom";
const initialTab ='';

export default function Header({childrens=[]}){
  const tabs = childrens;
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [search, setSearch] = useState("");

  const [searchOpen, setSearchOpen] = useState(false);
  const [activeTab, setActiveTab] = useState(initialTab);
  const { unreadCount, markRead } = useUnreadNotifications();
  const { theme, toggleTheme } = useTheme();
  useEffect(() => {
    if (activeTab === "Announcements") markRead();
  }, [activeTab, markRead]);


  return (
    <>
    <header className="sticky top-0 z-40 border-b border-slate-200/60 bg-white/85 px-4 py-3 backdrop-blur-xl dark:border-slate-800 no-dark:bg-slate-950/85 sm:px-6 lg:px-10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <MenuButton onClick={() => setMenuOpen(true)} />
              <div>
                <p className="text-sm font-extrabold tracking-tight text-slate-900 dark:text-white">
                  MUST <span className="text-emerald-700 dark:text-emerald-400">AoG</span>
                </p>
                <p className="text-[10px] font-medium tracking-wider text-slate-500">
                  MEMBER PORTAL
                </p>
              </div>
            </div>
              <div className="flex items-center gap-1">
              <button
                onClick={() => setSearchOpen((value) => !value)}
                className="rounded-full p-2.5 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                aria-label="Search"
              >
                <Search size={20} />
              </button>

              <button
                onClick={toggleTheme}
                className="rounded-full p-2.5 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                aria-label="Toggle theme"
              >
                {theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}
              </button>

              <button
                onClick={() => {
                  markRead();
                  navigate("Announcements");
                }}
                className="relative rounded-full p-2.5 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                aria-label={`${unreadCount} unread notifications`}
              >
                <Bell size={20} />
                {unreadCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-extrabold text-white ring-2 ring-white dark:ring-slate-950">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </button>
            </div>
          </div>

          <AnimatePresence>
            {searchOpen && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden"
              >
                <div className="relative mt-3">
                  <Search
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search services..."
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </header>
      <MenuPanel
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        title="MUST AoG"
        subtitle="PLATFORM ADMINISTRATION"
        activeItem="Dashboard"
        onProfile={() => navigate("/member/profile")}
        items={[
          { label: "Dashboard", href: "/superadmin" },
          { label: "Settings", href: "/member/settings" },
        ]}
        onNavigate={(item) => {
          setMenuOpen(false);
          navigate(item.href);
        }}
      />
    </>
  )
}