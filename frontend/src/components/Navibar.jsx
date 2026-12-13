import {
  CalendarDays,
  Home,
  Megaphone,
  UserRound,
} from "lucide-react";
import { motion } from "framer-motion";
import { NavLink, useLocation } from "react-router-dom";

const memberNavItems = [
  { label: "Home", icon: Home, href: "/member/home" },
  { label: "Services", icon: CalendarDays, href: "/member/home" },
  { label: "Announcements", icon: Megaphone, href: "/member/home" },
  { label: "Profile", icon: UserRound, href: "/member/profile" },
];

export default function Navibar({ activeTab, onNavigate, items }) {
  const { pathname } = useLocation();
  const navItems = items || memberNavItems;

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200/70 bg-white/90 px-2 pb-[max(env(safe-area-inset-bottom),8px)] pt-2 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/90">
      <div className="mx-auto flex max-w-lg items-center justify-around">
        {navItems.map(({ label, icon: Icon, href }) => {
          const active =
            activeTab === label ||
            (!activeTab &&
              (items
                ? pathname === href
                : (label === "Home" && pathname === "/member/home") ||
                  (label === "Profile" &&
                    (pathname === "/member/profile" ||
                      pathname === "/member/dashboard/profile"))));

          const content = (
            <>
              {active && (
                <motion.div
                  layoutId="active-navigation"
                  className="absolute inset-x-1 top-0 h-full rounded-2xl bg-emerald-50 dark:bg-emerald-950/70"
                  transition={{ type: "spring", stiffness: 400, damping: 32 }}
                />
              )}
              <Icon
                size={21}
                className={`relative z-10 ${
                  active
                    ? "text-emerald-700 dark:text-emerald-300"
                    : "text-slate-400"
                }`}
              />
              <span
                className={`relative z-10 text-[10px] font-bold ${
                  active
                    ? "text-emerald-800 dark:text-emerald-300"
                    : "text-slate-500"
                }`}
              >
                {label}
              </span>
            </>
          );

          const className =
            "relative flex min-w-[68px] flex-col items-center gap-1 rounded-2xl px-3 py-2";

          if (activeTab) {
            return (
              <button
                key={label}
                type="button"
                onClick={() => onNavigate?.(label)}
                className={className}
              >
                {content}
              </button>
            );
          }

          return (
            <NavLink key={label} to={href} className={className}>
              {content}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
