import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Inbox, Settings, UserRound } from "lucide-react";

import useAuth from "../context/useAuth.js";
import logo from "../assets/logo.jpeg";
import LogoutButton from "./LogoutButton.jsx";
import Sidebar from "./Sidebar.jsx";
import { getRolePaths } from "../lib/rolePaths.js";
import { getProfilePhotoSource } from "../lib/profilePhoto.js";

export default function Header({ className = "", title = "", backPath = "" }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const paths = getRolePaths(user?.role);
  const profilePhoto = getProfilePhotoSource(user?.profilePhoto);
  const initials = String(user?.fullName || "")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  useEffect(() => {
    if (!profileMenuOpen) return undefined;
    const closeOnOutsideClick = (event) => {
      if (!menuRef.current?.contains(event.target)) setProfileMenuOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setProfileMenuOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [profileMenuOpen]);

  return (
    <>
      <Sidebar title={title} backPath={backPath} />
      <header
        className={`app-navbar sticky top-3 z-40 mx-3 mt-3 flex items-center justify-between rounded-full border px-3 py-2 transition-colors sm:mx-6 sm:px-5 lg:hidden ${className}`}
      >
      {title ? (
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={() => (backPath ? navigate(backPath) : navigate(-1))}
            aria-label="Go back"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-600 transition hover:bg-indigo-50 hover:text-indigo-700 dark:text-white/80 dark:hover:bg-white/10 dark:hover:text-white"
          >
            <ArrowLeft size={19} strokeWidth={1.9} />
          </button>
          <span className="truncate text-base font-extrabold tracking-tight">
            {title}
          </span>
        </div>
      ) : (
        <Link
          to="/"
          className="group flex items-center gap-2.5 rounded-xl"
          aria-label="MustAG home"
        >
          <img
            src={logo}
            alt=""
            className="h-10 w-10 rounded-full border border-slate-200 object-cover shadow-sm transition-transform duration-300 group-hover:scale-105 dark:border-white/15"
          />
          <span className="text-sm font-extrabold tracking-tight">MustAG</span>
        </Link>
      )}

      <div ref={menuRef} className="relative">
        <button
          type="button"
          aria-label="Open profile menu"
          aria-expanded={profileMenuOpen}
          onClick={() => setProfileMenuOpen((open) => !open)}
          className="flex items-center justify-center rounded-full p-0.5 transition hover:bg-indigo-50 dark:hover:bg-white/10"
        >
          {profilePhoto ? (
            <img
              src={profilePhoto}
              alt=""
              className="h-10 w-10 rounded-full border border-slate-200 object-cover dark:border-white/15"
            />
          ) : (
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-indigo-700 text-sm font-extrabold text-white shadow-sm ring-2 ring-white/70 dark:ring-white/10">
              {initials || <UserRound size={19} />}
            </span>
          )}
        </button>

        {profileMenuOpen && (
          <div
            role="menu"
            aria-label="Profile options"
            className="menu-surface absolute right-0 top-12 z-[90] w-64 overflow-hidden rounded-2xl border p-2"
          >
            <div className="border-b border-slate-100 px-3 py-2.5 dark:border-white/10">
              <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                {user?.fullName || "Your account"}
              </p>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                {user?.email || ""}
              </p>
            </div>
            {[
              ["Profile", paths.profile, UserRound],
              ["Settings", paths.settings, Settings],
              ["Inbox", paths.inbox, Inbox],
            ].map(([label, href, Icon]) => (
              <button
                key={label}
                type="button"
                role="menuitem"
                onClick={() => {
                  setProfileMenuOpen(false);
                  navigate(href);
                }}
                className="mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-slate-700 transition hover:bg-indigo-50 hover:text-indigo-800 dark:text-slate-200 dark:hover:bg-white/[0.07] dark:hover:text-white"
              >
                <Icon size={17} strokeWidth={1.9} />
                {label}
              </button>
            ))}
            <div className="mt-1 border-t border-slate-100 pt-1 dark:border-white/10">
              <LogoutButton className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-rose-600 transition hover:bg-rose-50 disabled:opacity-60 dark:text-rose-300 dark:hover:bg-rose-500/10" />
            </div>
          </div>
        )}
      </div>
      </header>
    </>
  );
}
