import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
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
  const [menuPosition, setMenuPosition] = useState({ top: 0, right: 12 });
  const menuRef = useRef(null);
  const buttonRef = useRef(null);
  const paths = getRolePaths(user?.role);
  const profilePhoto = getProfilePhotoSource(user?.profilePhoto);
  const initials = String(user?.fullName || "")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  const updateMenuPosition = () => {
    const rect = buttonRef.current?.getBoundingClientRect();
    if (!rect) return;
    setMenuPosition({
      top: Math.round(rect.bottom + 8),
      right: Math.max(12, Math.round(window.innerWidth - rect.right)),
    });
  };

  useEffect(() => {
    if (!profileMenuOpen) return undefined;
    updateMenuPosition();
    const closeOnOutsideClick = (event) => {
      if (
        !menuRef.current?.contains(event.target) &&
        !buttonRef.current?.contains(event.target)
      ) {
        setProfileMenuOpen(false);
      }
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setProfileMenuOpen(false);
    };
    const updateOnViewportChange = () => updateMenuPosition();
    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    window.addEventListener("resize", updateOnViewportChange);
    window.addEventListener("scroll", updateOnViewportChange, true);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
      window.removeEventListener("resize", updateOnViewportChange);
      window.removeEventListener("scroll", updateOnViewportChange, true);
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

        <div className="relative">
          <button
            ref={buttonRef}
            type="button"
            aria-label="Open profile menu"
            aria-expanded={profileMenuOpen}
            onClick={() => {
              updateMenuPosition();
              setProfileMenuOpen((open) => !open);
            }}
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
        </div>
      </header>
      {profileMenuOpen &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            aria-label="Profile options"
            style={{ top: menuPosition.top, right: menuPosition.right }}
            className="profile-menu fixed z-[9999] w-64 overflow-hidden rounded-2xl border p-2 shadow-2xl"
          >
            <div className="profile-menu-divider border-b px-3 py-2.5">
              <p className="profile-menu-name truncate text-sm font-bold">
                {user?.fullName || "Your account"}
              </p>
              <p className="profile-menu-meta truncate text-xs">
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
                className="profile-menu-item mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition"
              >
                <Icon size={17} strokeWidth={1.9} />
                {label}
              </button>
            ))}
            <div className="profile-menu-divider mt-1 border-t pt-1">
              <LogoutButton className="profile-menu-logout flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition disabled:opacity-60" />
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
