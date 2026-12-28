import {
  CalendarDaysIcon,
  MegaphoneIcon,
  UserCircleIcon,
  HomeIcon,
  Cog6ToothIcon,
  BuildingOffice2Icon,
  Squares2X2Icon,
} from "@heroicons/react/24/solid";
import { motion } from "framer-motion";
import { NavLink, useLocation } from "react-router-dom";

const memberNavItems = [
  { label: "Home", icon: HomeIcon, href: "/member/home" },
  { label: "Services", icon: CalendarDaysIcon, href: "/member/home" },
  { label: "Announcements", icon: MegaphoneIcon, href: "/member/home" },
  { label: "Profile", icon: UserCircleIcon, href: "/member/profile" },
];

const iconByLabel = {
  Home: HomeIcon,
  Services: CalendarDaysIcon,
  Announcements: MegaphoneIcon,
  Notifications: MegaphoneIcon,
  Profile: UserCircleIcon,
  Settings: Cog6ToothIcon,
  Department: BuildingOffice2Icon,
  Cell: Squares2X2Icon,
  Dashboard: Squares2X2Icon,
};

export default function Navibar({ activeTab, onNavigate, items }) {
  const { pathname } = useLocation();
  const navItems = items || memberNavItems;

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200/70 bg-white/95 px-2 pb-[max(env(safe-area-inset-bottom),8px)] pt-2 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/95">
      <div className="mx-auto flex max-w-lg items-center justify-around">
        {navItems.map(({ label, href }) => {
          const Icon = iconByLabel[label] || UserCircleIcon;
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
                aria-hidden="true"
                className={`relative z-10 h-5 w-5 ${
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
