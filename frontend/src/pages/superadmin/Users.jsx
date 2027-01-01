import { useCallback, useEffect, useState } from "react";
import { History, KeyRound, Search, ShieldCheck, Trash2, UserCog } from "lucide-react";

import Header from "../../components/Header.jsx";
import Navibar from "../../components/Navibar.jsx";
import PageHeading from "../../components/PageHeading.jsx";
import SelectField from "../../components/SelectField.jsx";
import {
  getAdminAuditLogs,
  getAdminUsers,
  deleteAdminUser,
  resetAdminUserPassword,
  updateAdminUserRole,
  updateAdminUserStatus,
} from "../../lib/authApi.js";
import { formatDepartments } from "../../lib/departments.js";

const roleOptions = [
  { value: "member", label: "Member" },
  { value: "cell-admin", label: "Cell admin" },
  { value: "church-admin", label: "Church admin" },
  { value: "department-director", label: "Department director" },
  { value: "program-coordinator", label: "Program coordinator" },
  { value: "secretary", label: "Secretary" },
  { value: "vice-secretary", label: "Vice secretary" },
  { value: "treasurer", label: "Treasurer" },
  { value: "chair", label: "Chair" },
  { value: "vice-chair", label: "Vice chair" },
  { value: "cell-director", label: "Cell director" },
  { value: "media-director", label: "Media director" },
  { value: "chief-usher", label: "Chief usher" },
  { value: "prayer-director", label: "Prayer director" },
  { value: "superadmin", label: "Superadmin" },
];

const cardClass = "ui-card rounded-[26px] border p-5 sm:p-6";

export default function SuperadminUsers() {
  const [users, setUsers] = useState([]);
  const [logs, setLogs] = useState([]);
  const [filters, setFilters] = useState({ search: "", role: "", status: "" });
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [userRows, logRows] = await Promise.all([
        getAdminUsers(filters),
        getAdminAuditLogs(100),
      ]);
      setUsers(Array.isArray(userRows) ? userRows : []);
      setLogs(Array.isArray(logRows) ? logRows : []);
    } catch (loadError) {
      setError(loadError.message || "Unable to load user administration data.");
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadUsers(), 150);
    return () => window.clearTimeout(timer);
  }, [loadUsers]);

  const runAction = async (userId, action) => {
    setBusyId(userId);
    setError("");
    setFeedback("");
    try {
      await action();
      await loadUsers();
    } catch (actionError) {
      setError(actionError.message || "The change could not be saved.");
    } finally {
      setBusyId("");
    }
  };

  const handleRoleChange = (user, role) => {
    if (role === user.role) return;
    setFeedback("");
    void runAction(user.id, async () => {
      await updateAdminUserRole(user.id, role);
      setFeedback(`${user.fullName} is now ${role.replace(/-/g, " ")}.`);
    });
  };

  const handleStatusToggle = (user) => {
    const nextStatus = user.status === "active" ? "disabled" : "active";
    void runAction(user.id, async () => {
      await updateAdminUserStatus(user.id, nextStatus);
      setFeedback(
        `${user.fullName} was ${nextStatus === "disabled" ? "disabled" : "reactivated"}.`,
      );
    });
  };

  const handlePasswordReset = (user) => {
    const newPassword = window.prompt(
      `Enter a temporary password for ${user.fullName} (8-72 characters):`,
    );
    if (!newPassword) return;
    if (newPassword.length < 8) {
      setError("New password must be at least 8 characters.");
      return;
    }
    void runAction(user.id, async () => {
      await resetAdminUserPassword(user.id, newPassword);
      setFeedback(`Password reset for ${user.fullName}.`);
    });
  };

  const handleDelete = (user) => {
    if (
      !window.confirm(
        `Permanently remove ${user.fullName}? This cannot be undone.`,
      )
    ) {
      return;
    }
    void runAction(user.id, async () => {
      await deleteAdminUser(user.id);
      setFeedback(`${user.fullName} was removed.`);
    });
  };

  return (
    <div className="adaptive-page app-shell min-h-screen bg-[#f8f9fb] pb-28 text-slate-900 lg:pb-10 dark:bg-[#0c0d12] dark:text-white">
      <div className="mx-auto min-h-screen max-w-7xl">
        <Header title="User administration" backPath="/more" />
        <main className="space-y-6 px-4 pb-10 pt-6 sm:px-6 lg:px-10">
          <PageHeading
            eyebrow="Superadmin workspace"
            title="Users, roles & audit trail"
            description="Search accounts, assign roles, disable compromised accounts, reset passwords, and review administrative changes."
            icon={ShieldCheck}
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

          <section className={`${cardClass} grid gap-3 sm:grid-cols-[1fr_180px_170px]`}>
            <label className="text-sm font-bold">
              Search people
              <div className="relative mt-1.5">
                <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  value={filters.search}
                  onChange={(event) =>
                    setFilters((current) => ({ ...current, search: event.target.value }))
                  }
                  placeholder="Name or email"
                  className="ui-input w-full py-3 pl-10 pr-3 text-sm"
                />
              </div>
            </label>
            <label className="text-sm font-bold">
              Role
              <SelectField
                id="admin-role-filter"
                wrapperClassName="mt-1.5"
                value={filters.role}
                onChange={(event) =>
                  setFilters((current) => ({ ...current, role: event.target.value }))
                }
                placeholder="All roles"
                options={roleOptions}
              />
            </label>
            <label className="text-sm font-bold">
              Status
              <SelectField
                id="admin-status-filter"
                wrapperClassName="mt-1.5"
                value={filters.status}
                onChange={(event) =>
                  setFilters((current) => ({ ...current, status: event.target.value }))
                }
                placeholder="All statuses"
                options={[
                  { value: "active", label: "Active" },
                  { value: "disabled", label: "Disabled" },
                ]}
              />
            </label>
          </section>

          <section className={cardClass}>
            <div className="flex items-center gap-2">
              <UserCog size={19} className="text-indigo-600 dark:text-indigo-300" />
              <h2 className="text-lg font-extrabold tracking-tight">Accounts</h2>
            </div>
            {loading ? (
              <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">Loading users...</p>
            ) : users.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">No accounts match these filters.</p>
            ) : (
              <div className="mt-4 divide-y divide-slate-100 dark:divide-white/[0.07]">
                {users.map((user) => {
                  const busy = busyId === user.id;
                  return (
                    <article key={user.id} className="grid gap-3 py-4 first:pt-0 last:pb-0 lg:grid-cols-[1fr_190px_auto] lg:items-center">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-bold text-slate-900 dark:text-white">{user.fullName}</p>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide ${
                              user.status === "active"
                                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                                : "bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300"
                            }`}
                          >
                            {user.status}
                          </span>
                        </div>
                        <p className="truncate text-sm text-slate-500 dark:text-slate-400">{user.email}</p>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                          {formatDepartments(user, "No departments")}
                          {user.cellGroup ? ` · ${user.cellGroup} cell` : ""}
                        </p>
                      </div>
                      <SelectField
                        id={`role-${user.id}`}
                        wrapperClassName="mt-0"
                        value={user.role}
                        disabled={busy}
                        onChange={(event) => handleRoleChange(user, event.target.value)}
                        aria-label={`Role for ${user.fullName}`}
                        options={roleOptions}
                      />
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleStatusToggle(user)}
                          className="rounded-full border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-700 disabled:opacity-50 dark:border-white/10 dark:text-slate-200"
                        >
                          {user.status === "active" ? "Disable" : "Reactivate"}
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handlePasswordReset(user)}
                          className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 px-3.5 py-2 text-xs font-bold text-indigo-700 disabled:opacity-50 dark:border-indigo-500/30 dark:text-indigo-300"
                        >
                          <KeyRound size={13} />
                          Reset password
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleDelete(user)}
                          className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 px-3.5 py-2 text-xs font-bold text-rose-700 disabled:opacity-50 dark:border-rose-900/60 dark:text-rose-300"
                        >
                          <Trash2 size={13} />
                          Remove
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <section className={cardClass}>
            <div className="flex items-center gap-2">
              <History size={19} className="text-indigo-600 dark:text-indigo-300" />
              <h2 className="text-lg font-extrabold tracking-tight">Recent audit log</h2>
            </div>
            {logs.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">No administrative changes have been recorded yet.</p>
            ) : (
              <div className="mt-4 space-y-3">
                {logs.map((log) => (
                  <div key={log.id} className="rounded-2xl border border-slate-100 p-3.5 dark:border-white/[0.07]">
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      {log.action.replace(/[._]/g, " ")}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {log.actorName} · {log.targetType}
                      {log.targetId ? ` #${log.targetId}` : ""} ·{" "}
                      {new Date(String(log.createdAt).replace(" ", "T") + "Z").toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </main>
      </div>
      <Navibar />
    </div>
  );
}
