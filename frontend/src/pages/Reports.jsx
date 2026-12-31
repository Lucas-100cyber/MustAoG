import { useState } from "react";
import {
  Activity,
  CalendarCheck,
  ClipboardList,
  Download,
  FileSpreadsheet,
  FileText,
  HandCoins,
  ShieldCheck,
  UserRound,
  Users,
} from "lucide-react";

import Header from "../components/Header.jsx";
import Navibar from "../components/Navibar.jsx";
import PageHeading from "../components/PageHeading.jsx";
import useAuth from "../context/useAuth.js";
import { downloadExport } from "../lib/authApi.js";
import { getRolePaths } from "../lib/rolePaths.js";

const cardClass = "ui-card rounded-[26px] border p-5 sm:p-6";

const exportsList = [
  {
    path: "/exports/members.csv",
    filename: "mustag-members.csv",
    title: "Members directory",
    description: "Active member profiles, departments, cell groups, and roles.",
    icon: Users,
    roles: ["church-admin", "superadmin"],
  },
  {
    path: "/exports/services.csv",
    filename: "mustag-services.csv",
    title: "Services",
    description: "Published and archived services with semester and attendance counts.",
    icon: CalendarCheck,
    roles: ["secretary", "church-admin", "superadmin"],
  },
  {
    path: "/exports/attendance.csv",
    filename: "mustag-attendance.csv",
    title: "Service attendance",
    description: "Self-recorded service check-ins with member and service details.",
    icon: ClipboardList,
    roles: ["secretary", "church-admin", "superadmin"],
  },
  {
    path: "/exports/registrations.csv",
    filename: "mustag-activity-registrations.csv",
    title: "Activity registrations",
    description: "Registrations for activities and their conveners.",
    icon: FileSpreadsheet,
    roles: ["church-admin", "superadmin"],
  },
  {
    path: "/exports/minutes.csv",
    filename: "mustag-secretary-records.csv",
    title: "Secretary records & minutes",
    description: "Official minutes, records, attendees, and action items.",
    icon: FileText,
    roles: ["secretary", "church-admin", "superadmin"],
  },
  {
    path: "/exports/activity.csv",
    filename: "mustag-member-activity.csv",
    title: "Member activity",
    description: "Active time, active days, learning XP, and learning streaks.",
    icon: Activity,
    roles: ["church-admin", "superadmin"],
  },
  {
    path: "/exports/contributions.csv",
    filename: "mustag-cell-contributions.csv",
    title: "Cell contributions",
    description: "Recorded cell offerings with member and cell details.",
    icon: HandCoins,
    roles: ["cell-admin", "church-admin", "superadmin"],
  },
  {
    path: "/exports/leadership.csv",
    filename: "mustag-leadership-history.csv",
    title: "Leadership history",
    description: "Leadership assignments, removals, and who made each change.",
    icon: ShieldCheck,
    roles: ["church-admin", "superadmin"],
  },
];

export default function Reports() {
  const { user } = useAuth();
  const paths = getRolePaths(user?.role);
  const [busyPath, setBusyPath] = useState("");
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const available = exportsList.filter((item) => item.roles.includes(user?.role));

  const handleDownload = async (path, filename, label) => {
    setBusyPath(path);
    setError("");
    setFeedback("");
    try {
      await downloadExport(path, filename);
      setFeedback(`${label} downloaded.`);
    } catch (downloadError) {
      setError(downloadError.message || "The export could not be downloaded.");
    } finally {
      setBusyPath("");
    }
  };

  return (
    <div className="adaptive-page app-shell min-h-screen bg-[#f8f9fb] pb-28 text-slate-900 lg:pb-10 dark:bg-[#0c0d12] dark:text-white">
      <div className="mx-auto min-h-screen max-w-6xl">
        <Header title="Reports & exports" backPath={paths.home} />
        <main className="space-y-6 px-4 pb-10 pt-6 sm:px-6 lg:px-10">
          <PageHeading
            eyebrow="Reports"
            title="Exports and personal data"
            description="Download role-appropriate CSV reports for planning and reporting, or export your own account data."
            icon={Download}
          />

          {error && (
            <p role="alert" className="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700 dark:bg-rose-950/40 dark:text-rose-200">
              {error}
            </p>
          )}
          {feedback && (
            <p role="status" className="rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
              {feedback}
            </p>
          )}

          <section className={cardClass}>
            <div className="flex items-center gap-2">
              <UserRound size={19} className="text-indigo-600 dark:text-indigo-300" />
              <h2 className="text-lg font-extrabold tracking-tight">My account data</h2>
            </div>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Download your profile, departments, personal study notes, learning progress, and attendance as JSON.
            </p>
            <button
              type="button"
              disabled={busyPath === "/exports/me.json"}
              onClick={() =>
                void handleDownload(
                  "/exports/me.json",
                  "mustag-account-export.json",
                  "Account data",
                )
              }
              className="mt-4 inline-flex items-center gap-2 rounded-full bg-indigo-700 px-5 py-2.5 text-sm font-extrabold text-white disabled:opacity-50"
            >
              <Download size={15} />
              {busyPath === "/exports/me.json" ? "Preparing..." : "Download my data"}
            </button>
          </section>

          {available.length > 0 ? (
            <section className="grid gap-4 sm:grid-cols-2">
              {available.map(({ path, filename, title, description, icon: Icon }) => (
                <article key={path} className={cardClass}>
                  <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                    <Icon size={19} />
                  </span>
                  <h3 className="mt-3 font-extrabold tracking-tight">{title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                    {description}
                  </p>
                  <button
                    type="button"
                    disabled={busyPath === path}
                    onClick={() => void handleDownload(path, filename, title)}
                    className="mt-4 inline-flex items-center gap-2 rounded-full border border-indigo-200 px-4 py-2 text-sm font-bold text-indigo-700 disabled:opacity-50 dark:border-indigo-500/30 dark:text-indigo-300"
                  >
                    <Download size={15} />
                    {busyPath === path ? "Preparing..." : "Download CSV"}
                  </button>
                </article>
              ))}
            </section>
          ) : (
            <section className={cardClass}>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Additional membership and ministry reports are available to secretaries, church administrators, superadmins, and cell administrators.
              </p>
            </section>
          )}
        </main>
      </div>
      <Navibar />
    </div>
  );
}
