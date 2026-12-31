import { useCallback, useEffect, useMemo, useState } from "react";
import { Bell, Pencil, Plus, Save, Trash2, UserMinus, UserPlus, Users, Wallet } from "lucide-react";

import Header from "../../components/Header.jsx";
import Navibar from "../../components/Navibar.jsx";
import PageHeading from "../../components/PageHeading.jsx";
import SelectField from "../../components/SelectField.jsx";
import {
  addCellMember,
  assignCellLeaders,
  createCell,
  deleteCell,
  getCellAdminContributions,
  getCellAdminOverview,
  getCellAssignmentCandidates,
  removeCellMember,
  renameCell,
  sendCellNotification,
} from "../../lib/authApi.js";

const positions = [
  ["chair", "Cell leader"],
  ["secretary", "Cell secretary"],
  ["treasurer", "Cell treasurer"],
];

const positionLabels = Object.fromEntries(positions);
const cardClass = "rounded-[24px] border border-[#e5e7eb] bg-white p-5 dark:border-white/10 dark:bg-[#14161f]";

export default function CellAdmin() {
  const [cells, setCells] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [leaders, setLeaders] = useState({ chair: "", secretary: "", treasurer: "" });
  const [newCellName, setNewCellName] = useState("");
  const [renameValue, setRenameValue] = useState("");
  const [addingMemberId, setAddingMemberId] = useState("");
  const [contributionData, setContributionData] = useState(null);
  const [notification, setNotification] = useState({ title: "", body: "" });
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState("");
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  const loadCells = useCallback(async (preferredId = "") => {
    setError("");
    try {
      const loaded = await getCellAdminOverview();
      const list = Array.isArray(loaded) ? loaded : [];
      setCells(list);
      const selected = list.find((cell) => cell.id === preferredId) || list[0] || null;
      setSelectedId(selected?.id || "");
      setLeaders(selected?.leaders || { chair: "", secretary: "", treasurer: "" });
      setRenameValue(selected?.name || "");
    } catch (loadError) {
      setError(loadError.message || "Unable to load cell administration data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCells();
    getCellAssignmentCandidates()
      .then((rows) => setCandidates(Array.isArray(rows) ? rows : []))
      .catch(() => setCandidates([]));
  }, [loadCells]);

  const selectedCell = useMemo(
    () => cells.find((cell) => cell.id === selectedId) || null,
    [cells, selectedId],
  );

  useEffect(() => {
    if (!selectedId) {
      setContributionData(null);
      return;
    }
    let active = true;
    getCellAdminContributions(selectedId)
      .then((data) => {
        if (active) setContributionData(data);
      })
      .catch(() => {
        if (active) setContributionData(null);
      });
    return () => {
      active = false;
    };
  }, [selectedId, cells]);

  const selectCell = (cell) => {
    setSelectedId(cell.id);
    setLeaders(cell.leaders || { chair: "", secretary: "", treasurer: "" });
    setRenameValue(cell.name);
    setFeedback("");
    setError("");
  };

  const runAction = async (key, action, message) => {
    setBusyAction(key);
    setError("");
    setFeedback("");
    try {
      await action();
      if (message) setFeedback(message);
      return true;
    } catch (actionError) {
      setError(actionError.message || "The action could not be completed.");
      return false;
    } finally {
      setBusyAction("");
    }
  };

  const handleCreateCell = async (event) => {
    event.preventDefault();
    const name = newCellName.trim();
    if (!name) return;
    let createdId = "";
    const ok = await runAction(
      "create",
      async () => {
        const created = await createCell(name);
        createdId = created.id;
      },
      `${name} created.`,
    );
    if (ok) {
      setNewCellName("");
      await loadCells(createdId);
    }
  };

  const handleRenameCell = async (event) => {
    event.preventDefault();
    if (!selectedCell || !renameValue.trim()) return;
    await runAction(
      "rename",
      () => renameCell(selectedCell.id, renameValue.trim()),
      "Cell renamed.",
    );
    await loadCells(selectedCell.id);
  };

  const handleDeleteCell = async () => {
    if (!selectedCell) return;
    if (!window.confirm(`Delete ${selectedCell.name}? This is only allowed when the cell has no active members.`)) {
      return;
    }
    const ok = await runAction(
      "delete",
      () => deleteCell(selectedCell.id),
      "Cell deleted.",
    );
    if (ok) await loadCells();
  };

  const handleSaveLeaders = async (event) => {
    event.preventDefault();
    if (!selectedCell) return;
    const ok = await runAction(
      "leaders",
      () => assignCellLeaders(selectedCell.id, leaders),
      `${selectedCell.name} leadership assignments saved.`,
    );
    if (ok) await loadCells(selectedCell.id);
  };

  const availableCandidates = useMemo(() => {
    const memberIds = new Set((selectedCell?.members || []).map((member) => member.id));
    return candidates.filter((candidate) => !memberIds.has(candidate.id));
  }, [candidates, selectedCell]);

  const handleAddMember = async (event) => {
    event.preventDefault();
    if (!selectedCell || !addingMemberId) return;
    const ok = await runAction(
      "add-member",
      () => addCellMember(selectedCell.id, addingMemberId),
      "Member added to the cell.",
    );
    if (ok) {
      setAddingMemberId("");
      await loadCells(selectedCell.id);
    }
  };

  const handleRemoveMember = async (member) => {
    if (!selectedCell) return;
    if (!window.confirm(`Move ${member.fullName} out of ${selectedCell.name}?`)) return;
    const ok = await runAction(
      "remove-member",
      () => removeCellMember(selectedCell.id, member.id),
      `${member.fullName} removed from ${selectedCell.name}.`,
    );
    if (ok) await loadCells(selectedCell.id);
  };

  const handleSendNotification = async (event) => {
    event.preventDefault();
    if (!selectedCell) return;
    const ok = await runAction(
      "notify",
      async () => {
        const result = await sendCellNotification(selectedCell.id, notification);
        setFeedback(
          `Update published to ${selectedCell.name}. Push sent: ${result.sent}; pending devices: ${result.pending}; failed: ${result.failed}.`,
        );
      },
    );
    if (ok) setNotification({ title: "", body: "" });
  };

  return (
    <div className="adaptive-page app-shell min-h-screen bg-[#f8f9fb] pb-28 text-slate-900 lg:pb-10 dark:bg-[#0c0d12] dark:text-white">
      <div className="mx-auto min-h-screen max-w-7xl">
        <Header title="Cell oversight" backPath="/cell-admin" />
        <main className="space-y-6 px-4 pb-10 pt-6 sm:px-6 lg:px-10">
          <PageHeading
            eyebrow="Cell administration"
            title="All-cells oversight"
            description="Create and organize cells, manage rosters, appoint each cell's leadership, review contribution summaries, and send cell-wide notifications."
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

          <form onSubmit={handleCreateCell} className={`${cardClass} flex flex-col gap-3 sm:flex-row sm:items-end`}>
            <label className="flex-1 text-sm font-bold">
              Create a new cell
              <input
                value={newCellName}
                onChange={(event) => setNewCellName(event.target.value)}
                maxLength={100}
                placeholder="Cell name, e.g. Antioch"
                className="ui-input mt-1.5 w-full px-4 py-3 text-sm"
              />
            </label>
            <button
              type="submit"
              disabled={busyAction === "create" || !newCellName.trim()}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-indigo-700 px-5 text-sm font-extrabold text-white disabled:opacity-50"
            >
              <Plus size={16} />
              Create cell
            </button>
          </form>

          {loading && <p className={`${cardClass} text-sm text-slate-500 dark:text-slate-300`}>Loading cells...</p>}
          {!loading && cells.length === 0 && (
            <p className={`${cardClass} text-sm text-slate-500 dark:text-slate-300`}>
              No cells yet. Create the first cell above, then add members from the roster.
            </p>
          )}

          {cells.length > 0 && (
            <div className="grid items-start gap-5 lg:grid-cols-[280px_minmax(0,1fr)]">
              <section className={`${cardClass} p-4`}>
                <h2 className="px-2 text-sm font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  All cells
                </h2>
                <div className="mt-3 space-y-2">
                  {cells.map((cell) => (
                    <button
                      key={cell.id}
                      type="button"
                      onClick={() => selectCell(cell)}
                      className={`flex w-full items-center justify-between gap-2 rounded-2xl px-3 py-3 text-left transition ${
                        selectedId === cell.id
                          ? "bg-indigo-50 text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-100"
                          : "text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-white/[0.06]"
                      }`}
                    >
                      <span className="font-bold">{cell.name}</span>
                      <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                        <Users size={14} />
                        {cell.memberCount}
                      </span>
                    </button>
                  ))}
                </div>
              </section>

              {selectedCell && (
                <div className="space-y-5">
                  <section className={cardClass}>
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <p className="text-xs font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
                          Cell details
                        </p>
                        <h2 className="mt-1 text-xl font-extrabold">{selectedCell.name}</h2>
                      </div>
                      <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-600 dark:bg-white/[0.06] dark:text-slate-300">
                        {selectedCell.memberCount} members
                      </span>
                    </div>
                    <form onSubmit={handleRenameCell} className="mt-4 flex flex-col gap-2 sm:flex-row">
                      <input
                        value={renameValue}
                        onChange={(event) => setRenameValue(event.target.value)}
                        maxLength={100}
                        aria-label="Cell name"
                        className="ui-input min-h-11 flex-1 px-4 py-2.5 text-sm"
                      />
                      <button
                        type="submit"
                        disabled={busyAction === "rename" || !renameValue.trim()}
                        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-indigo-200 px-4 text-sm font-bold text-indigo-700 disabled:opacity-50 dark:border-indigo-500/30 dark:text-indigo-300"
                      >
                        <Pencil size={15} />
                        Rename
                      </button>
                      <button
                        type="button"
                        disabled={busyAction === "delete"}
                        onClick={() => void handleDeleteCell()}
                        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-rose-200 px-4 text-sm font-bold text-rose-600 disabled:opacity-50 dark:border-rose-900/50 dark:text-rose-300"
                      >
                        <Trash2 size={15} />
                        Delete
                      </button>
                    </form>
                  </section>

                  <section className={cardClass}>
                    <h2 className="text-lg font-extrabold">Cell roster</h2>
                    <div className="mt-4 grid gap-2 sm:grid-cols-2">
                      {selectedCell.members.map((member) => (
                        <div
                          key={member.id}
                          className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 px-3 py-2.5 dark:border-white/[0.07]"
                        >
                          <div className="min-w-0">
                            <span className="block truncate text-sm font-semibold">{member.fullName}</span>
                            {member.position && (
                              <span className="text-xs text-indigo-600 dark:text-indigo-300">
                                {positionLabels[member.position] || member.position}
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            disabled={busyAction === "remove-member"}
                            onClick={() => void handleRemoveMember(member)}
                            className="shrink-0 rounded-full border border-slate-200 p-2 text-slate-500 hover:border-rose-200 hover:text-rose-600 disabled:opacity-50 dark:border-white/10 dark:text-slate-300"
                            aria-label={`Remove ${member.fullName} from cell`}
                          >
                            <UserMinus size={14} />
                          </button>
                        </div>
                      ))}
                      {selectedCell.members.length === 0 && (
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                          This cell has no active members yet.
                        </p>
                      )}
                    </div>
                    <form onSubmit={handleAddMember} className="mt-4 flex flex-col gap-2 border-t border-slate-100 pt-4 dark:border-white/[0.07] sm:flex-row">
                      <SelectField
                        id="cell-add-member"
                        wrapperClassName="flex-1"
                        value={addingMemberId}
                        onChange={(event) => setAddingMemberId(event.target.value)}
                        placeholder={
                          availableCandidates.length > 0
                            ? "Choose a member to add"
                            : "No unassigned members available"
                        }
                        options={availableCandidates.map((candidate) => ({
                          value: candidate.id,
                          label: candidate.fullName,
                          description: candidate.cellGroup
                            ? `Currently in ${candidate.cellGroup}`
                            : candidate.email,
                        }))}
                      />
                      <button
                        type="submit"
                        disabled={busyAction === "add-member" || !addingMemberId}
                        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-indigo-700 px-4 text-sm font-bold text-white disabled:opacity-50"
                      >
                        <UserPlus size={15} />
                        Add to cell
                      </button>
                    </form>
                  </section>

                  <form onSubmit={handleSaveLeaders} className={cardClass}>
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-200">
                        <Users size={19} />
                      </span>
                      <div>
                        <h2 className="font-extrabold">Choose cell leaders</h2>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          Select a different member for each office.
                        </p>
                      </div>
                    </div>
                    <div className="mt-4 grid gap-3 sm:grid-cols-3">
                      {positions.map(([position, label]) => (
                        <label key={position} className="text-sm font-bold">
                          {label}
                          <SelectField
                            id={`cell-office-${position}`}
                            wrapperClassName="mt-1.5"
                            value={leaders[position] || ""}
                            onChange={(event) =>
                              setLeaders((current) => ({
                                ...current,
                                [position]: event.target.value,
                              }))
                            }
                            placeholder="Not assigned"
                            options={selectedCell.members.map((member) => ({
                              value: member.id,
                              label: member.fullName,
                            }))}
                          />
                        </label>
                      ))}
                    </div>
                    <button
                      disabled={busyAction === "leaders" || selectedCell.members.length === 0}
                      className="mt-4 inline-flex items-center gap-2 rounded-full bg-indigo-700 px-5 py-2.5 text-sm font-extrabold text-white disabled:opacity-50"
                    >
                      <Save size={16} />
                      {busyAction === "leaders" ? "Saving..." : "Save leadership"}
                    </button>
                  </form>

                  {contributionData && (
                    <section className={cardClass}>
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-200">
                            <Wallet size={19} />
                          </span>
                          <h2 className="font-extrabold">Contribution summary</h2>
                        </div>
                        <span className="text-sm font-extrabold text-emerald-700 dark:text-emerald-300">
                          Total: {Number(contributionData.summary?.total || 0).toLocaleString()}
                        </span>
                      </div>
                      <div className="mt-4 divide-y divide-slate-100 dark:divide-white/10">
                        {(contributionData.summary?.byMember || []).map((row) => (
                          <div key={row.userId} className="flex items-center justify-between gap-3 py-3 text-sm">
                            <span className="font-semibold">{row.memberName}</span>
                            <span className="text-slate-600 dark:text-slate-300">
                              {row.entries} entries ·{" "}
                              <strong>{Number(row.total).toLocaleString()}</strong>
                            </span>
                          </div>
                        ))}
                        {(contributionData.summary?.byMember || []).length === 0 && (
                          <p className="py-3 text-sm text-slate-500 dark:text-slate-400">
                            No contributions have been recorded for this cell yet.
                          </p>
                        )}
                      </div>
                    </section>
                  )}

                  <form onSubmit={handleSendNotification} className={cardClass}>
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-200">
                        <Bell size={19} />
                      </span>
                      <div>
                        <h2 className="font-extrabold">Notify this cell</h2>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          Publish an in-app update and send push notifications to subscribed members.
                        </p>
                      </div>
                    </div>
                    <input
                      value={notification.title}
                      onChange={(event) =>
                        setNotification((current) => ({ ...current, title: event.target.value }))
                      }
                      maxLength={120}
                      required
                      placeholder="Notification title"
                      className="ui-input mt-4 w-full px-4 py-3 text-sm"
                    />
                    <textarea
                      value={notification.body}
                      onChange={(event) =>
                        setNotification((current) => ({ ...current, body: event.target.value }))
                      }
                      maxLength={500}
                      rows={3}
                      required
                      placeholder="Message for the cell"
                      className="ui-input mt-3 w-full px-4 py-3 text-sm"
                    />
                    <button
                      disabled={busyAction === "notify"}
                      className="mt-3 inline-flex items-center gap-2 rounded-full bg-indigo-700 px-5 py-2.5 text-sm font-extrabold text-white disabled:opacity-60"
                    >
                      <Bell size={16} />
                      {busyAction === "notify" ? "Sending..." : "Send cell notification"}
                    </button>
                  </form>
                </div>
              )}
            </div>
          )}
        </main>
      </div>
      <Navibar />
    </div>
  );
}
