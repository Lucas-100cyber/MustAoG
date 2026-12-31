import {
  ArrowLeft,
  BookOpen,
  BookOpenText,
  Building2,
  House,
  Inbox,
  LayoutGrid,
  Network,
  NotebookPen,
  Settings,
  ShieldCheck,
  UserRound,
  Users,
} from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import logo from "../assets/logo.jpeg";
import useAuth from "../context/useAuth.js";
import { getProfilePhotoSource } from "../lib/profilePhoto.js";
import { getRolePaths } from "../lib/rolePaths.js";
import LogoutButton from "./LogoutButton.jsx";

function matchesPath(pathname, href) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function Sidebar({ title = "", backPath = "" }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const paths = getRolePaths(user?.role);
  const profilePhoto = getProfilePhotoSource(user?.profilePhoto);
  const initials = String(user?.fullName || "")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  const navItems = [
    { label: "Home", icon: House, href: paths.home, group: "home" },
    { label: "Cell", icon: Network, href: paths.cell, group: "cell" },
    { label: "Learn", icon: BookOpenText, href: "/learn", group: "learn" },
    { label: "More", icon: LayoutGrid, href: "/more", group: "more" },
  ];

  const roleLinks = [
    ...(user?.role === "secretary"
      ? [
          { label: "Minutes & records", icon: NotebookPen, href: "/secretary/minutes" },
          { label: "Notices & services", icon: BookOpen, href: "/secretary/notices" },
          { label: "Records", icon: BookOpenText, href: "/secretary/records" },
        ]
      : []),
    ...(user?.role === "church-admin"
      ? [{ label: "Leadership", icon: Users, href: "/church-admin/leadership" }]
      : []),
    ...(user?.role === "superadmin"
      ? [
          { label: "Users & roles", icon: Users, href: "/superadmin/users" },
          { label: "Leadership", icon: ShieldCheck, href: "/superadmin/leadership" },
        ]
      : []),
    ...(user?.role === "cell-admin"
      ? [{ label: "Cell oversight", icon: Network, href: "/cell-admin/cells" }]
      : []),
    ...(["church-admin", "superadmin", "secretary", "department-director"].includes(
      user?.role,
    )
      ? [{ label: "Departments", icon: Building2, href: "/departments" }]
      : []),
  ];

  const isNavActive = ({ href, group }) => {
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
        ["/notebook", "/group-chats", "/tools/", "/departments", "/reports"].some(
          (morePath) => matchesPath(pathname, morePath),
        )
      );
    }
    return matchesPath(pathname, href);
  };

  const accountLinks = [
    { label: "Profile", icon: UserRound, href: paths.profile },
    { label: "Settings", icon: Settings, href: paths.settings },
    { label: "Inbox", icon: Inbox, href: paths.inbox },
  ];

  return (
    <aside className="fixed inset-y-0 left-0 z-50 hidden w-64 flex-col border-r border-[var(--app-border)] bg-[var(--app-surface)] lg:flex">
      <div className="flex h-16 shrink-0 items-center border-b border-[var(--app-border)] px-5">
        <Link
          to={paths.home}
          className="group flex min-w-0 items-center gap-3 rounded-xl"
          aria-label="MustAG home"
        >
          <img
            src={logo}
            alt=""
            className="h-10 w-10 shrink-0 rounded-full border border-[var(--app-border)] object-cover shadow-sm transition-transform duration-300 group-hover:scale-105"
          />
          <span className="min-w-0">
            <span className="block truncate text-sm font-extrabold tracking-tight text-[var(--app-text)]">
              MustAG
            </span>
            <span className="block truncate text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--app-muted)]">
              Community portal
            </span>
          </span>
        </Link>
      </div>

      {title && (
        <div className="border-b border-[var(--app-border)] px-3 py-3">
          <button
            type="button"
            onClick={() => (backPath ? navigate(backPath) : navigate(-1))}
            className="flex w-full items-center gap-2.5 rounded-xl border border-[var(--app-border)] bg-[var(--app-bg)] px-3 py-2.5 text-left transition hover:border-indigo-200 hover:text-indigo-700 dark:hover:border-indigo-500/40 dark:hover:text-indigo-200"
          >
            <ArrowLeft size={16} strokeWidth={2} className="shrink-0 text-[var(--app-muted)]" />
            <span className="min-w-0">
              <span className="block text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--app-muted)]">
                Back
              </span>
              <span className="block truncate text-xs font-bold text-[var(--app-text)]">
                {title}
              </span>
            </span>
          </button>
        </div>
      )}

      <nav
        aria-label="Primary navigation"
        className="flex-1 overflow-y-auto px-3 py-4"
      >
        <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--app-muted)]">
          Navigation
        </p>
        <div className="space-y-1">
          {navItems.map(({ label, icon: Icon, ...item }) => {
            const active = isNavActive(item);
            return (
              <Link
                key={label}
                to={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 rounded-2xl px-3.5 py-3 text-sm font-bold transition ${
                  active
                    ? "bg-indigo-50 text-indigo-700 shadow-sm ring-1 ring-inset ring-indigo-200/60 dark:bg-indigo-500/15 dark:text-indigo-200 dark:ring-indigo-400/20"
                    : "text-[var(--app-muted)] hover:bg-slate-50 hover:text-[var(--app-text)] dark:hover:bg-white/[0.05]"
                }`}
              >
                <Icon
                  aria-hidden="true"
                  size={20}
                  strokeWidth={active ? 2.2 : 1.85}
                  className={active ? "text-indigo-600 dark:text-indigo-300" : ""}
                />
                <span className="truncate">{label}</span>
              </Link>
            );
          })}
        </div>
        {roleLinks.length > 0 && (
          <>
            <p className="px-3 pb-2 pt-5 text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--app-muted)]">
              Workspace
            </p>
            <div className="space-y-1">
              {roleLinks.map(({ label, icon: Icon, href }) => {
                const active = matchesPath(pathname, href);
                return (
                  <Link
                    key={label}
                    to={href}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-semibold transition ${
                      active
                        ? "bg-indigo-50 text-indigo-700 shadow-sm ring-1 ring-inset ring-indigo-200/60 dark:bg-indigo-500/15 dark:text-indigo-200 dark:ring-indigo-400/20"
                        : "text-[var(--app-muted)] hover:bg-slate-50 hover:text-[var(--app-text)] dark:hover:bg-white/[0.05]"
                    }`}
                  >
                    <Icon aria-hidden="true" size={18} strokeWidth={active ? 2.2 : 1.85} />
                    <span className="truncate">{label}</span>
                  </Link>
                );
              })}
            </div>
          </>
        )}
      </nav>

      <div className="shrink-0 border-t border-[var(--app-border)] p-3">
        <div className="mb-2 flex items-center gap-3 rounded-2xl bg-[var(--app-bg)] p-2.5">
          {profilePhoto ? (
            <img
              src={profilePhoto}
              alt=""
              className="h-10 w-10 shrink-0 rounded-full border border-[var(--app-border)] object-cover"
            />
          ) : (
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-indigo-700 text-xs font-extrabold text-white shadow-sm">
              {initials || <UserRound size={17} />}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-[var(--app-text)]">
              {user?.fullName || "Your account"}
            </p>
            <p className="truncate text-[11px] font-semibold capitalize text-[var(--app-muted)]">
              {String(user?.role || "Member").replace(/-/g, " ")}
            </p>
          </div>
        </div>

        <div className="space-y-0.5">
          {accountLinks.map(({ label, icon: Icon, href }) => {
            const active = label !== "Inbox" && pathname === href;
            return (
              <Link
                key={label}
                to={href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold transition ${
                  active
                    ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-200"
                    : "text-[var(--app-muted)] hover:bg-slate-50 hover:text-[var(--app-text)] dark:hover:bg-white/[0.05]"
                }`}
              >
                <Icon size={17} strokeWidth={1.9} aria-hidden="true" />
                {label}
              </Link>
            );
          })}
        </div>

        <div className="mt-2 border-t border-[var(--app-border)] pt-1">
          <LogoutButton className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-rose-600 transition hover:bg-rose-50 disabled:opacity-60 dark:text-rose-300 dark:hover:bg-rose-500/10" />
        </div>
      </div>
    </aside>
  );
}
