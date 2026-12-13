import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  ChevronLeft,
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

export default function Settings() {
  const navigate = useNavigate();
  const shouldReduceMotion = useReducedMotion();
  const { theme, toggleTheme } = useTheme();
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [passwords, setPasswords] = useState({
    current: "",
    new: "",
    confirm: "",
  });

  const handlePasswordUpdate = () => {
    if (!passwords.current || !passwords.new || !passwords.confirm) {
      alert("Please complete all password fields.");
      return;
    }
    if (passwords.new !== passwords.confirm) {
      alert("New passwords do not match.");
      return;
    }
    if (passwords.new.length < 8) {
      alert("Password must contain at least 8 characters.");
      return;
    }

    alert("Password update will be connected to the backend.");
    setPasswords({ current: "", new: "", confirm: "" });
    setIsPasswordModalOpen(false);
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
                onClick={() => navigate("/member/profile")}
                className="rounded-full p-2 text-slate-700 hover:bg-slate-100 dark:text-white dark:hover:bg-slate-800"
                aria-label="Back to profile"
              >
                <ChevronLeft size={22} />
              </button>

              <div>
                <p className="text-sm font-extrabold tracking-tight text-slate-900 dark:text-white">
                  MUST <span className="text-emerald-700 dark:text-emerald-400">AoG</span>
                </p>
                <p className="text-[10px] font-medium tracking-wider text-slate-500">
                  SETTINGS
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
              <div className="relative z-10 flex items-center gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15">
                  <SettingsIcon size={26} />
                </div>
                <div>
                  <p className="text-sm font-medium text-emerald-100">Member preferences</p>
                  <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
                    Settings
                  </h1>
                </div>
              </div>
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
                onClick={toggleTheme}
                className="flex w-full items-center justify-between rounded-[24px] bg-white p-5 text-left dark:bg-slate-900"
              >
                <span className="flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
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
                    theme === "dark" ? "bg-emerald-700" : "bg-slate-200"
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

              <div className="overflow-hidden rounded-[24px] bg-white dark:bg-slate-900">
                <button
                  type="button"
                  onClick={() => setIsPasswordModalOpen(true)}
                  className="flex w-full items-center gap-3 p-5 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                    <LockKeyhole size={21} />
                  </span>
                  <span>
                    <span className="block font-bold text-slate-900 dark:text-white">
                      Change password
                    </span>
                    <span className="mt-1 block text-sm text-slate-500 dark:text-slate-400">
                      Update your account password
                    </span>
                  </span>
                </button>

                <div className="border-t border-slate-100 px-5 dark:border-slate-800">
                  <div className="flex items-center gap-3 py-5">
                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                      <ShieldCheck size={21} />
                    </span>
                    <div>
                      <p className="font-bold text-slate-900 dark:text-white">
                        Account protection
                      </p>
                      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        Keep your account credentials private.
                      </p>
                    </div>
                  </div>
                  <div className="border-t border-slate-100 px-5 py-4 dark:border-slate-800">
                    <LogoutButton className="flex w-full items-center justify-center gap-2 rounded-full border border-rose-200 px-5 py-3 text-sm font-bold text-rose-600 disabled:opacity-60 dark:border-rose-900/50" />
                  </div>
                </div>
              </div>
            </section>
          </motion.div>
        </main>
      </div>

      <Navibar />

      <Modal
        isOpen={isPasswordModalOpen}
        onClose={() => setIsPasswordModalOpen(false)}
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
                className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                {label}
              </label>
              <div className="relative">
                <input
                  id={`settings-password-${key}`}
                  type={showPassword ? "text" : "password"}
                  value={passwords[key]}
                  onChange={(event) =>
                    setPasswords((current) => ({
                      ...current,
                      [key]: event.target.value,
                    }))
                  }
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 pr-12 text-sm outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((current) => !current)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
          ))}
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
