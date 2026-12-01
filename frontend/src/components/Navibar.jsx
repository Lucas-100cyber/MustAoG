import {
  House,
  Grid2X2,
  Users,
  CircleUserRound,
} from "lucide-react";

import { NavLink, useLocation } from "react-router-dom";
import useScrollDirection from "../hooks/useScrollDirection";

export default function Navibar() {
  const { pathname } = useLocation();
  const { direction, isAtTop, isScrolling } = useScrollDirection();
  const isHomePage = pathname === "/";
  const isVisible =
    isAtTop || direction === "up" || (!isHomePage && !isScrolling);

  const navItems = [
    { label: "Home", icon: House, href: "/" },
    { label: "Services", icon: Grid2X2, href: "/services" },
    { label: "My Cell", icon: Users, href: "/my-cell" },
    { label: "Profile", icon: CircleUserRound, href: "/profile" },
  ];

  return (
    <nav
      className={`fixed bottom-4 left-0 right-0 z-50 mx-auto w-full max-w-lg px-4 transition-[transform,opacity] duration-200 ease-in-out ${
        isVisible
          ? "translate-y-0 opacity-100"
          : "pointer-events-none translate-y-[150%] opacity-0"
      }`}
      aria-hidden={!isVisible}
    >
      <div className="flex items-center justify-between rounded-2xl border border-gray-100 bg-white p-2 shadow-lg shadow-black/5">
        {navItems.map(({ label, icon: Icon, href }) => (
          <NavLink
            key={label}
            to={href}
            className={({ isActive }) =>
              `flex flex-1 items-center justify-center gap-2 rounded-xl py-3 transition-colors ${
                isActive
                  ? "bg-gray-100 text-gray-900"
                  : "text-gray-400 hover:bg-gray-50 hover:text-gray-700"
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon
                  size={19}
                  strokeWidth={isActive ? 2.3 : 1.8}
                />
                <span className="text-xs font-medium">
                  {label}
                </span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}