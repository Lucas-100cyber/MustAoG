import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { MessageSquarePlus, Send } from "lucide-react";

import Modal from "./Modal.jsx";
import { createFeedback } from "../lib/authApi.js";

const categories = [
  { value: "feedback", label: "Feedback or suggestion" },
  { value: "issue", label: "Report an issue" },
  { value: "complaint", label: "Complaint" },
];

export default function FeedbackQuickAction() {
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    category: "feedback",
    subject: "",
    message: "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  if (location.pathname === "/feedback") return null;

  const close = () => {
    if (saving) return;
    setOpen(false);
    setError("");
    setSent(false);
  };

  const submit = async (event) => {
    event.preventDefault();
    if (saving) return;
    setError("");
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
      setSent(true);
    } catch (submitError) {
      setError(submitError.message || "Your message could not be sent.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Send feedback or report an issue"
        title="Send feedback"
        className="fixed bottom-24 right-4 z-40 inline-flex h-12 w-12 items-center justify-center rounded-full bg-indigo-700 text-white shadow-lg shadow-indigo-900/25 transition hover:bg-indigo-800 active:scale-95 lg:bottom-6 lg:right-6"
      >
        <MessageSquarePlus size={21} />
      </button>

      <Modal isOpen={open} onClose={close} title="Feedback & support">
        {sent ? (
          <div className="space-y-4">
            <p className="rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
              Thank you. Your message was sent to the MustAG team.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setSent(false);
                  setForm({ category: "feedback", subject: "", message: "" });
                }}
                className="h-11 flex-1 rounded-full border border-slate-200 px-4 text-sm font-bold text-slate-700 dark:border-white/10 dark:text-slate-200"
              >
                Send another
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  setSent(false);
                  navigate("/feedback");
                }}
                className="h-11 flex-1 rounded-full bg-indigo-700 px-4 text-sm font-bold text-white"
              >
                View my messages
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <p className="text-sm leading-relaxed text-slate-500 dark:text-slate-400">
              Share a suggestion, report a problem, or raise a concern with the
              MustAG team.
            </p>
            <label className="block text-sm font-bold text-slate-800 dark:text-slate-200">
              Type
              <select
                value={form.category}
                onChange={(event) =>
                  setForm((current) => ({ ...current, category: event.target.value }))
                }
                className="ui-input ui-select mt-1.5 w-full px-4 py-3 text-sm"
              >
                {categories.map((category) => (
                  <option key={category.value} value={category.value}>
                    {category.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-bold text-slate-800 dark:text-slate-200">
              Subject
              <input
                value={form.subject}
                onChange={(event) =>
                  setForm((current) => ({ ...current, subject: event.target.value }))
                }
                maxLength={160}
                required
                data-autofocus
                placeholder="Brief summary"
                className="ui-input mt-1.5 w-full px-4 py-3 text-sm"
              />
            </label>
            <label className="block text-sm font-bold text-slate-800 dark:text-slate-200">
              Message
              <textarea
                value={form.message}
                onChange={(event) =>
                  setForm((current) => ({ ...current, message: event.target.value }))
                }
                maxLength={4000}
                required
                rows={5}
                placeholder="Tell us what happened or what you would like to see improved..."
                className="ui-input mt-1.5 w-full resize-y px-4 py-3 text-sm"
              />
            </label>
            {error && (
              <p role="alert" className="text-sm font-semibold text-rose-600 dark:text-rose-300">
                {error}
              </p>
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={close}
                disabled={saving}
                className="h-11 flex-1 rounded-full border border-slate-200 text-sm font-bold text-slate-700 disabled:opacity-50 dark:border-white/10 dark:text-slate-200"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-indigo-700 text-sm font-bold text-white disabled:opacity-50"
              >
                {saving ? "Sending..." : "Send"} <Send size={15} />
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                navigate("/feedback");
              }}
              className="w-full text-center text-xs font-bold text-indigo-700 underline-offset-2 hover:underline dark:text-indigo-300"
            >
              Open feedback center
            </button>
          </form>
        )}
      </Modal>
    </>
  );
}
