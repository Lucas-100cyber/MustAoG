import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  ChevronLeft,
  Church,
  GraduationCap,
  Settings,
  UserRound,
} from "lucide-react";

import Navibar from "../../components/Navibar.jsx";
import LogoutButton from "../../components/LogoutButton.jsx";
import useAuth from "../../context/useAuth.js";
import { updateCurrentUser } from "../../lib/authApi.js";
import Header from "../../components/Header.jsx";

export default function Dashboard() {
  const navigate = useNavigate();
  const shouldReduceMotion = useReducedMotion();
  const { user: authenticatedUser, setUser } = useAuth();
  const [phone, setPhone] = useState(authenticatedUser?.phone || "");
  const [phoneStatus, setPhoneStatus] = useState({ state: "idle", message: "" });

  useEffect(() => {
    setPhone(authenticatedUser?.phone || "");
  }, [authenticatedUser]);

  const member = {
    name: authenticatedUser?.fullName || "Member",
    email: authenticatedUser?.email || "",
    studentId: authenticatedUser?.studentId || "",
    programme: authenticatedUser?.programme || "",
    year: authenticatedUser?.yearOfStudy || "",
    department: authenticatedUser?.department || "",
    cell: authenticatedUser?.cellGroup || "",
    ministry: authenticatedUser?.ministry || "",
    status: "Active Member",
  };

  const sections = [
    {
      title: "Personal information",
      subtitle: "Your member details",
      icon: UserRound,
      fields: [
        ["Full name", member.name],
        ["Email address", member.email],
        ["Student ID", member.studentId],
        ["Phone number", phone],
      ],
    },
    {
      title: "Academic information",
      subtitle: "Your study details",
      icon: GraduationCap,
      fields: [
        ["Programme", member.programme],
        ["Department", member.department],
        ["Year of study", member.year],
      ],
    },
    {
      title: "Church information",
      subtitle: "Your ministry involvement",
      icon: Church,
      fields: [
        ["Cell group", member.cell],
        ["Ministry", member.ministry],
        ["Membership status", member.status],
      ],
    },
  ];

  const pageTransition = shouldReduceMotion
    ? { duration: 0 }
    : { duration: 0.25, ease: "easeOut" };

  return (
    <div className="min-h-screen pb-28 transition-colors duration-300 bg-[#f8f9fb] dark:bg-slate-950">
      <div className="mx-auto min-h-screen max-w-7xl">
        <Header
          portalLabel="MEMBER DASHBOARD"
          leading={
            <button
              type="button"
              onClick={() => navigate("/member/profile")}
              className="rounded-full p-2 text-slate-700 hover:bg-[#f3f4f6] dark:text-white dark:hover:bg-slate-800"
              aria-label="Back to profile"
            >
              <ChevronLeft size={22} />
            </button>
          }
          showNotifications={false}
          actions={
            <>
              <button
                type="button"
                onClick={() => navigate("/member/settings")}
                className="rounded-full p-2.5 text-slate-600 hover:bg-[#f3f4f6] dark:text-slate-300 dark:hover:bg-slate-800"
                aria-label="Open settings"
              >
                <Settings size={20} />
              </button>
              <LogoutButton className="rounded-full p-2.5 text-rose-600 disabled:opacity-60" label="" ariaLabel="Log out" />
            </>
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
              <div className="relative z-10 flex flex-col items-center gap-4">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-4 border-white/20 bg-white/15">
                  <UserRound size={30} />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-indigo-100">Member dashboard</p>
                  <h1 className="mt-1 truncate text-2xl font-extrabold tracking-tight sm:text-3xl">
                    {member.name}
                  </h1>
                  <p className="mt-1 truncate text-sm text-indigo-50/90">{member.email}</p>
                </div>
              </div>
            </section>

            {sections.map(({ title, subtitle, icon: Icon, fields }) => (
              <motion.section
                key={title}
                whileTap={shouldReduceMotion ? undefined : { scale: 0.995 }}
                className="rounded-[28px] border border-[#e5e7eb]/80 bg-white p-5 shadow-sm dark:border-white/[0.08] dark:bg-[#14161f] sm:p-6"
              >
                <div className="mb-5 flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                    <Icon size={21} />
                  </div>
                  <div>
                    <h2 className="font-bold text-slate-900 dark:text-white">{title}</h2>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
                  </div>
                </div>

                <div className="space-y-4">
                  {fields.map(([label, value], index) => (
                    <div
                      key={label}
                      className={index === fields.length - 1 ? "" : "border-b border-slate-100 pb-4 dark:border-slate-800"}
                    >
                      <label
                        htmlFor={label === "Phone number" ? "member-phone" : undefined}
                        className="text-xs text-slate-500 dark:text-slate-400"
                      >
                        {label}
                      </label>
                      {label === "Phone number" ? (
                        <div>
                          <input
                            id="member-phone"
                            value={phone}
                            onChange={(event) => {
                              setPhone(event.target.value);
                              setPhoneStatus({ state: "idle", message: "" });
                            }}
                            onBlur={async () => {
                              if (phone === (authenticatedUser?.phone || "")) return;
                              setPhoneStatus({ state: "saving", message: "Saving..." });
                              try {
                                const updated = await updateCurrentUser({ phone });
                                setUser(updated);
                                setPhoneStatus({ state: "saved", message: "Phone number saved." });
                              } catch (error) {
                                setPhoneStatus({ state: "error", message: error.message });
                              }
                            }}
                            placeholder="Add your phone number"
                            className="mt-1.5 w-full rounded-xl border border-[#e5e7eb] bg-[#f8f9fb] px-3.5 py-2.5 text-sm font-semibold text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/15 dark:border-white/10 dark:bg-slate-900 dark:text-white"
                          />
                          {phoneStatus.message && (
                            <p
                              role="status"
                              className={`mt-1.5 text-xs font-semibold ${
                                phoneStatus.state === "error"
                                  ? "text-rose-600 dark:text-rose-300"
                                  : "text-indigo-700 dark:text-indigo-300"
                              }`}
                            >
                              {phoneStatus.message}
                            </p>
                          )}
                        </div>
                      ) : (
                        <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                          {value || "Not set"}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </motion.section>
            ))}
          </motion.div>
        </main>
      </div>

      <Navibar />
    </div>
  );
}
