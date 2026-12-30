import { useCallback, useEffect, useMemo, useState } from "react";
import { Bell, Save, Users } from "lucide-react";

import Header from "../../components/Header.jsx";
import Navibar from "../../components/Navibar.jsx";
import PageHeading from "../../components/PageHeading.jsx";
import SelectField from "../../components/SelectField.jsx";
import {
  assignCellLeaders,
  getCellAdminOverview,
  sendCellNotification,
} from "../../lib/authApi.js";

const positions = [
  ["chair", "Cell leader"],
  ["secretary", "Cell secretary"],
  ["treasurer", "Cell treasurer"],
];

const positionLabels = Object.fromEntries(positions);

export default function CellAdmin() {
  const [cells, setCells] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [leaders, setLeaders] = useState({ chair: "", secretary: "", treasurer: "" });
  const [notification, setNotification] = useState({ title: "", body: "" });
  const [loading, setLoading] = useState(true);
  const [savingLeaders, setSavingLeaders] = useState(false);
  const [sendingNotification, setSendingNotification] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  const loadCells = useCallback(async (preferredId = "") => {
    setError("");
    try {
      const loaded = await getCellAdminOverview();
      setCells(loaded);
      const selected = loaded.find((cell) => cell.id === preferredId) || loaded[0];
      setSelectedId(selected?.id || "");
      setLeaders(selected?.leaders || { chair: "", secretary: "", treasurer: "" });
    } catch (loadError) {
      setError(loadError.message || "Unable to load cell administration data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCells();
  }, [loadCells]);

  const selectedCell = useMemo(
    () => cells.find((cell) => cell.id === selectedId) || null,
    [cells, selectedId],
  );

  const handleSaveLeaders = async (event) => {
    event.preventDefault();
    if (!selectedCell) return;
    setError("");
    setFeedback("");
    setSavingLeaders(true);
    try {
      await assignCellLeaders(selectedCell.id, leaders);
      await loadCells(selectedCell.id);
      setFeedback(`${selectedCell.name} leadership assignments saved.`);
    } catch (saveError) {
      setError(saveError.message || "Unable to save cell leadership.");
    } finally {
      setSavingLeaders(false);
    }
  };

  const handleSendNotification = async (event) => {
    event.preventDefault();
    if (!selectedCell) return;
    setError("");
    setFeedback("");
    setSendingNotification(true);
    try {
      const result = await sendCellNotification(selectedCell.id, notification);
      setFeedback(
        `Update published to ${selectedCell.name}. Push sent: ${result.sent}; pending devices: ${result.pending}; failed: ${result.failed}.`,
      );
      setNotification({ title: "", body: "" });
    } catch (sendError) {
      setError(sendError.message || "Unable to send cell notification.");
    } finally {
      setSendingNotification(false);
    }
  };

  return (
    <div className="adaptive-page app-shell min-h-screen bg-[#f8f9fb] pb-28 lg:pb-10 text-slate-900 dark:bg-[#0c0d12] dark:text-white">
      <div className="mx-auto min-h-screen max-w-7xl">
        <Header title="Cell oversight" backPath="/cell-admin" />
        <main className="space-y-6 px-4 pb-10 pt-6 sm:px-6 lg:px-10">
          <PageHeading
            eyebrow="Cell administration"
            title="All-cells oversight"
            description="Track all cell rosters, appoint each cell's leader, secretary, and treasurer, and send cell-wide notifications. Cell activities remain managed by cell leaders."
          />

          {error && <p role="alert" className="rounded-2xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">{error}</p>}
          {feedback && <p role="status" className="rounded-2xl border border-emerald-400/25 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">{feedback}</p>}

          {loading && <p className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 text-sm text-slate-300">Loading cells...</p>}
          {!loading && cells.length === 0 && !error && (
            <p className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 text-sm text-slate-300">
              No cells are currently available. Cells appear here once members are assigned to a cell group.
            </p>
          )}

          {cells.length > 0 && (
            <div className="grid items-start gap-5 lg:grid-cols-[280px_minmax(0,1fr)]">
              <section className="rounded-[24px] border border-white/10 bg-[#14161f] p-4">
                <h2 className="px-2 text-sm font-extrabold uppercase tracking-wider text-slate-400">All cells</h2>
                <div className="mt-3 space-y-2">
                  {cells.map((cell) => (
                    <button
                      key={cell.id}
                      type="button"
                      onClick={() => {
                        setSelectedId(cell.id);
                        setLeaders(cell.leaders);
                        setFeedback("");
                      }}
                      className={`flex w-full items-center justify-between gap-2 rounded-2xl px-3 py-3 text-left transition ${
                        selectedId === cell.id
                          ? "bg-indigo-500/15 text-indigo-100"
                          : "text-slate-300 hover:bg-white/[0.06]"
                      }`}
                    >
                      <span className="font-bold">{cell.name}</span>
                      <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                        <Users size={14} />
                        {cell.memberCount}
                      </span>
                    </button>
                  ))}
                </div>
              </section>

              {selectedCell && (
                <div className="space-y-5">
                  <section className="rounded-[24px] border border-white/10 bg-[#14161f] p-5">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-xs font-extrabold uppercase tracking-wider text-indigo-300">Cell roster</p>
                        <h2 className="mt-1 text-xl font-extrabold">{selectedCell.name}</h2>
                      </div>
                      <span className="rounded-full bg-white/[0.06] px-3 py-1.5 text-xs font-bold text-slate-300">
                        {selectedCell.memberCount} members
                      </span>
                    </div>
                    <div className="mt-4 grid gap-2 sm:grid-cols-2">
                      {selectedCell.members.map((member) => (
                        <div key={member.id} className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-white/[0.03] px-3 py-2.5">
                          <span className="min-w-0 truncate text-sm font-semibold text-slate-200">{member.fullName}</span>
                          {member.position && <span className="shrink-0 text-xs text-indigo-300">{positionLabels[member.position] || member.position}</span>}
                        </div>
                      ))}
                      {selectedCell.members.length === 0 && <p className="text-sm text-slate-400">This cell has no active members.</p>}
                    </div>
                  </section>

                  <form onSubmit={handleSaveLeaders} className="rounded-[24px] border border-white/10 bg-[#14161f] p-5">
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-200"><Users size={19} /></span>
                      <div>
                        <h2 className="font-extrabold">Choose cell leaders</h2>
                        <p className="mt-0.5 text-xs text-slate-400">Select different members for each office.</p>
                      </div>
                    </div>
                    <div className="mt-4 grid gap-3 sm:grid-cols-3">
                      {positions.map(([position, label]) => (
                        <label key={position} className="text-sm font-bold text-slate-300">
                          {label}
                          <SelectField
                            id={`cell-office-${position}`}
                            wrapperClassName="mt-1.5"
                            value={leaders[position] || ""}
                            onChange={(event) => setLeaders((current) => ({ ...current, [position]: event.target.value }))}
                            placeholder="Not assigned"
                            options={selectedCell.members.map((member) => ({
                              value: member.id,
                              label: member.fullName,
                            }))}
                          />
                        </label>
                      ))}
                    </div>
                    <button disabled={savingLeaders || selectedCell.members.length === 0} className="mt-4 inline-flex items-center gap-2 rounded-full bg-indigo-600 px-5 py-2.5 text-sm font-extrabold text-white disabled:opacity-50">
                      <Save size={16} />
                      {savingLeaders ? "Saving..." : "Save leadership"}
                    </button>
                  </form>

                  <form onSubmit={handleSendNotification} className="rounded-[24px] border border-white/10 bg-[#14161f] p-5">
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-200"><Bell size={19} /></span>
                      <div>
                        <h2 className="font-extrabold">Notify this cell</h2>
                        <p className="mt-0.5 text-xs text-slate-400">Publish an in-app update and send push notifications to subscribed members.</p>
                      </div>
                    </div>
                    <input
                      value={notification.title}
                      onChange={(event) => setNotification((current) => ({ ...current, title: event.target.value }))}
                      maxLength={120}
                      required
                      placeholder="Notification title"
                      className="ui-input mt-4 w-full px-4 py-3 text-sm"
                    />
                    <textarea
                      value={notification.body}
                      onChange={(event) => setNotification((current) => ({ ...current, body: event.target.value }))}
                      maxLength={500}
                      rows={3}
                      required
                      placeholder="Message for the cell"
                      className="ui-input mt-3 w-full px-4 py-3 text-sm"
                    />
                    <button disabled={sendingNotification} className="mt-3 inline-flex items-center gap-2 rounded-full bg-indigo-600 px-5 py-2.5 text-sm font-extrabold text-white disabled:opacity-60">
                      <Bell size={16} />
                      {sendingNotification ? "Sending..." : "Send cell notification"}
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
