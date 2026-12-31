import { useCallback, useEffect, useState } from "react";
import { Building2, Megaphone, Plus, Save, Trash2, Users } from "lucide-react";

import Header from "../components/Header.jsx";
import Navibar from "../components/Navibar.jsx";
import PageHeading from "../components/PageHeading.jsx";
import useAuth from "../context/useAuth.js";
import {
  createDepartment,
  createDepartmentAnnouncement,
  deleteDepartment,
  deleteDepartmentAnnouncement,
  getDepartmentDetail,
  getDepartmentList,
  updateDepartment,
  updateDepartmentLeaders,
} from "../lib/authApi.js";
import { getRolePaths } from "../lib/rolePaths.js";

const cardClass = "ui-card rounded-[26px] border p-5 sm:p-6";
const inputClass = "ui-input mt-1.5 w-full px-4 py-3 text-sm";

export default function Departments() {
  const { user } = useAuth();
  const paths = getRolePaths(user?.role);
  const [departments, setDepartments] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [detail, setDetail] = useState(null);
  const [leaderIds, setLeaderIds] = useState([]);
  const [newDepartment, setNewDepartment] = useState({ name: "", description: "" });
  const [editDepartment, setEditDepartment] = useState({ name: "", description: "" });
  const [announcement, setAnnouncement] = useState({ title: "", body: "" });
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  const loadDepartments = useCallback(async (preferredId = "") => {
    setLoading(true);
    setError("");
    try {
      const rows = await getDepartmentList();
      const list = Array.isArray(rows) ? rows : [];
      setDepartments(list);
      const selected = list.find((item) => item.id === preferredId) || list[0];
      setSelectedId(selected?.id || "");
      if (selected) {
        setEditDepartment({
          name: selected.name,
          description: selected.description || "",
        });
      }
    } catch (loadError) {
      setError(loadError.message || "Unable to load departments.");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadDetail = useCallback(async (departmentId) => {
    if (!departmentId) {
      setDetail(null);
      return;
    }
    setDetailLoading(true);
    try {
      const loaded = await getDepartmentDetail(departmentId);
      setDetail(loaded);
      setLeaderIds((loaded.leaders || []).map((leader) => leader.id));
    } catch (loadError) {
      setError(loadError.message || "Unable to load department details.");
    } finally {
      setDetailLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDepartments();
  }, [loadDepartments]);

  useEffect(() => {
    void loadDetail(selectedId);
  }, [selectedId, loadDetail]);

  const run = async (action, message) => {
    setBusy(true);
    setError("");
    setFeedback("");
    try {
      await action();
      setFeedback(message);
      await loadDepartments(selectedId);
      await loadDetail(selectedId);
      return true;
    } catch (actionError) {
      setError(actionError.message || "The change could not be saved.");
      return false;
    } finally {
      setBusy(false);
    }
  };

  const handleSelect = (department) => {
    setSelectedId(department.id);
    setEditDepartment({
      name: department.name,
      description: department.description || "",
    });
    setFeedback("");
    setError("");
  };

  const handleCreate = async (event) => {
    event.preventDefault();
    if (!newDepartment.name.trim()) return;
    setBusy(true);
    setError("");
    setFeedback("");
    try {
      const created = await createDepartment({
        name: newDepartment.name.trim(),
        description: newDepartment.description.trim(),
      });
      setNewDepartment({ name: "", description: "" });
      await loadDepartments(created.id);
      setFeedback("Department created.");
    } catch (actionError) {
      setError(actionError.message || "Unable to create department.");
    } finally {
      setBusy(false);
    }
  };

  const handleUpdate = async (event) => {
    event.preventDefault();
    if (!detail || !editDepartment.name.trim()) return;
    await run(
      () =>
        updateDepartment(detail.department.id, {
          name: editDepartment.name.trim(),
          description: editDepartment.description.trim(),
        }),
      "Department details saved.",
    );
  };

  const handleDelete = async () => {
    if (!detail) return;
    if (!window.confirm(`Delete ${detail.department.name}? This removes memberships and announcements.`)) {
      return;
    }
    setBusy(true);
    setError("");
    setFeedback("");
    try {
      await deleteDepartment(detail.department.id);
      setSelectedId("");
      setDetail(null);
      await loadDepartments();
      setFeedback("Department deleted.");
    } catch (actionError) {
      setError(actionError.message || "Unable to delete department.");
    } finally {
      setBusy(false);
    }
  };

  const handleSaveLeaders = async (event) => {
    event.preventDefault();
    if (!detail) return;
    await run(
      () => updateDepartmentLeaders(detail.department.id, leaderIds),
      "Department leaders updated.",
    );
  };

  const handleCreateAnnouncement = async (event) => {
    event.preventDefault();
    if (!detail || !announcement.title.trim() || !announcement.body.trim()) return;
    setBusy(true);
    setError("");
    setFeedback("");
    try {
      await createDepartmentAnnouncement(detail.department.id, {
        title: announcement.title.trim(),
        body: announcement.body.trim(),
      });
      setAnnouncement({ title: "", body: "" });
      await loadDetail(detail.department.id);
      setFeedback("Department announcement posted.");
    } catch (actionError) {
      setError(actionError.message || "Unable to post announcement.");
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteAnnouncement = async (announcementId) => {
    if (!detail) return;
    await run(
      () => deleteDepartmentAnnouncement(detail.department.id, announcementId),
      "Department announcement removed.",
    );
  };

  const toggleLeader = (userId) => {
    setLeaderIds((current) =>
      current.includes(userId)
        ? current.filter((id) => id !== userId)
        : [...current, userId],
    );
  };

  const canManageDepartments = ["church-admin", "superadmin"].includes(user?.role);

  return (
    <div className="adaptive-page app-shell min-h-screen bg-[#f8f9fb] pb-28 text-slate-900 lg:pb-10 dark:bg-[#0c0d12] dark:text-white">
      <div className="mx-auto min-h-screen max-w-7xl">
        <Header title="Departments" backPath={paths.home} />
        <main className="space-y-6 px-4 pb-10 pt-6 sm:px-6 lg:px-10">
          <PageHeading
            eyebrow="Community"
            title="Departments"
            description="See department membership, leaders, and updates. Church administrators can create departments, assign leaders, and manage announcements."
            icon={Building2}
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

          {canManageDepartments && (
            <form onSubmit={handleCreate} className={`${cardClass} grid gap-3 sm:grid-cols-[1fr_1.5fr_auto] sm:items-end`}>
              <label className="text-sm font-bold">
                New department
                <input
                  value={newDepartment.name}
                  onChange={(event) =>
                    setNewDepartment((current) => ({ ...current, name: event.target.value }))
                  }
                  maxLength={100}
                  placeholder="e.g. Media Team"
                  className={inputClass}
                />
              </label>
              <label className="text-sm font-bold">
                Description
                <input
                  value={newDepartment.description}
                  onChange={(event) =>
                    setNewDepartment((current) => ({
                      ...current,
                      description: event.target.value,
                    }))
                  }
                  maxLength={500}
                  placeholder="Optional description"
                  className={inputClass}
                />
              </label>
              <button
                type="submit"
                disabled={busy || !newDepartment.name.trim()}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-indigo-700 px-5 text-sm font-extrabold text-white disabled:opacity-50"
              >
                <Plus size={16} />
                Add
              </button>
            </form>
          )}

          <div className="grid items-start gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
            <section className={`${cardClass} p-3`}>
              <h2 className="px-2 py-2 text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                All departments
              </h2>
              {loading ? (
                <p className="px-2 py-4 text-sm text-slate-500 dark:text-slate-400">Loading departments...</p>
              ) : departments.length === 0 ? (
                <p className="px-2 py-4 text-sm text-slate-500 dark:text-slate-400">No departments are configured yet.</p>
              ) : (
                <div className="space-y-1">
                  {departments.map((department) => (
                    <button
                      key={department.id}
                      type="button"
                      onClick={() => handleSelect(department)}
                      className={`flex w-full items-center justify-between gap-2 rounded-2xl px-3 py-3 text-left transition ${
                        selectedId === department.id
                          ? "bg-indigo-50 text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-100"
                          : "text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-white/[0.05]"
                      }`}
                    >
                      <span className="min-w-0">
                        <span className="block truncate font-bold">{department.name}</span>
                        {department.isMember && (
                          <span className="text-[10px] font-bold uppercase tracking-wide text-indigo-600 dark:text-indigo-300">
                            Member
                          </span>
                        )}
                      </span>
                      <span className="inline-flex shrink-0 items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                        <Users size={14} />
                        {department.memberCount}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </section>

            <div className="space-y-5">
              {detailLoading && (
                <section className={cardClass}>
                  <p className="text-sm text-slate-500 dark:text-slate-400">Loading department...</p>
                </section>
              )}
              {!detailLoading && !detail && (
                <section className={cardClass}>
                  <p className="text-sm text-slate-500 dark:text-slate-400">Select a department to see its members and updates.</p>
                </section>
              )}
              {detail && (
                <>
                  <section className={cardClass}>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
                          Department
                        </p>
                        <h2 className="mt-1 text-2xl font-extrabold tracking-tight">
                          {detail.department.name}
                        </h2>
                        {detail.department.description && (
                          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                            {detail.department.description}
                          </p>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {detail.isMember && (
                          <span className="rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-200">
                            You are a member
                          </span>
                        )}
                        {detail.isLeader && (
                          <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200">
                            Department leader
                          </span>
                        )}
                      </div>
                    </div>

                    {detail.canManageDepartment && (
                      <form onSubmit={handleUpdate} className="mt-5 grid gap-3 border-t border-slate-100 pt-5 dark:border-white/[0.07] sm:grid-cols-[1fr_1.5fr_auto] sm:items-end">
                        <label className="text-sm font-bold">
                          Name
                          <input
                            value={editDepartment.name}
                            onChange={(event) =>
                              setEditDepartment((current) => ({ ...current, name: event.target.value }))
                            }
                            maxLength={100}
                            className={inputClass}
                          />
                        </label>
                        <label className="text-sm font-bold">
                          Description
                          <input
                            value={editDepartment.description}
                            onChange={(event) =>
                              setEditDepartment((current) => ({
                                ...current,
                                description: event.target.value,
                              }))
                            }
                            maxLength={500}
                            className={inputClass}
                          />
                        </label>
                        <div className="flex gap-2">
                          <button
                            type="submit"
                            disabled={busy}
                            className="inline-flex min-h-12 items-center gap-1.5 rounded-full bg-indigo-700 px-4 text-sm font-extrabold text-white disabled:opacity-50"
                          >
                            <Save size={15} />
                            Save
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={handleDelete}
                            className="inline-flex min-h-12 items-center rounded-full border border-rose-200 px-3.5 text-sm font-bold text-rose-600 disabled:opacity-50 dark:border-rose-900/50 dark:text-rose-300"
                            aria-label="Delete department"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </form>
                    )}
                  </section>

                  <section className={cardClass}>
                    <h3 className="text-lg font-extrabold tracking-tight">Members</h3>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                      {detail.members.length} active members
                    </p>
                    {detail.members.length === 0 ? (
                      <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">No members are assigned yet.</p>
                    ) : (
                      <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                        {detail.members.map((member) => (
                          <div
                            key={member.id}
                            className="flex items-center justify-between gap-3 rounded-2xl border border-slate-100 px-3.5 py-3 dark:border-white/[0.07]"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-sm font-bold">{member.fullName}</p>
                              <p className="truncate text-xs text-slate-500 dark:text-slate-400">{member.email}</p>
                            </div>
                            {detail.leaders.some((leader) => leader.id === member.id) && (
                              <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-extrabold uppercase text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200">
                                Leader
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </section>

                  {(detail.canManageLeaders || detail.leaders.length > 0) && (
                    <section className={cardClass}>
                      <h3 className="text-lg font-extrabold tracking-tight">Department leaders</h3>
                      {detail.canManageLeaders ? (
                        <form onSubmit={handleSaveLeaders} className="mt-4">
                          <div className="grid gap-2 sm:grid-cols-2">
                            {detail.members.map((member) => (
                              <label
                                key={member.id}
                                className="flex items-center gap-3 rounded-2xl border border-slate-100 px-3.5 py-3 text-sm font-semibold dark:border-white/[0.07]"
                              >
                                <input
                                  type="checkbox"
                                  checked={leaderIds.includes(member.id)}
                                  onChange={() => toggleLeader(member.id)}
                                  className="h-4 w-4 accent-indigo-700"
                                />
                                <span className="min-w-0 truncate">{member.fullName}</span>
                              </label>
                            ))}
                          </div>
                          {detail.members.length === 0 ? (
                            <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                              Add members to the department before assigning leaders.
                            </p>
                          ) : (
                            <button
                              type="submit"
                              disabled={busy}
                              className="mt-4 inline-flex items-center gap-2 rounded-full bg-indigo-700 px-5 py-2.5 text-sm font-extrabold text-white disabled:opacity-50"
                            >
                              <Save size={15} />
                              Save leaders
                            </button>
                          )}
                        </form>
                      ) : (
                        <div className="mt-4 flex flex-wrap gap-2">
                          {detail.leaders.map((leader) => (
                            <span
                              key={leader.id}
                              className="rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-200"
                            >
                              {leader.fullName}
                            </span>
                          ))}
                        </div>
                      )}
                    </section>
                  )}

                  <section className={cardClass}>
                    <div className="flex items-center gap-2">
                      <Megaphone size={19} className="text-indigo-600 dark:text-indigo-300" />
                      <h3 className="text-lg font-extrabold tracking-tight">Department announcements</h3>
                    </div>
                    {detail.canManageAnnouncements && (
                      <form onSubmit={handleCreateAnnouncement} className="mt-4 space-y-3">
                        <input
                          value={announcement.title}
                          onChange={(event) =>
                            setAnnouncement((current) => ({
                              ...current,
                              title: event.target.value,
                            }))
                          }
                          maxLength={150}
                          placeholder="Announcement title"
                          className="ui-input w-full px-4 py-3 text-sm"
                        />
                        <textarea
                          value={announcement.body}
                          onChange={(event) =>
                            setAnnouncement((current) => ({
                              ...current,
                              body: event.target.value,
                            }))
                          }
                          maxLength={4000}
                          rows={3}
                          placeholder="Share an update with this department"
                          className="ui-input w-full px-4 py-3 text-sm"
                        />
                        <button
                          type="submit"
                          disabled={
                            busy ||
                            !announcement.title.trim() ||
                            !announcement.body.trim()
                          }
                          className="inline-flex items-center gap-2 rounded-full bg-indigo-700 px-5 py-2.5 text-sm font-extrabold text-white disabled:opacity-50"
                        >
                          <Megaphone size={15} />
                          Post announcement
                        </button>
                      </form>
                    )}
                    {detail.announcements.length === 0 ? (
                      <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
                        No announcements have been posted for this department.
                      </p>
                    ) : (
                      <div className="mt-4 divide-y divide-slate-100 dark:divide-white/[0.07]">
                        {detail.announcements.map((item) => (
                          <article key={item.id} className="py-4 first:pt-0 last:pb-0">
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <h4 className="font-bold">{item.title}</h4>
                                <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                                  {item.body}
                                </p>
                                <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                                  {item.authorName} ·{" "}
                                  {new Date(String(item.createdAt).replace(" ", "T")).toLocaleString()}
                                </p>
                              </div>
                              {detail.canManageAnnouncements && (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => void handleDeleteAnnouncement(item.id)}
                                  className="shrink-0 rounded-full border border-rose-200 p-2 text-rose-600 disabled:opacity-50 dark:border-rose-900/50 dark:text-rose-300"
                                  aria-label="Delete announcement"
                                >
                                  <Trash2 size={14} />
                                </button>
                              )}
                            </div>
                          </article>
                        ))}
                      </div>
                    )}
                  </section>
                </>
              )}
            </div>
          </div>
        </main>
      </div>
      <Navibar />
    </div>
  );
}
