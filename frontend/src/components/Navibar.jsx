import { House, UsersRound, BookOpenText, LayoutGrid } from "lucide-react";
import { NavLink, useLocation } from "react-router-dom";
import useAuth from "../context/useAuth.js";
import { getRolePaths, isPrimaryRoute } from "../lib/rolePaths.js";
import useUnreadNotifications from "../hooks/useUnreadNotifications.js";
import useDailyDevotionUnread from "../hooks/useDailyDevotionUnread.js";
import { getProfileProgress } from "../lib/profileStatus.js";

function matchesPath(pathname, href) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function Navibar() {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const paths = getRolePaths(user?.role);
  const { unreadCount: inboxUnread } = useUnreadNotifications();
  const { unreadCount: devotionUnread } = useDailyDevotionUnread();
  const progress = getProfileProgress(user);
  const settingsPending = Math.max(0, progress.totalSteps - progress.completedSteps);
  if (!isPrimaryRoute(pathname, user?.role)) return null;

  const navItems = [
    { label: "Home", icon: House, href: paths.home, group: "home", badge: inboxUnread },
    { label: "Cell", icon: UsersRound, href: paths.cell, group: "cell" },
    { label: "Learn", icon: BookOpenText, href: "/learn", group: "learn", badge: devotionUnread },
    { label: "More", icon: LayoutGrid, href: "/more", group: "more", badge: settingsPending },
  ];

  const isActive = ({ href, group }) => {
    if (group === "home") {
      return (
        pathname === href ||
        pathname === `${href}/home` ||
        (href.endsWith("/home") && pathname === href.slice(0, -5))
      );
    }
    if (group === "cell") {
      return (
        matchesPath(pathname, href) ||
        ["/cell", "/cell-admin/cells", "/secretary/cell"].some((cellPath) =>
          matchesPath(pathname, cellPath),
        )
      );
    }
    if (group === "more") {
      return (
        matchesPath(pathname, href) ||
        ["/notebook", "/group-chats"].some((morePath) =>
          matchesPath(pathname, morePath),
        )
      );
    }
    return matchesPath(pathname, href);
  };

  return (
    <nav
      aria-label="Primary navigation"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(env(safe-area-inset-bottom),0.75rem)] pt-2 lg:hidden"
    >
      <div className="nav-dock pointer-events-auto mx-auto flex max-w-md items-center justify-around gap-1 rounded-[26px] border p-1.5">
        {navItems.map(({ label, icon: Icon, href, group, badge = 0 }) => {
          const active = isActive({ href, group });

          return (
            <NavLink
              key={label}
              id={label === "More" ? "quick-more" : undefined}
              to={href}
              aria-current={active ? "page" : undefined}
              className={`relative flex min-w-0 flex-1 flex-col items-center gap-1 rounded-[20px] px-2 py-2.5 transition-colors ${
                active
                  ? "bg-gradient-to-br from-indigo-50 to-indigo-100/80 ring-1 ring-inset ring-indigo-200/60 dark:from-indigo-500/20 dark:to-indigo-500/10 dark:ring-indigo-400/20"
                  : ""
              }`}
            >
              <span className="relative z-10">
                <Icon
                  aria-hidden="true"
                  size={20}
                  strokeWidth={active ? 2.2 : 1.8}
                  className={`transition-colors ${
                    active
                      ? "text-indigo-700 dark:text-indigo-200"
                      : "text-slate-400 dark:text-slate-500"
                  }`}
                />
                {badge > 0 && (
                  <span className="absolute -right-2.5 -top-2 flex min-h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-extrabold leading-none text-white ring-2 ring-white dark:ring-[#0c0d12]">
                    {badge > 99 ? "99+" : badge}
                  </span>
                )}
              </span>
              <span
                className={`relative z-10 text-[10px] font-bold tracking-tight transition-colors ${
                  active
                    ? "text-indigo-800 dark:text-indigo-200"
                    : "text-slate-500 dark:text-slate-400"
                }`}
              >
                {label}
              </span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
