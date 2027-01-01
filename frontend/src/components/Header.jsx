import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, Inbox, Settings, UserRound } from "lucide-react";

import useAuth from "../context/useAuth.js";
import logo from "../assets/logo.jpeg";
import LogoutButton from "./LogoutButton.jsx";
import OnboardingCoachmark from "./OnboardingCoachmark.jsx";
import Sidebar from "./Sidebar.jsx";
import useUnreadNotifications from "../hooks/useUnreadNotifications.js";
import {
  completeOnboardingStep,
  setOnboardingSuppressed,
  subscribeToOnboardingTour,
} from "../lib/onboardingTour.js";
import { getRolePaths, isPrimaryRoute } from "../lib/rolePaths.js";
import {
  encodeProfilePhoto,
  getProfilePhotoSource,
  profileAvatars,
} from "../lib/profilePhoto.js";
import { getProfileProgress } from "../lib/profileStatus.js";
import { updateCurrentUser } from "../lib/authApi.js";

export default function Header({ className = "", title = "", backPath = "" }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, setUser } = useAuth();
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [photoPromptOpen, setPhotoPromptOpen] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const [photoSaving, setPhotoSaving] = useState(false);
  const [menuPosition, setMenuPosition] = useState({ top: 0, right: 12 });
  const menuRef = useRef(null);
  const buttonRef = useRef(null);
  const photoInputRef = useRef(null);
  const paths = getRolePaths(user?.role);
  const inApp = !isPrimaryRoute(location.pathname, user?.role);
  const profilePhoto = getProfilePhotoSource(user?.profilePhoto);
  const { unreadCount } = useUnreadNotifications();
  const progress = getProfileProgress(user);
  const settingsPending = Math.max(0, progress.totalSteps - progress.completedSteps);
  const profileBadgeCount = settingsPending + unreadCount;
  const photoPromptKey = `must-aog-profile-photo-prompt-seen:${user?.id || "guest"}`;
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
    if (!user?.id) return undefined;
    const unsubscribe = subscribeToOnboardingTour((activeStep) => {
      setPhotoPromptOpen(activeStep === "profile-photo");
    });
    return unsubscribe;
  }, [user?.id, user?.profilePhoto]);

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

  const openProfileControl = () => {
    if (!user?.profilePhoto) {
      let promptSeen = false;
      try {
        promptSeen = window.localStorage.getItem(photoPromptKey) === "true";
      } catch {
        promptSeen = false;
      }
      if (!promptSeen) {
        setPhotoError("");
        setPhotoPromptOpen(true);
        return;
      }
    }
    updateMenuPosition();
    setProfileMenuOpen((open) => !open);
  };

  const markPhotoPromptSeen = () => {
    try {
      window.localStorage.setItem(photoPromptKey, "true");
    } catch {
      // Ignore storage failures.
    }
  };

  const dismissPhotoPrompt = () => {
    markPhotoPromptSeen();
    setPhotoPromptOpen(false);
    completeOnboardingStep("profile-photo");
  };

  const dontRemindAgain = () => {
    try {
      window.localStorage.setItem(`must-aog-tour-suppressed:${user?.id || "guest"}`, "true");
    } catch {
      // Ignore storage failures and suppress for this session.
    }
    setOnboardingSuppressed(true);
  };

  const savePhoto = async (profilePhotoValue) => {
    setPhotoSaving(true);
    setPhotoError("");
    try {
      const updated = await updateCurrentUser({ profilePhoto: profilePhotoValue });
      setUser(updated);
      markPhotoPromptSeen();
      setPhotoPromptOpen(false);
      completeOnboardingStep("profile-photo");
    } catch (error) {
      setPhotoError(error.message || "Could not save your profile picture.");
    } finally {
      setPhotoSaving(false);
    }
  };

  const handlePhotoUpload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setPhotoSaving(true);
    setPhotoError("");
    try {
      const encoded = await encodeProfilePhoto(file);
      await savePhoto(encoded);
    } catch (error) {
      setPhotoError(error.message || "Could not prepare that photo.");
      setPhotoSaving(false);
    }
  };

  return (
    <>
      <Sidebar title={title} backPath={backPath} />
      <header
        className={`app-navbar sticky top-3 z-40 mx-3 mt-3 items-center justify-between rounded-full border px-3 py-2 transition-colors sm:mx-6 sm:px-5 ${
          inApp ? "flex" : "flex lg:hidden"
        } ${className}`}
      >
        {inApp || title ? (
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
            id="profile-photo-control"
            type="button"
            aria-label="Open profile menu"
            aria-expanded={profileMenuOpen}
            onClick={openProfileControl}
            className="relative flex items-center justify-center rounded-full p-0.5 transition hover:bg-indigo-50 dark:hover:bg-white/10"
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
            {profileBadgeCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-500 px-1 text-[9px] font-extrabold text-white ring-2 ring-white dark:ring-slate-950">
                {profileBadgeCount > 99 ? "99+" : profileBadgeCount}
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
              ["Profile", paths.profile, UserRound, 0],
              ["Settings", paths.settings, Settings, settingsPending],
              ["Inbox", paths.inbox, Inbox, unreadCount],
            ].map(([label, href, Icon, badge]) => (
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
                <span className="flex-1">{label}</span>
                {badge > 0 && (
                  <span className="flex min-h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1.5 text-[10px] font-extrabold text-white">
                    {badge > 99 ? "99+" : badge}
                  </span>
                )}
              </button>
            ))}
            <div className="profile-menu-divider mt-1 border-t pt-1">
              <LogoutButton className="profile-menu-logout flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition disabled:opacity-60" />
            </div>
          </div>,
          document.body,
        )}

      <OnboardingCoachmark
        open={photoPromptOpen}
        targetId="profile-photo-control"
        title="Make your profile yours"
        onDismiss={dismissPhotoPrompt}
        step={1}
        total={4}
        onDontRemind={dontRemindAgain}
      >
        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          Choose the avatar or upload a photo shown here—tap the highlighted profile photo to return.
        </p>
        {photoError && (
          <p
            role="alert"
            className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-700 dark:bg-rose-950/40 dark:text-rose-200"
          >
            {photoError}
          </p>
        )}
        <div className="mt-4 grid grid-cols-4 gap-2.5">
          {profileAvatars.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              disabled={photoSaving}
              onClick={() => void savePhoto(`avatar:${id}`)}
              className="rounded-2xl border border-slate-200 p-2 text-center transition hover:border-indigo-400 disabled:opacity-50 dark:border-white/10"
              aria-label={`Use ${label} avatar`}
            >
              <img
                src={getProfilePhotoSource(`avatar:${id}`)}
                alt=""
                className="mx-auto h-12 w-12 rounded-full"
              />
              <span className="mt-1 block text-[10px] font-bold text-slate-600 dark:text-slate-300">
                {label}
              </span>
            </button>
          ))}
        </div>
        <input
          ref={photoInputRef}
          type="file"
          accept="image/*"
          onChange={handlePhotoUpload}
          className="hidden"
        />
        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={photoSaving}
            onClick={() => photoInputRef.current?.click()}
            className="inline-flex min-h-11 items-center justify-center rounded-2xl bg-indigo-700 px-3 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-indigo-800 active:scale-[0.98] disabled:opacity-50"
          >
            {photoSaving ? "Saving..." : "Upload a picture"}
          </button>
          <button
            type="button"
            disabled={photoSaving}
            onClick={() => {
              markPhotoPromptSeen();
              setPhotoPromptOpen(false);
            }}
            className="inline-flex min-h-11 items-center justify-center rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-extrabold text-slate-700 transition hover:bg-slate-50 active:scale-[0.98] disabled:opacity-50 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-200 dark:hover:bg-white/[0.08]"
          >
            Maybe later
          </button>
        </div>
      </OnboardingCoachmark>
    </>
  );
}
