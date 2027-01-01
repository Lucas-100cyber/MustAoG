import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Clock3, MessageCircle, Send } from "lucide-react";

import Header from "../components/Header.jsx";
import Navibar from "../components/Navibar.jsx";
import PageHeading from "../components/PageHeading.jsx";
import useAuth from "../context/useAuth.js";
import {
  createFeedback,
  getFeedbackList,
  getMyFeedback,
  updateFeedback,
} from "../lib/authApi.js";

const cardClass = "ui-card rounded-[26px] border p-5 sm:p-6";
const inputClass = "ui-input mt-1.5 w-full px-4 py-3 text-sm";

const categories = [
  ["feedback", "Feedback or suggestion"],
  ["issue", "Report an issue"],
  ["complaint", "Complaint"],
];
const statuses = [
  ["open", "Open"],
  ["in_progress", "In progress"],
  ["resolved", "Resolved"],
];
const categoryLabels = Object.fromEntries(categories);
const statusLabels = Object.fromEntries(statuses);
const managerRoles = ["church-admin", "superadmin", "secretary"];

function formatDate(value) {
  if (!value) return "";
  const date = new Date(String(value).replace(" ", "T"));
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString();
}

function StatusBadge({ status }) {
  const tone =
    status === "resolved"
      ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
      : status === "in_progress"
        ? "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300"
        : "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300";
  return (
    <span className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide ${tone}`}>
      {statusLabels[status] || status}
    </span>
  );
}

function FeedbackCard({ item, manager = false, busy, onStatusChange, onSaveReply }) {
  const [reply, setReply] = useState(item.adminReply || "");
  const [expanded, setExpanded] = useState(manager);

  useEffect(() => {
    setReply(item.adminReply || "");
  }, [item.adminReply]);

  return (
    <article className={`${cardClass} space-y-3`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
            {categoryLabels[item.category] || item.category}
            {manager && item.memberName ? ` · ${item.memberName}` : ""}
          </p>
          <h3 className="mt-1 font-extrabold text-slate-900 dark:text-white">
            {item.subject}
          </h3>
        </div>
        <StatusBadge status={item.status} />
      </div>
      <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        {item.message}
      </p>
      {manager && item.memberEmail && (
        <p className="text-xs text-slate-500 dark:text-slate-400">{item.memberEmail}</p>
      )}
      <p className="text-xs text-slate-400">
        Sent {formatDate(item.createdAt)}
        {item.resolvedAt ? ` · Resolved ${formatDate(item.resolvedAt)}` : ""}
      </p>
      {item.adminReply && !manager && (
        <div className="rounded-2xl bg-indigo-50/80 p-3.5 text-sm text-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-100">
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
            Reply from MustAG
          </p>
          <p className="mt-1 whitespace-pre-wrap">{item.adminReply}</p>
        </div>
      )}
      {manager && (
        <div className="border-t border-slate-100 pt-3 dark:border-white/[0.07]">
          <div className="flex flex-wrap gap-2">
            {statuses.map(([value, label]) => (
              <button
                key={value}
                type="button"
                disabled={busy || item.status === value}
                onClick={() => onStatusChange(item.id, value)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition disabled:opacity-50 ${
                  item.status === value
                    ? "bg-indigo-700 text-white"
                    : "border border-slate-200 text-slate-600 hover:border-indigo-300 dark:border-white/10 dark:text-slate-300"
                }`}
              >
                {label}
              </button>
            ))}
            {(item.status !== "open" || item.adminReply) && (
              <button
                type="button"
                disabled={busy}
                onClick={() => setExpanded((open) => !open)}
                className="ml-auto text-xs font-bold text-indigo-700 disabled:opacity-50 dark:text-indigo-300"
              >
                {expanded ? "Hide reply" : "Reply"}
              </button>
            )}
          </div>
          {expanded && (
            <form
              className="mt-3 space-y-2"
              onSubmit={(event) => {
                event.preventDefault();
                onSaveReply(item.id, reply.trim(), item.status);
              }}
            >
              <textarea
                value={reply}
                onChange={(event) => setReply(event.target.value)}
                maxLength={4000}
                rows={3}
                placeholder="Write a reply for the member..."
                className="ui-input w-full resize-y px-4 py-3 text-sm"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={busy || !reply.trim()}
                  className="inline-flex h-10 items-center gap-2 rounded-full bg-indigo-700 px-4 text-sm font-bold text-white disabled:opacity-50"
                >
                  <Send size={14} /> Save reply
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </article>
  );
}

export default function FeedbackCenter() {
  const { user } = useAuth();
  const canManage = managerRoles.includes(user?.role);
  const [tab, setTab] = useState("mine");
  const [form, setForm] = useState({
    category: "feedback",
    subject: "",
    message: "",
  });
  const [myFeedback, setMyFeedback] = useState([]);
  const [allFeedback, setAllFeedback] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const tasks = [getMyFeedback()];
      if (canManage) tasks.push(getFeedbackList());
      const [mine, all] = await Promise.all(tasks);
      setMyFeedback(Array.isArray(mine) ? mine : []);
      if (canManage) setAllFeedback(Array.isArray(all) ? all : []);
    } catch (loadError) {
      setError(loadError.message || "Feedback could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [canManage]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (saving) return;
    setError("");
    setFeedback("");
    if (!form.subject.trim() || !form.message.trim()) {
      setError("Add a subject and a message before sending.");
      return;
    }
    setSaving(true);
    try {
      await createFeedback({
        category: form.category,
        subject: form.subject.trim(),
        message: form.message.trim(),
      });
      setForm({ category: "feedback", subject: "", message: "" });
      setFeedback("Your message was sent to the MustAG team.");
      setTab("mine");
      await load();
    } catch (submitError) {
      setError(submitError.message || "Feedback could not be sent.");
    } finally {
      setSaving(false);
    }
  };

  const updateItem = async (id, details, message) => {
    setBusyId(id);
    setError("");
    setFeedback("");
    try {
      const saved = await updateFeedback(id, details);
      setAllFeedback((current) =>
        current.map((item) => (item.id === id ? { ...item, ...saved } : item)),
      );
      if (message) setFeedback(message);
    } catch (updateError) {
      setError(updateError.message || "Feedback could not be updated.");
    } finally {
      setBusyId("");
    }
  };

  const openCount = allFeedback.filter((item) => item.status !== "resolved").length;

  return (
    <div className="adaptive-page app-shell min-h-screen bg-[#f8f9fb] pb-28 text-slate-900 lg:pb-10 dark:bg-[#0c0d12] dark:text-white">
      <div className="mx-auto min-h-screen max-w-5xl">
        <Header title="Feedback & support" backPath="/more" />
        <main className="space-y-6 px-4 pb-10 pt-6 sm:px-6 lg:px-10">
          <PageHeading
            eyebrow="Support"
            title="Feedback, issues & complaints"
            description="Send a suggestion, report a problem, or follow up on a concern with the MustAG team."
            icon={MessageCircle}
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

          <div className="flex flex-wrap gap-2">
            {[
              ["send", "Send feedback"],
              ["mine", "My messages"],
              ...(canManage ? [["manage", `Manage${openCount ? ` (${openCount})` : ""}`]] : []),
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setTab(value)}
                className={`rounded-full px-4 py-2 text-sm font-bold transition ${
                  tab === value
                    ? "bg-indigo-700 text-white"
                    : "border border-slate-200 bg-white text-slate-600 dark:border-white/10 dark:bg-[#14161f] dark:text-slate-300"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {tab === "send" && (
            <section className={cardClass}>
              <div className="flex items-center gap-2">
                <MessageCircle size={19} className="text-indigo-600 dark:text-indigo-300" />
                <h2 className="text-lg font-extrabold">Share with MustAG</h2>
              </div>
              <form onSubmit={handleSubmit} className="mt-4 space-y-4">
                <label className="block text-sm font-bold">
                  Type
                  <select
                    value={form.category}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, category: event.target.value }))
                    }
                    className={inputClass}
                  >
                    {categories.map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-sm font-bold">
                  Subject
                  <input
                    value={form.subject}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, subject: event.target.value }))
                    }
                    maxLength={160}
                    required
                    placeholder="Brief summary"
                    className={inputClass}
                  />
                </label>
                <label className="block text-sm font-bold">
                  Message
                  <textarea
                    value={form.message}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, message: event.target.value }))
                    }
                    maxLength={4000}
                    required
                    rows={5}
                    placeholder="Tell us what happened or what could be improved..."
                    className={`${inputClass} resize-y`}
                  />
                </label>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-indigo-700 px-5 text-sm font-bold text-white disabled:opacity-50"
                >
                  <Send size={15} /> {saving ? "Sending..." : "Send message"}
                </button>
              </form>
            </section>
          )}

          {tab === "mine" && (
            <section className="space-y-4">
              {loading ? (
                <p className={`${cardClass} text-sm text-slate-500 dark:text-slate-400`}>Loading your messages...</p>
              ) : myFeedback.length === 0 ? (
                <div className={`${cardClass} flex items-center gap-3 text-sm text-slate-500 dark:text-slate-400`}>
                  <Clock3 size={18} /> You have not sent any feedback yet.
                </div>
              ) : (
                myFeedback.map((item) => <FeedbackCard key={item.id} item={item} />)
              )}
            </section>
          )}

          {tab === "manage" && canManage && (
            <section className="space-y-4">
              {loading ? (
                <p className={`${cardClass} text-sm text-slate-500 dark:text-slate-400`}>Loading feedback...</p>
              ) : allFeedback.length === 0 ? (
                <div className={`${cardClass} flex items-center gap-3 text-sm text-slate-500 dark:text-slate-400`}>
                  <CheckCircle2 size={18} /> No feedback has been submitted yet.
                </div>
              ) : (
                allFeedback.map((item) => (
                  <FeedbackCard
                    key={item.id}
                    item={item}
                    manager
                    busy={busyId === item.id}
                    onStatusChange={(id, status) =>
                      void updateItem(id, { status }, "Status updated.")
                    }
                    onSaveReply={(id, adminReply, status) =>
                      void updateItem(
                        id,
                        { adminReply, status: status === "open" ? "in_progress" : status },
                        "Reply saved.",
                      )
                    }
                  />
                ))
              )}
            </section>
          )}
        </main>
      </div>
      <Navibar />
    </div>
  );
}
