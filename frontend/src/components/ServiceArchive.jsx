import { useEffect, useMemo, useState } from "react";
import { Archive, CalendarDays, Clock3, Users } from "lucide-react";
import {
  getArchivedRecords,
  getServiceSemesterLogs,
} from "../lib/authApi.js";

function formatDate(value) {
  if (!value) return "Date not recorded";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime())
    ? String(value)
    : parsed.toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
}

function statusLabel(status) {
  return status === "upcoming"
    ? "Upcoming"
    : status === "archived"
      ? "Archived"
      : status === "removed"
        ? "Removed"
        : "Archive expired";
}

export default function ServiceArchive() {
  const [archives, setArchives] = useState([]);
  const [logs, setLogs] = useState([]);
  const [semester, setSemester] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([
      getArchivedRecords("services"),
      getServiceSemesterLogs(),
    ])
      .then(([archivedServices, semesterLogs]) => {
        if (!active) return;
        setArchives(Array.isArray(archivedServices) ? archivedServices : []);
        setLogs(Array.isArray(semesterLogs) ? semesterLogs : []);
      })
      .catch((loadError) => {
        if (active) setError(loadError.message || "Could not load service archives.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const semesters = useMemo(
    () => [...new Set(logs.map((log) => log.semester).filter(Boolean))],
    [logs],
  );
  const visibleLogs = semester
    ? logs.filter((log) => log.semester === semester)
    : logs;

  return (
    <div className="space-y-6">
      {error && (
        <p role="alert" className="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700 dark:bg-rose-950/40 dark:text-rose-200">
          {error}
        </p>
      )}

      <section className="ui-card rounded-[24px] border p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
            <Archive size={19} />
          </span>
          <div>
            <h2 className="font-extrabold text-slate-900 dark:text-white">
              Archived service details
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
              Full archived details are retained for one month. The semester logs below remain available after those details expire.
            </p>
          </div>
        </div>

        {loading ? (
          <p className="mt-5 text-sm text-slate-500 dark:text-slate-400">Loading archived services…</p>
        ) : archives.length === 0 ? (
          <p className="mt-5 rounded-2xl bg-slate-50 p-4 text-sm text-slate-500 dark:bg-white/[0.04] dark:text-slate-400">
            No service details are currently in the archive.
          </p>
        ) : (
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {archives.map((service) => (
              <article
                key={service.id}
                className="rounded-2xl border border-slate-200 p-4 dark:border-white/10"
              >
                <h3 className="font-bold text-slate-900 dark:text-white">{service.title}</h3>
                <p className="mt-2 flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                  <CalendarDays size={15} />
                  {formatDate(service.date)} · {service.semester || "Unassigned"}
                </p>
                <p className="mt-1 flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                  <Clock3 size={15} />
                  {service.time || "Time not recorded"}
                  {(service.location || service.venue) && ` · ${service.location || service.venue}`}
                </p>
                <p className="mt-3 text-xs text-slate-400 dark:text-slate-500">
                  Archived {formatDate(service.archivedAt)} · Purges {formatDate(service.purgeAt)}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="ui-card rounded-[24px] border p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-extrabold text-slate-900 dark:text-white">Semester service logs</h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Includes upcoming, archived, removed, and expired service records.
            </p>
          </div>
          <Users size={20} className="text-indigo-500" />
        </div>

        {semesters.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {["", ...semesters].map((value) => (
              <button
                key={value || "all"}
                type="button"
                onClick={() => setSemester(value)}
                aria-pressed={semester === value}
                className={`rounded-full px-3.5 py-2 text-xs font-bold transition ${
                  semester === value
                    ? "bg-indigo-700 text-white"
                    : "border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/[0.05]"
                }`}
              >
                {value || "All semesters"}
              </button>
            ))}
          </div>
        )}

        {loading ? (
          <p className="mt-5 text-sm text-slate-500 dark:text-slate-400">Loading semester logs…</p>
        ) : visibleLogs.length === 0 ? (
          <p className="mt-5 rounded-2xl bg-slate-50 p-4 text-sm text-slate-500 dark:bg-white/[0.04] dark:text-slate-400">
            No service logs are available for this semester.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500 dark:border-white/10 dark:text-slate-400">
                  <th className="px-3 py-3 font-bold">Service</th>
                  <th className="px-3 py-3 font-bold">Date</th>
                  <th className="px-3 py-3 font-bold">Semester</th>
                  <th className="px-3 py-3 font-bold">Attendance</th>
                  <th className="px-3 py-3 font-bold">Status</th>
                </tr>
              </thead>
              <tbody>
                {visibleLogs.map((log) => (
                  <tr key={log.id} className="border-b border-slate-100 last:border-0 dark:border-white/[0.06]">
                    <td className="px-3 py-3 font-semibold text-slate-800 dark:text-slate-100">{log.title}</td>
                    <td className="px-3 py-3 text-slate-600 dark:text-slate-300">{formatDate(log.date)}</td>
                    <td className="px-3 py-3 text-slate-600 dark:text-slate-300">{log.semester}</td>
                    <td className="px-3 py-3 tabular-nums text-slate-600 dark:text-slate-300">{log.attendanceCount}</td>
                    <td className="px-3 py-3">
                      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600 dark:bg-white/[0.08] dark:text-slate-300">
                        {statusLabel(log.status)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
