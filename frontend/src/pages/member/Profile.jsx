import { useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Calendar,
  Camera,
  ChevronRight,
  Clock,
  Flame,
  Heart,
  Settings,
  UserRound,
} from "lucide-react";

import Navibar from "../../components/Navibar.jsx";
import LogoutButton from "../../components/LogoutButton.jsx";
import useAuth from "../../context/useAuth.js";
import MenuPanel from "../../components/MenuPanel.jsx";
import Header from "../../components/Header.jsx";

export default function Profile({
  portalLabel = "MEMBER PORTAL",
  menuLabel = "Member Portal",
  navItems,
  menuItems,
  profilePath = "/member/profile",
  profileSettingsPath = "/member/settings",
  notificationsPath = "/member/notifications",
  dashboardPath = "/member/dashboard",
}) {
  const fileInputRef = useRef(null);
  const navigate = useNavigate();
  const shouldReduceMotion = useReducedMotion();
  const { user: authenticatedUser } = useAuth();
  const [profileImage, setProfileImage] = useState(null);
  const [imageError, setImageError] = useState("");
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
      setImageError("Please select a valid image smaller than 5MB.");
      return;
    }

    setImageError("");
    setProfileImage(URL.createObjectURL(file));
  };

  const pageTransition = shouldReduceMotion
    ? { duration: 0 }
    : { duration: 0.25, ease: "easeOut" };

  return (
    <div className="min-h-screen pb-28 transition-colors duration-300 bg-[#f8f9fb] dark:bg-slate-950">
      <div className="mx-auto min-h-screen max-w-7xl">
        <Header
          portalLabel={portalLabel}
          onMenu={setMenuOpen}
          menuOpen={menuOpen}
          onNotifications={() => navigate(notificationsPath)}
          actions={
            <button
              type="button"
              onClick={() => navigate(profileSettingsPath)}
              className="rounded-full p-2.5 text-slate-600 hover:bg-[#f3f4f6] dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label="Open settings"
            >
              <Settings size={20} />
            </button>
          }
        />

        <main className="px-4 pt-6 sm:px-6 lg:px-10">
          <motion.div
            initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={pageTransition}
            className="space-y-6"
          >
            <section className="page-hero">
              <div className="relative z-10 mx-auto flex max-w-3xl flex-col items-center text-center">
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
                    className="absolute bottom-0 right-0 flex h-9 w-9 items-center justify-center rounded-full border-2 border-indigo-700 bg-white text-indigo-800"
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

                <div className="mt-4 min-w-0">
                  <p className="text-sm font-medium text-indigo-100">Your profile</p>
                  <h1 className="mt-1 truncate text-3xl font-extrabold tracking-tight sm:text-4xl">
                    {member.name}
                  </h1>
                  <p className="mt-1 truncate text-sm text-indigo-50/90">
                    {member.email}
                  </p>
                  {imageError && (
                    <p role="alert" className="mt-2 inline-block rounded-xl bg-rose-500/20 px-3 py-1 text-xs font-semibold text-rose-100">
                      {imageError}
                    </p>
                  )}
                </div>
              </div>

              <div className="relative z-10 mt-6 grid grid-cols-3 gap-2 border-t border-white/15 pt-5">
                {[
                  { icon: Calendar, value: "247", label: "Services" },
                  { icon: Flame, value: "4", label: "Streak" },
                  { icon: Clock, value: "120", label: "Hours" },
                ].map(({ icon: Icon, value, label }) => (
                  <div key={label} className="text-center">
                    <Icon size={18} className="mx-auto text-indigo-200" />
                    <p className="mt-1.5 text-2xl font-extrabold tabular-nums tracking-tight">{value}</p>
                    <p className="text-[11px] font-medium text-indigo-100/90">{label}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="grid grid-cols-2 gap-3.5 sm:grid-cols-3">
              {[
                { label: "Department", value: member.department, icon: Calendar },
                { label: "Academic year", value: member.year, icon: Clock },
                { label: "Ministry", value: member.ministry, icon: Heart },
              ].map(({ label, value, icon: Icon }, index) => (
                <motion.div
                  key={label}
                  whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
                  className={`rounded-[24px] border border-[#e5e7eb]/80 bg-white p-5 shadow-sm dark:border-white/[0.08] dark:bg-[#14161f] ${
                    index === 2 ? "col-span-2 sm:col-span-1" : ""
                  }`}
                >
                  <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                    <Icon size={20} />
                  </div>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
                  <p className="mt-1 truncate text-base font-extrabold text-slate-900 dark:text-white">
                    {value || "Not set"}
                  </p>
                </motion.div>
              ))}
            </section>

            <button
              type="button"
              onClick={() => navigate("/member/settings")}
              className="flex w-full items-center justify-between rounded-[24px] border border-slate-200 bg-white p-5 text-left text-slate-900 shadow-sm transition hover:border-indigo-200 hover:bg-slate-50 dark:border-white/[0.08] dark:bg-[#14161f] dark:text-slate-100 dark:hover:border-white/15"
            >
              <span className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                  <Heart size={22} />
                </span>
                <span>
                  <span className="block font-bold">Support the ministry</span>
                  <span className="mt-1 block text-sm text-slate-500 dark:text-slate-400">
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

              <div className="grid gap-3.5 sm:grid-cols-3">
                {memberships.length > 0 ? (
                  memberships.map(({ title, subtitle }) => (
                    <motion.button
                      key={`${subtitle}-${title}`}
                      type="button"
                      whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
                      onClick={() => navigate(dashboardPath)}
                      className="group flex items-center justify-between rounded-[24px] border border-[#e5e7eb]/80 bg-white p-5 text-left shadow-sm transition hover:border-indigo-200 dark:border-white/[0.08] dark:bg-[#14161f] dark:hover:border-white/15"
                    >
                      <div className="min-w-0">
                        <h3 className="truncate font-bold text-slate-900 dark:text-white">{title}</h3>
                        <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
                          {subtitle}
                        </p>
                      </div>
                      <span className="ml-3 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-indigo-700 transition-transform group-hover:translate-x-0.5 dark:bg-indigo-950 dark:text-indigo-300">
                        <ArrowRight size={17} />
                      </span>
                    </motion.button>
                  ))
                ) : (
                  <div className="rounded-[24px] border border-[#e5e7eb]/80 bg-white p-6 text-sm text-slate-500 shadow-sm dark:border-white/[0.08] dark:bg-[#14161f] dark:text-slate-400 sm:col-span-3">
                    You have not been assigned to any groups yet. Complete your details in the dashboard or contact your secretary.
                  </div>
                )}
              </div>
            </section>
          </motion.div>
        </main>
      </div>

      <MenuPanel
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        activeItem="Profile"
        profilePhoto={profileImage}
        onProfile={() => {
          setMenuOpen(false);
          navigate(profilePath);
        }}
        items={(menuItems || [
          ["Home", "/member/home"],
          ["Services", "/member/home"],
          ["Announcements", "/member/home"],
          ["Profile", "/member/profile"],
        ]).map(([label, href]) => ({ label, href }))}
        onNavigate={(item) => {
          setMenuOpen(false);
          navigate(typeof item === "object" ? item.href : item);
        }}
      />

      <Navibar items={navItems} />
    </div>
  );
}
