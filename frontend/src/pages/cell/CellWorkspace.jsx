import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowRight, CalendarDays, MessageCircle, Phone, Plus, Send, Users, Wallet } from "lucide-react";
import { useNavigate } from "react-router-dom";

import Header from "../../components/Header.jsx";
import Navibar from "../../components/Navibar.jsx";
import PageHeading from "../../components/PageHeading.jsx";
import SelectField from "../../components/SelectField.jsx";
import useAuth from "../../context/useAuth.js";
import {
  createCellContribution,
  createCellEvent,
  createCellPost,
  createCellPostComment,
  getCellPostComments,
  getMyCell,
} from "../../lib/authApi.js";
import { formatDepartments } from "../../lib/departments.js";

const roleBasePaths = {
  member: "/member/home",
  "cell-admin": "/cell-admin",
  "church-admin": "/church-admin",
  "department-director": "/department-director",
  superadmin: "/superadmin",
  "program-coordinator": "/program-coordinator",
  secretary: "/secretary",
  "vice-secretary": "/vice-secretary",
  treasurer: "/treasurer",
  chair: "/chair",
  "vice-chair": "/vice-chair",
  "cell-director": "/cell-director",
  "media-director": "/media-director",
  "chief-usher": "/chief-usher",
  "prayer-director": "/prayer-director",
};

const tabs = [
  { id: "feed", label: "Stories & notices", icon: MessageCircle },
  { id: "calendar", label: "Semester calendar", icon: CalendarDays },
  { id: "offerings", label: "Offerings", icon: Wallet },
  { id: "people", label: "Members", icon: Users },
];

const cellOfficeLabels = {
  chair: "Cell leader",
  secretary: "Cell secretary",
  treasurer: "Cell treasurer",
};

const cellOfficeDetails = {
  chair: {
    description: "Lead the cell community, publish announcements, and keep the semester calendar moving.",
    tab: "feed",
    action: "Open stories & notices",
  },
  secretary: {
    description: "Keep cell members informed with announcements and maintain the semester calendar.",
    tab: "calendar",
    action: "Open the calendar",
  },
  treasurer: {
    description: "Record offerings and review the cell-wide contribution ledger.",
    tab: "offerings",
    action: "Open the offering ledger",
  },
};

function formatDate(value, options = { dateStyle: "medium", timeStyle: "short" }) {
  const date = new Date(String(value).replace(" ", "T"));
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString(undefined, options);
}

function getErrorMessage(error) {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

export default function CellWorkspace() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("feed");
  const [cell, setCell] = useState(null);
  const [selectedSemester, setSelectedSemester] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cellNotAssigned, setCellNotAssigned] = useState(false);
  const [postForm, setPostForm] = useState({ type: "story", title: "", body: "" });
  const [posting, setPosting] = useState(false);
  const [eventForm, setEventForm] = useState({
    title: "",
    details: "",
    location: "",
    semester: "",
    startsAt: "",
  });
  const [savingEvent, setSavingEvent] = useState(false);
  const [contributionForm, setContributionForm] = useState({ amount: "", note: "" });
  const [savingContribution, setSavingContribution] = useState(false);
  const [openComments, setOpenComments] = useState({});
  const [comments, setComments] = useState({});
  const [commentDrafts, setCommentDrafts] = useState({});
  const [contactMemberId, setContactMemberId] = useState("");

  const loadCell = useCallback(async () => {
    try {
      const loadedCell = await getMyCell();
      setCell(loadedCell);
      if (loadedCell.position === "treasurer") setActiveTab("offerings");
    } catch (loadError) {
      const message = getErrorMessage(loadError);
      if (message === "Your account is not assigned to a cell.") {
        setCellNotAssigned(true);
      } else {
        setError(message);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCell();
  }, [loadCell]);

  const isActivityLeader = ["chair", "secretary"].includes(cell?.position);
  const contributionsTotal = useMemo(
    () => (cell?.contributions || []).reduce((total, item) => total + Number(item.amount || 0), 0),
    [cell?.contributions],
  );
  const semesters = useMemo(
    () => [...new Set((cell?.events || []).map((event) => event.semester))],
    [cell?.events],
  );
  const visibleEvents = useMemo(
    () => (cell?.events || []).filter(
      (event) => !selectedSemester || event.semester === selectedSemester,
    ),
    [cell?.events, selectedSemester],
  );
  const basePath = roleBasePaths[user?.role] || "/member";
  const officeDetails = cellOfficeDetails[cell?.position];

  const handleCreatePost = async (event) => {
    event.preventDefault();
    setError("");
    setPosting(true);
    try {
      const saved = await createCellPost(postForm);
      setCell((current) => ({
        ...current,
        posts: [saved, ...(current?.posts || [])],
      }));
      setPostForm((current) => ({ ...current, title: "", body: "" }));
    } catch (submitError) {
      setError(getErrorMessage(submitError));
    } finally {
      setPosting(false);
    }
  };

  const handleCreateEvent = async (event) => {
    event.preventDefault();
    setError("");
    setSavingEvent(true);
    try {
      const saved = await createCellEvent(eventForm);
      setCell((current) => ({
        ...current,
        events: [...(current?.events || []), saved].sort(
          (left, right) => new Date(left.startsAt) - new Date(right.startsAt),
        ),
      }));
      setEventForm({ title: "", details: "", location: "", semester: "", startsAt: "" });
    } catch (submitError) {
      setError(getErrorMessage(submitError));
    } finally {
      setSavingEvent(false);
    }
  };

  const handleContribution = async (event) => {
    event.preventDefault();
    setError("");
    setSavingContribution(true);
    try {
      const saved = await createCellContribution(contributionForm);
      setCell((current) => ({
        ...current,
        contributions: [saved, ...(current?.contributions || [])],
      }));
      setContributionForm({ amount: "", note: "" });
    } catch (submitError) {
      setError(getErrorMessage(submitError));
    } finally {
      setSavingContribution(false);
    }
  };

  const toggleComments = async (postId) => {
    const opening = !openComments[postId];
    setOpenComments((current) => ({ ...current, [postId]: opening }));
    if (!opening || comments[postId]) return;
    try {
      const loaded = await getCellPostComments(postId);
      setComments((current) => ({ ...current, [postId]: loaded }));
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    }
  };

  const submitComment = async (event, postId) => {
    event.preventDefault();
    const body = commentDrafts[postId] || "";
    if (!body.trim()) return;
    setError("");
    try {
      const saved = await createCellPostComment(postId, body);
      setComments((current) => ({
        ...current,
        [postId]: [...(current[postId] || []), saved],
      }));
      setCell((current) => ({
        ...current,
        posts: current.posts.map((post) =>
          post.id === postId
            ? { ...post, commentCount: Number(post.commentCount || 0) + 1 }
            : post,
        ),
      }));
      setCommentDrafts((current) => ({ ...current, [postId]: "" }));
    } catch (submitError) {
      setError(getErrorMessage(submitError));
    }
  };

  return (
    <div className="adaptive-page app-shell min-h-screen bg-[#f8f9fb] pb-28 lg:pb-10 text-slate-900 dark:bg-[#0c0d12] dark:text-white">
      <div className="mx-auto min-h-screen max-w-7xl">
        <Header />
        <main className="space-y-6 px-4 pb-10 pt-6 sm:px-6 lg:px-10">
          <PageHeading
            eyebrow="Your home cell"
            title={loading ? "Loading your cell..." : cell?.cell?.name || "Cell community"}
            description="Share life, stay connected, and see what your cell is planning this semester."
          >
            {cell && (
              <>
                <span className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-600 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300">
                  {cell.members.length} members
                </span>
                {cell.position && (
                  <span className="rounded-full bg-indigo-100 px-3 py-1.5 text-xs font-bold capitalize text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200">
                    {cellOfficeLabels[cell.position] || cell.position}
                  </span>
                )}
              </>
            )}
          </PageHeading>

          {cell?.position && officeDetails && (
            <section className="flex flex-wrap items-center justify-between gap-4 rounded-[24px] border border-indigo-400/15 bg-indigo-500/[0.07] p-5">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-indigo-300">
                  {cellOfficeLabels[cell.position]} workspace
                </p>
                <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-300">
                  {officeDetails.description}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab(officeDetails.tab)}
                className="shrink-0 rounded-full border border-indigo-300/20 bg-indigo-500/15 px-4 py-2.5 text-sm font-bold text-indigo-100 transition hover:bg-indigo-500/25"
              >
                {officeDetails.action}
              </button>
            </section>
          )}

          {cell?.broadcasts?.length > 0 && (
            <section aria-label="Cell administrator notifications" className="space-y-3">
              {cell.broadcasts.map((broadcast) => (
                <article key={broadcast.id} className="rounded-2xl border border-indigo-400/20 bg-indigo-500/10 p-4">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-indigo-200">
                    Cell administrator update · {formatDate(broadcast.createdAt)}
                  </p>
                  <h2 className="mt-1 font-extrabold text-white">{broadcast.title}</h2>
                  <p className="mt-1 text-sm leading-relaxed text-slate-200">{broadcast.body}</p>
                </article>
              ))}
            </section>
          )}

          {error && (
            <p role="alert" className="rounded-2xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
              {error}
            </p>
          )}

          {!loading && !cell && (cellNotAssigned || !error) && (
            <section className="rounded-[24px] border border-white/10 bg-[#14161f] p-5 sm:p-6">
              <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-indigo-300">
                Community onboarding
              </p>
              <h2 className="mt-2 text-xl font-extrabold text-white">
                Connect with your cell
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300">
                If you belong to a cell, add or update your cell information to see its stories, announcements, and calendar. If you are not in a cell, you can come back to this later.
              </p>
              <button
                type="button"
                onClick={() => navigate(`${basePath}/settings?step=cellGroup`)}
                className="mt-4 inline-flex h-10 items-center gap-2 rounded-full bg-indigo-600 px-4 text-sm font-bold text-white transition hover:bg-indigo-500"
              >
                Update cell information
                <ArrowRight size={16} />
              </button>
            </section>
          )}

          {cell && (
            <>
              <nav aria-label="Cell sections" className="flex gap-2 overflow-x-auto pb-1">
                {tabs.map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setActiveTab(id)}
                    className={`inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold transition ${
                      activeTab === id
                        ? "bg-indigo-600 text-white"
                        : "border border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10"
                    }`}
                  >
                    <Icon size={16} />
                    {label}
                  </button>
                ))}
              </nav>

              {activeTab === "feed" && (
                <section className="space-y-4">
                  <form onSubmit={handleCreatePost} className="rounded-[24px] border border-white/10 bg-[#14161f] p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h2 className="text-lg font-extrabold">Share with your cell</h2>
                      {isActivityLeader && (
                        <SelectField
                          id="cell-post-type"
                          size="compact"
                          fullWidth={false}
                          value={postForm.type}
                          onChange={(event) => setPostForm((current) => ({ ...current, type: event.target.value }))}
                          aria-label="Post type"
                          options={[
                            { value: "story", label: "Story" },
                            { value: "announcement", label: "Announcement" },
                          ]}
                        />
                      )}
                    </div>
                    <input
                      value={postForm.title}
                      onChange={(event) => setPostForm((current) => ({ ...current, title: event.target.value }))}
                      maxLength={150}
                      placeholder={postForm.type === "story" ? "Give your story a title" : "Announcement title"}
                      required
                      className="ui-input mt-4 w-full px-4 py-3 text-sm"
                    />
                    <textarea
                      value={postForm.body}
                      onChange={(event) => setPostForm((current) => ({ ...current, body: event.target.value }))}
                      maxLength={5000}
                      placeholder="What would you like to share?"
                      required
                      rows={3}
                      className="ui-input mt-3 w-full px-4 py-3 text-sm"
                    />
                    <button disabled={posting} className="mt-3 inline-flex items-center gap-2 rounded-full bg-indigo-600 px-5 py-2.5 text-sm font-extrabold text-white disabled:opacity-60">
                      <Send size={16} />
                      {posting ? "Sharing..." : "Share"}
                    </button>
                  </form>

                  {cell.posts.map((post) => (
                    <article key={post.id} className="rounded-[24px] border border-white/10 bg-[#14161f] p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className={`rounded-full px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider ${
                          post.type === "announcement" ? "bg-indigo-500/15 text-indigo-200" : "bg-white/[0.07] text-slate-300"
                        }`}>
                          {post.type}
                        </span>
                        <time className="text-xs text-slate-500">{formatDate(post.createdAt)}</time>
                      </div>
                      <h3 className="mt-3 text-lg font-extrabold text-white">{post.title}</h3>
                      <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-300">{post.body}</p>
                      <p className="mt-3 text-xs font-semibold text-slate-500">Shared by {post.authorName}</p>
                      <button type="button" onClick={() => void toggleComments(post.id)} className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-indigo-300 hover:text-indigo-200">
                        <MessageCircle size={16} />
                        {post.commentCount} comments
                      </button>
                      {openComments[post.id] && (
                        <div className="mt-3 border-t border-white/10 pt-3">
                          <div className="space-y-3">
                            {(comments[post.id] || []).map((comment) => (
                              <p key={comment.id} className="text-sm text-slate-300">
                                <span className="font-bold text-white">{comment.authorName}: </span>
                                {comment.body}
                              </p>
                            ))}
                          </div>
                          <form onSubmit={(event) => void submitComment(event, post.id)} className="mt-3 flex gap-2">
                            <input
                              value={commentDrafts[post.id] || ""}
                              onChange={(event) => setCommentDrafts((current) => ({ ...current, [post.id]: event.target.value }))}
                              maxLength={1000}
                              placeholder="Add a comment"
                              className="ui-input min-w-0 flex-1 px-3 py-2.5 text-sm"
                            />
                            <button aria-label="Send comment" className="rounded-xl bg-indigo-600 px-3 text-white"><Send size={16} /></button>
                          </form>
                        </div>
                      )}
                    </article>
                  ))}
                  {cell.posts.length === 0 && (
                    <p className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 text-sm text-slate-400">
                      No cell stories or announcements yet. Start the conversation.
                    </p>
                  )}
                </section>
              )}

              {activeTab === "calendar" && (
                <section className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-lg font-extrabold">Semester calendar</h2>
                    <SelectField
                      id="cell-semester-filter"
                      size="compact"
                      fullWidth={false}
                      value={selectedSemester}
                      onChange={(event) => setSelectedSemester(event.target.value)}
                      aria-label="Filter calendar by semester"
                      placeholder="All semesters"
                      options={semesters.map((semester) => ({
                        value: semester,
                        label: semester,
                      }))}
                    />
                  </div>
                  {isActivityLeader && (
                    <form onSubmit={handleCreateEvent} className="rounded-[24px] border border-white/10 bg-[#14161f] p-5">
                      <h2 className="text-lg font-extrabold">Schedule a cell gathering</h2>
                      <div className="mt-4 grid gap-3 sm:grid-cols-2">
                        <input value={eventForm.title} onChange={(event) => setEventForm((current) => ({ ...current, title: event.target.value }))} maxLength={150} placeholder="Event title" required className="ui-input px-4 py-3 text-sm" />
                        <input value={eventForm.semester} onChange={(event) => setEventForm((current) => ({ ...current, semester: event.target.value }))} maxLength={80} placeholder="Semester, e.g. Semester 1 2026" required className="ui-input px-4 py-3 text-sm" />
                        <input type="datetime-local" value={eventForm.startsAt} onChange={(event) => setEventForm((current) => ({ ...current, startsAt: event.target.value }))} required className="ui-input px-4 py-3 text-sm" />
                        <input value={eventForm.location} onChange={(event) => setEventForm((current) => ({ ...current, location: event.target.value }))} maxLength={200} placeholder="Location" className="ui-input px-4 py-3 text-sm" />
                      </div>
                      <textarea value={eventForm.details} onChange={(event) => setEventForm((current) => ({ ...current, details: event.target.value }))} maxLength={2000} rows={2} placeholder="Details (optional)" className="mt-3 w-full ui-input px-4 py-3 text-sm" />
                      <button disabled={savingEvent} className="mt-3 inline-flex items-center gap-2 rounded-full bg-indigo-600 px-5 py-2.5 text-sm font-extrabold text-white disabled:opacity-60">
                        <Plus size={16} />
                        {savingEvent ? "Saving..." : "Add to calendar"}
                      </button>
                    </form>
                  )}
                  {visibleEvents.map((event) => (
                    <article key={event.id} className="flex gap-4 rounded-[24px] border border-white/10 bg-[#14161f] p-5">
                      <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-200">
                        <CalendarDays size={20} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold uppercase tracking-wider text-indigo-300">{event.semester}</p>
                        <h3 className="mt-1 font-extrabold text-white">{event.title}</h3>
                        <p className="mt-1 text-sm text-slate-300">{formatDate(event.startsAt)}{event.location ? ` · ${event.location}` : ""}</p>
                        {event.details && <p className="mt-2 text-sm leading-relaxed text-slate-400">{event.details}</p>}
                      </div>
                    </article>
                  ))}
                  {visibleEvents.length === 0 && <p className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 text-sm text-slate-400">No events have been added to this semester calendar yet.</p>}
                </section>
              )}

              {activeTab === "offerings" && (
                <section className="space-y-4">
                  <form onSubmit={handleContribution} className="rounded-[24px] border border-white/10 bg-[#14161f] p-5">
                    <h2 className="text-lg font-extrabold">Record a cell offering</h2>
                    <p className="mt-1 text-sm text-slate-400">This records your contribution for the cell treasurer. It does not process a payment.</p>
                    <div className="mt-4 grid gap-3 sm:grid-cols-[180px_1fr]">
                      <input type="number" min="0.01" step="0.01" value={contributionForm.amount} onChange={(event) => setContributionForm((current) => ({ ...current, amount: event.target.value }))} placeholder="Amount" required className="ui-input px-4 py-3 text-sm" />
                      <input value={contributionForm.note} onChange={(event) => setContributionForm((current) => ({ ...current, note: event.target.value }))} maxLength={300} placeholder="Optional note" className="ui-input px-4 py-3 text-sm" />
                    </div>
                    <button disabled={savingContribution} className="mt-3 inline-flex items-center gap-2 rounded-full bg-indigo-600 px-5 py-2.5 text-sm font-extrabold text-white disabled:opacity-60">
                      <Wallet size={16} />
                      {savingContribution ? "Recording..." : "Record contribution"}
                    </button>
                  </form>
                  <section className="rounded-[24px] border border-white/10 bg-[#14161f] p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-lg font-extrabold">{cell.contributionView === "cell" ? "Cell contribution ledger" : "Your recorded contributions"}</h2>
                      {cell.contributionView === "cell" && <span className="text-sm font-bold text-indigo-200">Total: {contributionsTotal.toLocaleString()}</span>}
                    </div>
                    <div className="mt-4 divide-y divide-white/10">
                      {cell.contributions.map((contribution) => (
                        <div key={contribution.id} className="flex items-center justify-between gap-3 py-3 first:pt-0">
                          <div>
                            <p className="text-sm font-bold text-white">{cell.contributionView === "cell" ? contribution.memberName : `Contribution · ${Number(contribution.amount).toLocaleString()}`}</p>
                            {contribution.note && <p className="mt-0.5 text-xs text-slate-400">{contribution.note}</p>}
                            <p className="mt-0.5 text-xs text-slate-500">{formatDate(contribution.createdAt)}</p>
                          </div>
                          {cell.contributionView === "cell" && <span className="text-sm font-extrabold text-slate-200">{Number(contribution.amount).toLocaleString()}</span>}
                        </div>
                      ))}
                      {cell.contributions.length === 0 && <p className="py-2 text-sm text-slate-400">No contributions have been recorded.</p>}
                    </div>
                  </section>
                </section>
              )}

              {activeTab === "people" && (
                <section className="rounded-[24px] border border-white/10 bg-[#14161f] p-5">
                  <h2 className="text-lg font-extrabold">Your cell</h2>
                  <p className="mt-1 text-sm text-slate-400">Meet the people in your cell and its leadership team.</p>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {cell.members.map((member) => {
                      const cleanPhone = String(member.phone || "").replace(/[^\d+]/g, "");
                      const whatsappPhone = cleanPhone.replace(/^\+/, "");
                      const contactOpen = contactMemberId === member.id;
                      return (
                        <article key={member.id} className="rounded-2xl border border-white/[0.07] bg-white/[0.03] p-4">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="truncate font-bold text-white">{member.fullName}</p>
                              {formatDepartments(member) && <p className="mt-0.5 truncate text-xs text-slate-400">{formatDepartments(member)}</p>}
                              {member.phone && (
                                <button
                                  type="button"
                                  onClick={() => setContactMemberId(contactOpen ? "" : member.id)}
                                  aria-expanded={contactOpen}
                                  className="mt-3 inline-flex items-center gap-2 rounded-full border border-indigo-300/20 bg-indigo-500/10 px-3 py-1.5 text-xs font-bold text-indigo-100 transition hover:bg-indigo-500/20"
                                >
                                  <Phone size={14} />
                                  {member.phone}
                                </button>
                              )}
                            </div>
                            {member.position && <span className="shrink-0 rounded-full bg-indigo-500/15 px-3 py-1 text-xs font-bold text-indigo-200">{cellOfficeLabels[member.position] || member.position}</span>}
                          </div>
                          {contactOpen && cleanPhone && (
                            <div className="mt-3 flex flex-wrap gap-2 border-t border-white/10 pt-3">
                              <a
                                href={`tel:${cleanPhone}`}
                                className="inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-3 py-2 text-xs font-bold text-white hover:bg-indigo-500"
                              >
                                <Phone size={14} /> Call
                              </a>
                              <a
                                href={`sms:${cleanPhone}`}
                                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-2 text-xs font-bold text-slate-200 hover:bg-white/10"
                              >
                                <MessageCircle size={14} /> SMS
                              </a>
                              <a
                                href={`https://wa.me/${whatsappPhone}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3 py-2 text-xs font-bold text-emerald-200 hover:bg-emerald-500/20"
                              >
                                <MessageCircle size={14} /> WhatsApp
                              </a>
                            </div>
                          )}
                        </article>
                      );
                    })}
                  </div>
                </section>
              )}
            </>
          )}
        </main>
      </div>
      <Navibar />
    </div>
  );
}
