import { useCallback, useEffect, useState } from "react";
import {
  Crown,
  Shield,
  UserRound,
  UserX,
} from "lucide-react";

import Header from "../../components/Header.jsx";
import Navibar from "../../components/Navibar.jsx";
import PageHeading from "../../components/PageHeading.jsx";
import SelectField from "../../components/SelectField.jsx";
import useAuth from "../../context/useAuth.js";
import {
  assignChurchCellOffice,
  assignChurchLeadershipRole,
  getChurchLeadership,
  removeChurchLeader,
} from "../../lib/authApi.js";
import { formatDepartments } from "../../lib/departments.js";

const leadershipRoles = [
  ["church-admin", "Church administrator"],
  ["cell-admin", "Cell administrator"],
  ["department-director", "Department director"],
  ["program-coordinator", "Program coordinator"],
  ["secretary", "Church secretary"],
  ["vice-secretary", "Vice secretary"],
  ["chair", "Church chair"],
  ["vice-chair", "Vice chair"],
  ["treasurer", "Church treasurer"],
  ["cell-director", "Cell director"],
  ["media-director", "Media director"],
  ["chief-usher", "Chief usher"],
  ["prayer-director", "Prayer director"],
  ["cell-chair", "Cell chair"],
  ["cell-secretary", "Cell secretary"],
  ["cell-treasurer", "Cell treasurer"],
];

const roleLabels = Object.fromEntries([
  ...leadershipRoles,
  ["none", "No cell office"],
]);
const cellOfficeRoles = new Set(["cell-chair", "cell-secretary", "cell-treasurer"]);

function formatDate(value) {
  const date = new Date(String(value).replace(" ", "T"));
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

export default function ChurchLeadership() {
  const { user } = useAuth();
  const [data, setData] = useState({
    leaders: [],
    cellLeaders: [],
    candidates: [],
    cells: [],
    history: [],
  });
  const [selection, setSelection] = useState({
    userId: "",
    role: "secretary",
    cellId: "",
  });
  const [pendingRemoval, setPendingRemoval] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const isCellOffice = cellOfficeRoles.has(selection.role);
  const selectedCell = data.cells.find((cell) => cell.id === selection.cellId);
  const availableCandidates = data.candidates.filter(
    (candidate) =>
      candidate.id !== user?.id &&
      (!isCellOffice ||
        (selectedCell &&
          candidate.cellId === selection.cellId &&
          data.cellLeaders.every(
            (leader) =>
              leader.cellId !== selection.cellId ||
              leader.id !== candidate.id ||
              leader.role === selection.role,
          ))),
  );
  const memberOptions = availableCandidates.map((candidate) => ({
    value: candidate.id,
    label: candidate.fullName,
    description: [candidate.email, formatDepartments(candidate), candidate.cellGroup]
      .filter(Boolean)
      .join(" · "),
  }));
  const leaderRows = [
    ...data.leaders.map((leader) => ({
      ...leader,
      scope: "account",
      removalKey: `account-${leader.id}`,
    })),
    ...data.cellLeaders.map((leader) => ({
      ...leader,
      scope: "cell",
      removalKey: `cell-${leader.cellId}-${leader.role}`,
    })),
  ];

  const loadLeadership = useCallback(async () => {
    setError("");
    try {
      setData(await getChurchLeadership());
    } catch (loadError) {
      setError(loadError.message || "Unable to load leadership information.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLeadership();
  }, [loadLeadership]);

  const handleAssign = async (event) => {
    event.preventDefault();
    if (!selection.userId) return;
    setError("");
    setFeedback("");
    setSaving(true);
    try {
      const result = isCellOffice
        ? await assignChurchCellOffice(
            selection.cellId,
            selection.role.slice("cell-".length),
            selection.userId,
          )
        : await assignChurchLeadershipRole(selection.userId, selection.role);
      await loadLeadership();
      setSelection((current) => ({ ...current, userId: "" }));
      const roleName = roleLabels[selection.role];
      const scope = isCellOffice ? ` for ${selectedCell?.name}` : "";
      setFeedback(result.changed
        ? `${result.user.fullName} is now ${roleName}${scope}.`
        : `${result.user.fullName} already has that leadership role${scope}.`);
    } catch (assignError) {
      setError(assignError.message || "Unable to assign the leadership role.");
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async (leader) => {
    setError("");
    setFeedback("");
    setSaving(true);
    try {
      if (leader.scope === "cell") {
        await assignChurchCellOffice(
          leader.cellId,
          leader.role.slice("cell-".length),
          null,
        );
      } else {
        await removeChurchLeader(leader.id);
      }
      setPendingRemoval(null);
      await loadLeadership();
      setFeedback(leader.scope === "cell"
        ? `${leader.fullName} was removed as ${roleLabels[leader.role]} for ${leader.cellName}.`
        : `${leader.fullName} was returned to the member role.`);
    } catch (removeError) {
      setError(removeError.message || "Unable to remove the leader.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="adaptive-page app-shell min-h-screen bg-[#f8f9fb] pb-28 lg:pb-10 text-slate-900 dark:bg-[#0c0d12] dark:text-white">
      <div className="mx-auto min-h-screen max-w-7xl">
        <Header title="Leadership" backPath="/more" />
        <main className="space-y-6 px-4 pb-10 pt-6 sm:px-6 lg:px-10">
          <PageHeading
            eyebrow="Church administration"
            title="Leadership"
            description="Review church roles and cell offices, make cell-scoped appointments, and keep a record of leadership changes."
            icon={Crown}
          />

          {error && (
            <p role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-800 dark:border-rose-400/30 dark:bg-rose-500/10 dark:text-rose-200">
              {error}
            </p>
          )}
          {feedback && (
            <p role="status" aria-live="polite" className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800 dark:border-emerald-400/25 dark:bg-emerald-500/10 dark:text-emerald-200">
              {feedback}
            </p>
          )}

          <section className="rounded-[24px] border border-white/10 bg-[#14161f] p-5 sm:p-6">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-200">
                <Shield size={19} />
              </span>
              <div>
                <h2 className="font-extrabold">Appoint a leader</h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  {isCellOffice
                    ? "Cell offices are scoped to one cell and do not change account access."
                    : "Assigning a role updates the member's access immediately."}
                </p>
              </div>
            </div>
            <form onSubmit={handleAssign} className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(200px,0.65fr)_minmax(200px,0.65fr)_auto]">
              <div className="text-sm font-bold text-slate-300">
                <label htmlFor="leadership-member">Member</label>
                <div className="mt-1.5">
                  <SelectField
                    id="leadership-member"
                    aria-label="Search members"
                    searchable
                    options={memberOptions}
                    value={selection.userId}
                    onValueChange={(userId) => setSelection((current) => ({ ...current, userId }))}
                    placeholder={isCellOffice && !selectedCell ? "Choose a cell first" : "Choose a member"}
                    searchPlaceholder="Search by name or email"
                    emptyMessage={isCellOffice ? "No active members found in this cell." : "No matching members found."}
                    disabled={loading || saving || (isCellOffice && !selectedCell)}
                  />
                </div>
              </div>
              <label className="text-sm font-bold text-slate-300">
                Role
                <SelectField
                  wrapperClassName="mt-1.5"
                  value={selection.role}
                  onChange={(event) => setSelection((current) => ({
                    ...current,
                    role: event.target.value,
                    userId: "",
                    cellId: event.target.value.startsWith("cell-") ? current.cellId : "",
                  }))}
                  options={leadershipRoles.map(([value, label]) => ({ value, label }))}
                />
              </label>
              {isCellOffice && (
                <label className="text-sm font-bold text-slate-300">
                  Cell
                  <SelectField
                    wrapperClassName="mt-1.5"
                    value={selection.cellId}
                    onChange={(event) => setSelection((current) => ({
                      ...current,
                      cellId: event.target.value,
                      userId: "",
                    }))}
                    options={data.cells.map((cell) => ({
                      value: cell.id,
                      label: cell.name,
                    }))}
                    placeholder="Choose a cell"
                    disabled={loading || saving || data.cells.length === 0}
                  />
                </label>
              )}
              <button
                type="submit"
                disabled={saving || loading || !selection.userId || (isCellOffice && !selection.cellId)}
                className="mt-auto inline-flex h-11 items-center justify-center gap-2 rounded-full bg-indigo-600 px-5 text-sm font-extrabold text-white disabled:opacity-50"
              >
                <Crown size={16} />
                {saving ? "Saving..." : isCellOffice ? "Assign office" : "Assign role"}
              </button>
            </form>
            {isCellOffice && !selectedCell && (
              <p className="mt-3 text-xs leading-relaxed text-slate-400">
                Choose the cell first; only active members of that cell can hold its offices.
              </p>
            )}
            {!isCellOffice && (
              <p className="mt-3 text-xs leading-relaxed text-slate-500">
                Super administrator accounts and your own account cannot be changed here.
              </p>
            )}
          </section>

          <section className="rounded-[24px] border border-white/10 bg-[#14161f] p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold">Current leaders</h2>
                <p className="mt-1 text-sm text-slate-400">Church account roles and cell-scoped offices.</p>
              </div>
              <span className="rounded-full bg-indigo-500/15 px-3 py-1.5 text-xs font-extrabold text-indigo-200">
                {leaderRows.length}
              </span>
            </div>
            {loading ? (
              <p className="mt-4 text-sm text-slate-400">Loading leaders...</p>
            ) : leaderRows.length === 0 ? (
              <p className="mt-4 rounded-2xl border border-white/[0.07] bg-white/[0.03] p-4 text-sm text-slate-400">
                No leadership roles or cell offices are assigned yet.
              </p>
            ) : (
              <div className="mt-4 grid gap-3 lg:grid-cols-2">
                {leaderRows.map((leader) => (
                  <article key={leader.removalKey} className="rounded-2xl border border-white/[0.07] bg-white/[0.03] p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-500/15 text-indigo-200">
                          <UserRound size={19} />
                        </span>
                        <div className="min-w-0">
                          <h3 className="truncate font-extrabold text-white">{leader.fullName}</h3>
                          <p className="mt-0.5 truncate text-xs text-slate-400">{leader.email}</p>
                          <p className="mt-2 text-xs font-bold text-indigo-200">{roleLabels[leader.role] || leader.role}</p>
                          {leader.scope === "cell" ? (
                            <p className="mt-1 text-xs font-semibold text-slate-400">Cell: {leader.cellName}</p>
                          ) : (formatDepartments(leader) || leader.cellGroup) && (
                            <p className="mt-1 text-xs text-slate-500">
                              {[formatDepartments(leader), leader.cellGroup].filter(Boolean).join(" · ")}
                            </p>
                          )}
                        </div>
                      </div>
                      {leader.id === user?.id ? null : pendingRemoval?.removalKey === leader.removalKey ? (
                        <div className="flex shrink-0 flex-col gap-1">
                          <button
                            type="button"
                            onClick={() => void handleRemove(leader)}
                            disabled={saving}
                            className="rounded-lg bg-rose-500/15 px-3 py-1.5 text-xs font-bold text-rose-200 disabled:opacity-50"
                          >
                            Confirm
                          </button>
                          <button type="button" onClick={() => setPendingRemoval(null)} className="px-3 py-1 text-xs text-slate-400">
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setPendingRemoval(leader)}
                          aria-label={`Remove ${leader.fullName} as a leader`}
                          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-rose-400/20 px-3 py-2 text-xs font-bold text-rose-200 transition hover:bg-rose-500/10"
                        >
                          <UserX size={15} />
                          Remove
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-[24px] border border-white/10 bg-[#14161f] p-5 sm:p-6">
            <div>
              <h2 className="text-lg font-extrabold">Leadership history</h2>
              <p className="mt-1 text-sm text-slate-400">Recent role assignments, reassignments, and removals.</p>
            </div>
            <div className="mt-4 divide-y divide-white/10">
              {data.history.map((entry) => (
                <article key={entry.id} className="py-3 first:pt-0">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                    <p className="text-sm font-bold text-white">
                      {entry.memberName} · {entry.action}
                    </p>
                    <time className="text-xs text-slate-500">{formatDate(entry.createdAt)}</time>
                  </div>
                  <p className="mt-1 text-sm text-slate-300">
                    {roleLabels[entry.previousRole] || entry.previousRole}
                    {" → "}
                    {roleLabels[entry.newRole] || entry.newRole}
                    {entry.cellName && ` · ${entry.cellName}`}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">Changed by {entry.changedByName}</p>
                </article>
              ))}
              {!loading && data.history.length === 0 && (
                <p className="py-3 text-sm text-slate-400">No leadership changes have been recorded.</p>
              )}
            </div>
          </section>
        </main>
      </div>
      <Navibar />
    </div>
  );
}
