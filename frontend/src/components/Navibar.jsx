import { House, Network, BookOpenText, LayoutGrid } from "lucide-react";
import { NavLink, useLocation } from "react-router-dom";
import useAuth from "../context/useAuth.js";
import { getRolePaths } from "../lib/rolePaths.js";

function matchesPath(pathname, href) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function Navibar() {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const paths = getRolePaths(user?.role);
  const navItems = [
    { label: "Home", icon: House, href: paths.home, group: "home" },
    { label: "Cell", icon: Network, href: paths.cell, group: "cell" },
    { label: "Learn", icon: BookOpenText, href: "/learn", group: "learn" },
    { label: "More", icon: LayoutGrid, href: "/more", group: "more" },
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
        {navItems.map(({ label, icon: Icon, href, group }) => {
          const active = isActive({ href, group });

          return (
            <NavLink
              key={label}
              to={href}
              aria-current={active ? "page" : undefined}
              className={`relative flex min-w-0 flex-1 flex-col items-center gap-1 rounded-[20px] px-2 py-2.5 transition-colors ${
                active
                  ? "bg-gradient-to-br from-indigo-50 to-indigo-100/80 ring-1 ring-inset ring-indigo-200/60 dark:from-indigo-500/20 dark:to-indigo-500/10 dark:ring-indigo-400/20"
                  : ""
              }`}
            >
              <Icon
                aria-hidden="true"
                size={20}
                strokeWidth={active ? 2.2 : 1.8}
                className={`relative z-10 transition-colors ${
                  active
                    ? "text-indigo-700 dark:text-indigo-200"
                    : "text-slate-400 dark:text-slate-500"
                }`}
              />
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
