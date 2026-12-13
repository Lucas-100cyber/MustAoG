import { useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Bell,
  Calendar,
  Camera,
  ChevronRight,
  Clock,
  Flame,
  Heart,
  Menu,
  Settings,
  Sun,
  Moon,
  UserRound,
} from "lucide-react";

import Navibar from "../../components/Navibar.jsx";
import LogoutButton from "../../components/LogoutButton.jsx";
import useTheme from "../../hooks/useTheme.js";
import useAuth from "../../context/useAuth.js";

export default function Profile({
  portalLabel = "MEMBER PORTAL",
  menuLabel = "Member Portal",
  navItems,
  menuItems,
}) {
  const fileInputRef = useRef(null);
  const navigate = useNavigate();
  const shouldReduceMotion = useReducedMotion();
  const { theme, toggleTheme } = useTheme();
  const { user: authenticatedUser } = useAuth();
  const [profileImage, setProfileImage] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const member = {
    name: authenticatedUser?.fullName || "Member",
    email: authenticatedUser?.email || "",
    department: authenticatedUser?.department || "",
    year: authenticatedUser?.yearOfStudy || "",
    ministry: authenticatedUser?.ministry || "",
  };

  const memberships = [
    ...(authenticatedUser?.cellGroup
      ? [{ title: authenticatedUser.cellGroup, subtitle: "Cell Group" }]
      : []),
    ...(authenticatedUser?.department
      ? [{ title: authenticatedUser.department, subtitle: "Department" }]
      : []),
    ...(authenticatedUser?.ministry
      ? [{ title: authenticatedUser.ministry, subtitle: "Ministry" }]
      : []),
  ];

  const handleImageChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/") || file.size > 5 * 1024 * 1024) {
      alert("Please select a valid image smaller than 5MB.");
      return;
    }

    setProfileImage(URL.createObjectURL(file));
  };

  const pageTransition = shouldReduceMotion
    ? { duration: 0 }
    : { duration: 0.25, ease: "easeOut" };

  return (
    <div className="min-h-screen pb-28 transition-colors duration-300 bg-[#f5f7f6] dark:bg-slate-950">
      <div className="mx-auto min-h-screen max-w-7xl">
        <header className="sticky top-0 z-40 border-b border-slate-200/60 bg-white/85 px-4 py-3 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/85 sm:px-6 lg:px-10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMenuOpen(true)}
                className="rounded-full p-2 text-slate-700 hover:bg-slate-100 dark:text-white dark:hover:bg-slate-800"
                aria-label="Open menu"
              >
                <Menu size={22} />
              </button>

              <div>
                <p className="text-sm font-extrabold tracking-tight text-slate-900 dark:text-white">
                  MUST <span className="text-emerald-700 dark:text-emerald-400">AoG</span>
                </p>
                <p className="text-[10px] font-medium tracking-wider text-slate-500">
                  {portalLabel}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={toggleTheme}
                className="rounded-full p-2.5 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                aria-label="Toggle theme"
              >
                {theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}
              </button>
              <button
                type="button"
                onClick={() => navigate("/member/home")}
                className="relative rounded-full p-2.5 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                aria-label="Notifications"
              >
                <Bell size={20} />
                <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white dark:ring-slate-950" />
              </button>
              <button
                type="button"
                onClick={() => navigate("/member/settings")}
                className="rounded-full p-2.5 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                aria-label="Open settings"
              >
                <Settings size={20} />
              </button>
            </div>
          </div>
        </header>

        <main className="px-4 pt-6 sm:px-6 lg:px-10">
          <motion.div
            initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={pageTransition}
            className="space-y-6"
          >
            <section className="relative overflow-hidden rounded-[30px] bg-gradient-to-br from-emerald-800 via-emerald-700 to-teal-600 p-6 text-white shadow-lg shadow-emerald-900/10 sm:p-9">
              <div className="pointer-events-none absolute -right-12 -top-16 h-52 w-52 rounded-full border-[35px] border-white/10" />
              <div className="pointer-events-none absolute -bottom-24 right-24 h-48 w-48 rounded-full bg-white/5" />

              <div className="relative z-10 flex flex-col items-center text-center sm:flex-row sm:text-left">
                <div className="relative shrink-0">
                  <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-4 border-white/30 bg-white/15 shadow-xl">
                    {profileImage ? (
                      <img
                        src={profileImage}
                        alt={`${member.name} profile`}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <UserRound size={42} className="text-white/80" />
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="absolute bottom-0 right-0 flex h-9 w-9 items-center justify-center rounded-full border-2 border-emerald-700 bg-white text-emerald-800"
                    aria-label="Change profile photo"
                  >
                    <Camera size={15} />
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleImageChange}
                  />
                </div>

                <div className="mt-4 min-w-0 sm:ml-5 sm:mt-0">
                  <p className="text-sm font-medium text-emerald-100">Your profile</p>
                  <h1 className="mt-1 truncate text-3xl font-extrabold tracking-tight sm:text-4xl">
                    {member.name}
                  </h1>
                  <p className="mt-1 truncate text-sm text-emerald-50/90">
                    {member.email}
                  </p>
                </div>
              </div>

              <div className="relative z-10 mt-6 grid grid-cols-3 gap-2 border-t border-white/15 pt-5">
                {[
                  { icon: Calendar, value: "247", label: "Services" },
                  { icon: Flame, value: "4", label: "Streak" },
                  { icon: Clock, value: "120", label: "Hours" },
                ].map(({ icon: Icon, value, label }) => (
                  <div key={label} className="text-center">
                    <Icon size={18} className="mx-auto text-emerald-100" />
                    <p className="mt-1 text-sm font-extrabold">{value}</p>
                    <p className="text-[11px] text-emerald-100">{label}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {[
                { label: "Department", value: member.department, icon: Calendar },
                { label: "Academic year", value: member.year, icon: Clock },
                { label: "Ministry", value: member.ministry, icon: Heart },
              ].map(({ label, value, icon: Icon }, index) => (
                <motion.div
                  key={label}
                  whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
                  className={`rounded-[24px] bg-white p-4 dark:bg-slate-900 ${
                    index === 2 ? "col-span-2 sm:col-span-1" : ""
                  }`}
                >
                  <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                    <Icon size={20} />
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
                  <p className="mt-1 font-bold text-slate-900 dark:text-white">{value}</p>
                </motion.div>
              ))}
            </section>

            <button
              type="button"
              onClick={() => navigate("/member/settings")}
              className="flex w-full items-center justify-between rounded-[24px] border border-amber-100 bg-amber-50 p-5 text-left text-amber-950 transition hover:border-amber-200 hover:bg-amber-100/70 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-100"
            >
              <span className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-amber-700 dark:bg-slate-900 dark:text-amber-300">
                  <Heart size={22} />
                </span>
                <span>
                  <span className="block font-bold">Support the ministry</span>
                  <span className="mt-1 block text-sm text-amber-800 dark:text-amber-200">
                    Give and serve together
                  </span>
                </span>
              </span>
              <ChevronRight size={20} />
            </button>

            <section>
              <div className="mb-4 flex items-end justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                    My community
                  </h2>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    The groups you belong to
                  </p>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                {memberships.map(({ title, subtitle }) => (
                  <motion.button
                    key={title}
                    type="button"
                    whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
                    onClick={() => navigate("/member/dashboard")}
                    className="flex items-center justify-between rounded-[24px] bg-white p-4 text-left dark:bg-slate-900"
                  >
                    <div>
                      <h3 className="font-bold text-slate-900 dark:text-white">{title}</h3>
                      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        {subtitle}
                      </p>
                    </div>
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                      <ArrowRight size={17} />
                    </span>
                  </motion.button>
                ))}
              </div>
            </section>
          </motion.div>
        </main>
      </div>

      {menuOpen && (
        <button
          type="button"
          aria-label="Close menu"
          onClick={() => setMenuOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/40 backdrop-blur-sm"
        />
      )}

      {menuOpen && (
        <aside className="fixed bottom-0 left-0 top-0 z-50 flex w-[min(82vw,340px)] flex-col bg-white p-6 shadow-2xl dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-extrabold text-slate-900 dark:text-white">MUST AoG</p>
              <p className="text-xs text-slate-500">{menuLabel}</p>
            </div>
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              className="rounded-full p-2 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Close menu"
            >
              <ChevronRight size={21} className="rotate-180" />
            </button>
          </div>

          <div className="mt-7 space-y-2">
            {(menuItems || [
              ["Home", "/member/home"],
              ["Services", "/member/home"],
              ["Announcements", "/member/home"],
              ["Profile", "/member/profile"],
            ]).map(([label, href]) => (
              <button
                key={label}
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  navigate(href);
                }}
                className={`flex w-full items-center rounded-2xl px-4 py-3 text-sm font-semibold ${
                  label === "Profile"
                    ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                    : "text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="mt-auto border-t border-slate-100 pt-5 dark:border-slate-800">
            <LogoutButton className="flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-sm font-bold text-rose-600 hover:bg-rose-50 disabled:opacity-60 dark:hover:bg-rose-950/30" />
          </div>
        </aside>
      )}

      <Navibar items={navItems} />
    </div>
  );
}
