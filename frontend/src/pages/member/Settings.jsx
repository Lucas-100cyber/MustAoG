import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  ChevronLeft,
  Cake,
  Eye,
  EyeOff,
  LockKeyhole,
  Moon,
  Settings as SettingsIcon,
  ShieldCheck,
  Sun,
} from "lucide-react";

import Button from "../../components/Button.jsx";
import Modal from "../../components/Modal.jsx";
import Navibar from "../../components/Navibar.jsx";
import LogoutButton from "../../components/LogoutButton.jsx";
import useTheme from "../../hooks/useTheme.js";
import Header from "../../components/Header.jsx";
import BirthdayPushSetup from "../../components/BirthdayPushSetup.jsx";
import useAuth from "../../context/useAuth.js";
import { updateCurrentUser } from "../../lib/authApi.js";

export default function Settings({
  profilePath = "/member/profile",
  notificationsPath = "/member/notifications",
  navItems,
}) {
  const navigate = useNavigate();
  const shouldReduceMotion = useReducedMotion();
  const { theme, toggleTheme } = useTheme();
  const { user, setUser } = useAuth();
  const [dateOfBirth, setDateOfBirth] = useState(
    typeof user?.dateOfBirth === "string"
      ? user.dateOfBirth.slice(0, 10)
      : "",
  );
  const [birthdaySaving, setBirthdaySaving] = useState(false);
  const [birthdayFeedback, setBirthdayFeedback] = useState(null);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState(null);
  const [passwords, setPasswords] = useState({
    current: "",
    new: "",
    confirm: "",
  });

  const handlePasswordUpdate = () => {
    setPasswordFeedback(null);
    if (!passwords.current || !passwords.new || !passwords.confirm) {
      setPasswordFeedback({ type: "error", message: "Please complete all password fields." });
      return;
    }
    if (passwords.new !== passwords.confirm) {
      setPasswordFeedback({ type: "error", message: "New passwords do not match." });
      return;
    }
    if (passwords.new.length < 8) {
      setPasswordFeedback({ type: "error", message: "Password must contain at least 8 characters." });
      return;
    }

    setPasswordFeedback({
      type: "info",
      message: "Password changes will be saved once the backend endpoint is enabled.",
    });
    setPasswords({ current: "", new: "", confirm: "" });
  };

  const saveDateOfBirth = async (event) => {
    event.preventDefault();
    if (!dateOfBirth || birthdaySaving) return;
    setBirthdaySaving(true);
    setBirthdayFeedback(null);
    try {
      const updatedUser = await updateCurrentUser({ dateOfBirth });
      setUser(updatedUser);
      setBirthdayFeedback({
        type: "success",
        message: "Your date of birth has been saved.",
      });
    } catch (error) {
      setBirthdayFeedback({
        type: "error",
        message: error.message || "Could not save your date of birth.",
      });
    } finally {
      setBirthdaySaving(false);
    }
  };

  const pageTransition = shouldReduceMotion
    ? { duration: 0 }
    : { duration: 0.25, ease: "easeOut" };

  return (
    <div className="min-h-screen pb-28 transition-colors duration-300 bg-[#f8f9fb] dark:bg-slate-950">
      <div className="mx-auto min-h-screen max-w-7xl">
        <Header
          portalLabel="SETTINGS"
          leading={
            <button
              type="button"
              onClick={() => navigate(profilePath)}
              className="rounded-full p-2 text-slate-700 hover:bg-[#f3f4f6] dark:text-white dark:hover:bg-slate-800"
              aria-label="Back to profile"
            >
              <ChevronLeft size={22} />
            </button>
          }
          onNotifications={() => navigate(notificationsPath)}
        />

        <main className="px-4 pt-6 sm:px-6 lg:px-10">
          <motion.div
            initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={pageTransition}
            className="space-y-6"
          >
            <section className="page-hero">
              <div className="relative z-10 flex flex-col items-center gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15">
                  <SettingsIcon size={26} />
                </div>
                <div>
                  <p className="text-sm font-medium text-indigo-100">Member preferences</p>
                  <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
                    Settings
                  </h1>
                </div>
              </div>
            </section>

            <section className="rounded-[24px] border border-[#e5e7eb]/80 bg-white p-5 shadow-sm dark:border-white/[0.08] dark:bg-[#14161f]">
              <div className="mb-4 flex items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                  <Cake size={20} />
                </span>
                <div>
                  <h2 className="font-bold text-slate-900 dark:text-white">
                    Birthday details
                  </h2>
                  <p className="mt-1 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                    Add your date of birth to appear in birthday celebrations and receive a reminder the day before.
                  </p>
                </div>
              </div>
              <form onSubmit={saveDateOfBirth} className="flex flex-col gap-3 sm:flex-row">
                <label className="sr-only" htmlFor="member-date-of-birth">
                  Date of birth
                </label>
                <input
                  id="member-date-of-birth"
                  type="date"
                  required
                  value={dateOfBirth}
                  onChange={(event) => setDateOfBirth(event.target.value)}
                  className="h-11 min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-white/10 dark:bg-slate-900 dark:text-white"
                />
                <button
                  type="submit"
                  disabled={!dateOfBirth || birthdaySaving}
                  className="h-11 rounded-full bg-indigo-700 px-5 text-sm font-bold text-white transition hover:bg-indigo-800 disabled:cursor-wait disabled:opacity-60"
                >
                  {birthdaySaving ? "Saving..." : "Save date of birth"}
                </button>
              </form>
              {birthdayFeedback && (
                <p
                  role={birthdayFeedback.type === "error" ? "alert" : "status"}
                  className={`mt-3 text-sm ${
                    birthdayFeedback.type === "error"
                      ? "text-rose-600 dark:text-rose-300"
                      : "text-emerald-700 dark:text-emerald-300"
                  }`}
                >
                  {birthdayFeedback.message}
                </p>
              )}
            </section>

            <section>
              <div className="mb-4">
                <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                  Notifications
                </h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Choose whether this device can send birthday reminders.
                </p>
              </div>
              <BirthdayPushSetup />
            </section>

            <section>
              <div className="mb-4">
                <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                  Appearance
                </h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Choose how the member portal looks
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={theme === "dark"}
                onClick={toggleTheme}
                className="flex w-full items-center justify-between rounded-[24px] border border-[#e5e7eb]/80 bg-white p-5 text-left shadow-sm transition hover:border-indigo-200 dark:border-white/[0.08] dark:bg-[#14161f] dark:hover:border-white/15"
              >
                <span className="flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                    {theme === "dark" ? <Sun size={21} /> : <Moon size={21} />}
                  </span>
                  <span>
                    <span className="block font-bold text-slate-900 dark:text-white">Theme</span>
                    <span className="mt-1 block text-sm text-slate-500 dark:text-slate-400">
                      Currently using {theme} mode
                    </span>
                  </span>
                </span>
                <span
                  className={`relative h-7 w-12 rounded-full transition-colors ${
                    theme === "dark" ? "bg-indigo-700" : "bg-slate-200"
                  }`}
                >
                  <span
                    className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                      theme === "dark" ? "translate-x-6" : "translate-x-1"
                    }`}
                  />
                </span>
              </button>
            </section>

            <section>
              <div className="mb-4">
                <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                  Account security
                </h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Keep your account and credentials protected
                </p>
              </div>

              <div className="overflow-hidden rounded-[24px] border border-[#e5e7eb]/80 bg-white shadow-sm dark:border-white/[0.08] dark:bg-[#14161f]">
                <button
                  type="button"
                  onClick={() => setIsPasswordModalOpen(true)}
                  className="flex w-full items-center gap-3 p-5 text-left transition-colors hover:bg-[#f8f9fb] dark:hover:bg-slate-800/70"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                    <LockKeyhole size={21} />
                  </span>
                  <span>
                    <span className="block font-bold text-slate-900 dark:text-white">
                      Change password
                    </span>
                    <span className="mt-0.5 block text-sm text-slate-500 dark:text-slate-400">
                      Update your account password
                    </span>
                  </span>
                </button>

                <div className="border-t border-[#e5e7eb]/70 dark:border-white/[0.08]">
                  <div className="flex items-center gap-3 p-5">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                      <ShieldCheck size={21} />
                    </span>
                    <div>
                      <p className="font-bold text-slate-900 dark:text-white">
                        Account protection
                      </p>
                      <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
                        Keep your account credentials private.
                      </p>
                    </div>
                  </div>
                  <div className="border-t border-[#e5e7eb]/70 p-5 dark:border-white/[0.08]">
                    <LogoutButton className="flex h-11 w-full items-center justify-center gap-2 rounded-full border border-rose-200 px-5 text-sm font-bold text-rose-600 transition hover:bg-rose-50 disabled:opacity-60 dark:border-rose-900/50 dark:text-rose-300 dark:hover:bg-rose-950/40" />
                  </div>
                </div>
              </div>
            </section>
          </motion.div>
        </main>
      </div>

      <Navibar items={navItems} />

      <Modal
        isOpen={isPasswordModalOpen}
        onClose={() => {
          setIsPasswordModalOpen(false);
          setPasswordFeedback(null);
        }}
        title="Change Password"
      >
        <div className="space-y-4">
          {[
            ["Current Password", "current"],
            ["New Password", "new"],
            ["Confirm New Password", "confirm"],
          ].map(([label, key]) => (
            <div key={key}>
              <label
                htmlFor={`settings-password-${key}`}
                className="mb-1.5 block text-sm font-bold text-slate-700 dark:text-slate-200"
              >
                {label}
              </label>
              <div className="relative">
                <input
                  id={`settings-password-${key}`}
                  type={showPassword ? "text" : "password"}
                  value={passwords[key]}
                  onChange={(event) => {
                    setPasswordFeedback(null);
                    setPasswords((current) => ({
                      ...current,
                      [key]: event.target.value,
                    }));
                  }}
                  className="w-full rounded-2xl border border-[#e5e7eb] bg-[#f8f9fb] px-4 py-3 pr-12 text-sm outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/15 dark:border-white/10 dark:bg-slate-900 dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((current) => !current)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
          ))}
          {passwordFeedback && (
            <p
              role="alert"
              className={`rounded-2xl px-4 py-3 text-sm font-medium ${
                passwordFeedback.type === "error"
                  ? "bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-200"
                  : "bg-indigo-50 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200"
              }`}
            >
              {passwordFeedback.message}
            </p>
          )}
          <Button
            variant="primary"
            size="lg"
            className="w-full"
            onClick={handlePasswordUpdate}
          >
            Save changes
          </Button>
        </div>
      </Modal>
    </div>
  );
}
