import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  BookMarked,
  BookOpen,
  Building2,
  CircleDollarSign,
  CircleHelp,
  CalendarDays,
  Download,
  FileSpreadsheet,
  ExternalLink,
  Mail,
  Megaphone,
  MessageCircle,
  MessageSquarePlus,
  NotebookPen,
  Phone,
  Send,
  Share2,
  ShieldCheck,
  Smartphone,
  Users,
  UsersRound,
  Radio,
} from "lucide-react";
import Header from "../components/Header.jsx";
import Modal from "../components/Modal.jsx";
import Navibar from "../components/Navibar.jsx";
import NotesApp from "../components/NotesApp.jsx";
import PageHeading from "../components/PageHeading.jsx";
import SectionHeading from "../components/SectionHeading.jsx";
import useAuth from "../context/useAuth.js";
import {
  createAcademicSemester,
  deleteCommunityChatMessage,
  getAcademicSemesters,
  getCommunityChatGroups,
  getCommunityChatMessages,
  getCommunityChatReports,
  markCommunityChatRead,
  reportCommunityChatMessage,
  resolveCommunityChatReport,
  sendCommunityChatMessage,
} from "../lib/authApi.js";
import { getRolePaths } from "../lib/rolePaths.js";
import { getDepartments } from "../lib/departments.js";
import { mustagEmail, mustagPhone, mustagWhatsApp } from "../lib/mustagLinks.js";

const cardClass = "ui-card rounded-[26px] border p-5 sm:p-6";
const buttonClass =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-indigo-700 px-4 text-sm font-bold text-white transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-50";
function GroupChat() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const requestedGroup = searchParams.get("group") || "";
  const [groups, setGroups] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [loadingGroups, setLoadingGroups] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [reports, setReports] = useState([]);
  const cursorRef = useRef("0");
  const lastReadRef = useRef("");
  const listRef = useRef(null);
  const selectedGroup = groups.find((group) => group.id === selectedId);
  const canModerate = ["secretary", "church-admin", "superadmin", "cell-admin"].includes(
    user?.role,
  );

  const loadReports = () => {
    if (!canModerate) return;
    getCommunityChatReports()
      .then((items) => setReports(Array.isArray(items) ? items : []))
      .catch(() => {});
  };

  useEffect(() => {
    loadReports();
  }, [canModerate]);

  useEffect(() => {
    let active = true;
    getCommunityChatGroups()
      .then((items) => {
        if (!active) return;
        const groupList = Array.isArray(items) ? items : [];
        setGroups(groupList);
        setSelectedId(
          groupList.some((group) => group.id === requestedGroup)
            ? requestedGroup
            : groupList[0]?.id || "",
        );
      })
      .catch((loadError) => {
        if (active) setError(loadError.message || "Chat groups could not be loaded.");
      })
      .finally(() => {
        if (active) setLoadingGroups(false);
      });
    return () => {
      active = false;
    };
  }, [requestedGroup]);

  useEffect(() => {
    const group = selectedGroup;
    if (!selectedId || !group) {
      setMessages([]);
      return undefined;
    }

    let active = true;
    let inFlight = false;
    cursorRef.current = "0";
    lastReadRef.current = "";
    setMessages([]);
    setError("");
    setLoadingMessages(true);

    const loadMessages = async (initial = false) => {
      if (inFlight) return;
      inFlight = true;
      try {
        const response = await getCommunityChatMessages(
          group,
          initial ? "0" : cursorRef.current,
        );
        const incoming = Array.isArray(response) ? response : [];
        if (!active) return;
        if (initial) {
          setMessages(incoming);
        } else if (incoming.length) {
          setMessages((current) => {
            const knownIds = new Set(current.map((message) => message.id));
            return [...current, ...incoming.filter((message) => !knownIds.has(message.id))];
          });
        }
        if (incoming.length) cursorRef.current = incoming[incoming.length - 1].id;
      } catch (loadError) {
        if (active) setError(loadError.message || "Messages could not be loaded.");
      } finally {
        inFlight = false;
        if (active) setLoadingMessages(false);
      }
    };

    void loadMessages(true);
    const timer = window.setInterval(() => void loadMessages(), 5000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [selectedId]);

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages]);

  useEffect(() => {
    if (!selectedGroup || messages.length === 0) return;
    const lastId = messages[messages.length - 1].id;
    if (lastReadRef.current === lastId) return;
    lastReadRef.current = lastId;
    markCommunityChatRead(selectedGroup, lastId)
      .then(() => {
        setGroups((current) =>
          current.map((group) =>
            group.id === selectedGroup.id && group.unreadCount !== 0
              ? { ...group, unreadCount: 0 }
              : group,
          ),
        );
      })
      .catch(() => {});
  }, [messages, selectedId]);

  const handleDeleteMessage = async (message) => {
    if (!selectedGroup) return;
    setError("");
    try {
      await deleteCommunityChatMessage(selectedGroup, message.id);
      setMessages((current) => current.filter((item) => item.id !== message.id));
    } catch (deleteError) {
      setError(deleteError.message || "Message could not be deleted.");
    }
  };

  const handleReportMessage = async (message) => {
    const reason = window.prompt(
      `Describe the problem with this message from ${message.authorName}:`,
      "",
    );
    if (reason === null) return;
    setError("");
    try {
      await reportCommunityChatMessage(
        message.id,
        reason.trim() || "Reported from group chat",
      );
      loadReports();
    } catch (reportError) {
      setError(reportError.message || "Message could not be reported.");
    }
  };

  const handleResolveReport = async (reportId) => {
    setError("");
    try {
      await resolveCommunityChatReport(reportId);
      loadReports();
    } catch (resolveError) {
      setError(resolveError.message || "Report could not be resolved.");
    }
  };

  const submitMessage = async (event) => {
    event.preventDefault();
    const body = draft.trim();
    if (!selectedGroup || !body || sending) return;
    setSending(true);
    setError("");
    try {
      const message = await sendCommunityChatMessage(selectedGroup, body);
      setMessages((current) => [...current, message]);
      cursorRef.current = message.id;
      setDraft("");
    } catch (sendError) {
      setError(sendError.message || "Message could not be sent.");
    } finally {
      setSending(false);
    }
  };

  return (
    <section id="groups" className={cardClass}>
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
          <MessageCircle size={19} />
        </span>
        <div>
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
            Group chats
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Chat with the MustAG fellowship, your cell, or your departments.
          </p>
        </div>
      </div>
      {error && (
        <p role="alert" className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-700 dark:bg-rose-950/40 dark:text-rose-200">
          {error}
        </p>
      )}
      {loadingGroups ? (
        <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">Loading chat groups…</p>
      ) : groups.length === 0 ? (
        <p className="mt-4 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600 dark:bg-white/[0.04] dark:text-slate-300">
          No chat groups are available for this account yet.
        </p>
      ) : (
        <>
          <label className="mt-4 block text-sm font-bold text-slate-700 dark:text-slate-200">
            Choose a group
            <select
              value={selectedId}
              onChange={(event) => setSelectedId(event.target.value)}
              className="ui-input ui-select mt-1.5 min-h-11 w-full px-3 text-sm"
            >
              {groups.map((group) => (
                <option key={group.id} value={group.id}>
                  {group.name}
                  {group.unreadCount > 0 ? ` (${group.unreadCount} unread)` : ""}
                </option>
              ))}
            </select>
          </label>
          <div
            ref={listRef}
            aria-live="polite"
            className="mt-4 flex h-72 flex-col gap-3 overflow-y-auto rounded-2xl bg-slate-50 p-3 dark:bg-white/[0.04]"
          >
            {loadingMessages && messages.length === 0 && (
              <p className="m-auto text-sm text-slate-500 dark:text-slate-400">Loading messages…</p>
            )}
            {!loadingMessages && messages.length === 0 && (
              <p className="m-auto text-center text-sm text-slate-500 dark:text-slate-400">
                No messages yet. Start the conversation.
              </p>
            )}
            {messages.map((message) => {
              const mine = message.authorId === String(user?.id);
              return (
                <article
                  key={message.id}
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 ${
                    mine
                      ? "ml-auto bg-indigo-700 text-white"
                      : "mr-auto bg-white text-slate-800 dark:bg-[#202331] dark:text-slate-100"
                  }`}
                >
                  {!mine && <p className="mb-1 text-[11px] font-bold text-indigo-700 dark:text-indigo-300">{message.authorName}</p>}
                  <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{message.body}</p>
                  <div className="mt-1 flex items-center justify-end gap-2">
                    <time className={`text-[10px] ${mine ? "text-indigo-100/80" : "text-slate-400"}`}>
                      {new Date(message.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </time>
                    {(mine || canModerate) && (
                      <button
                        type="button"
                        onClick={() => void handleDeleteMessage(message)}
                        className={`text-[10px] font-bold underline ${mine ? "text-indigo-100" : "text-rose-500"}`}
                      >
                        Delete
                      </button>
                    )}
                    {!mine && (
                      <button
                        type="button"
                        onClick={() => void handleReportMessage(message)}
                        className={`text-[10px] font-bold underline ${mine ? "text-indigo-100" : "text-slate-400"}`}
                      >
                        Report
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
          <form onSubmit={submitMessage} className="mt-3 flex flex-col gap-2 sm:flex-row">
            <input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              maxLength={2000}
              placeholder="Write a message…"
              className="ui-input min-h-11 flex-1 px-4 text-sm"
            />
            <button type="submit" disabled={!draft.trim() || sending} className={buttonClass}>
              <Send size={15} /> {sending ? "Sending…" : "Send"}
            </button>
          </form>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            Messages refresh automatically. Keep conversations respectful and avoid sharing sensitive information.
          </p>
          {canModerate && reports.length > 0 && (
            <div className="mt-5 border-t border-slate-100 pt-4 dark:border-white/[0.07]">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Reported messages
              </h3>
              <div className="mt-3 space-y-2">
                {reports.map((report) => (
                  <div
                    key={report.id}
                    className="rounded-2xl border border-slate-200 p-3 text-sm dark:border-white/10"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-bold text-slate-900 dark:text-white">
                        {report.authorName} · {report.scopeValue}
                      </p>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                          report.status === "open"
                            ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-200"
                            : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200"
                        }`}
                      >
                        {report.status}
                      </span>
                    </div>
                    <p className="mt-1 text-slate-600 dark:text-slate-300">
                      {report.messageDeleted ? "Message deleted" : report.messageBody}
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      Reported by {report.reporterName}: {report.reason}
                    </p>
                    {report.status === "open" && (
                      <button
                        type="button"
                        onClick={() => void handleResolveReport(report.id)}
                        className="mt-2 rounded-full border border-indigo-200 px-3 py-1.5 text-xs font-bold text-indigo-700 dark:border-indigo-500/30 dark:text-indigo-300"
                      >
                        Mark resolved
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}

function MoreRow({ label, description, icon: Icon, to, href, onClick, external = false, download = "" }) {
  const className =
    "group flex w-full items-center gap-4 rounded-2xl px-3 py-3.5 text-left transition hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-500 dark:hover:bg-white/[0.05]";
  const content = (
    <>
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-200">
        <Icon size={20} aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-bold text-slate-900 dark:text-white">{label}</span>
        <span className="mt-0.5 block text-sm leading-snug text-slate-500 dark:text-slate-400">
          {description}
        </span>
      </span>
      {external ? (
        <ExternalLink className="shrink-0 text-slate-400" size={17} aria-hidden="true" />
      ) : (
        <ArrowRight className="shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-indigo-600 dark:group-hover:text-indigo-300" size={17} aria-hidden="true" />
      )}
    </>
  );

  if (href) {
    return (
      <a
        className={className}
        href={href}
        target={external ? "_blank" : undefined}
        rel={external ? "noreferrer" : undefined}
        download={download || undefined}
      >
        {content}
      </a>
    );
  }
  if (onClick) {
    return (
      <button type="button" className={className} onClick={onClick}>
        {content}
      </button>
    );
  }
  return (
    <Link className={className} to={to}>
      {content}
    </Link>
  );
}

function MoreSection({ id, title, children }) {
  return (
    <section id={id} className="scroll-mt-28">
      <h2 className="mb-3 px-1 text-xs font-extrabold uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">
        {title}
      </h2>
      <div className={`${cardClass} divide-y divide-slate-100 p-2 dark:divide-white/[0.07] sm:p-2`}>
        {children}
      </div>
    </section>
  );
}

export function NotebookPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  return (
    <NotesApp
      storageKey={`mustag:notebook:${user?.id || "guest"}`}
      syncKind="notebook"
      onExit={() => navigate("/more")}
    />
  );
}

export function GroupChatsPage() {
  return (
    <div className="app-shell min-h-screen bg-[#f8f9fb] pb-28 lg:pb-10 text-slate-900 dark:bg-[#0c0d12] dark:text-white">
      <div className="mx-auto min-h-screen max-w-5xl">
        <Header title="Group chats" backPath="/more" />
        <main className="px-4 pb-10 pt-6 sm:px-6 lg:px-10">
          <GroupChat />
        </main>
      </div>
      <Navibar />
    </div>
  );
}

export default function MoreHub() {
  const { user } = useAuth();
  const location = useLocation();
  const paths = getRolePaths(user?.role);
  const departments = getDepartments(user);
  const cellGroup = user?.cellGroup?.trim() || "";
  const canManageCommunity = [
    "secretary",
    "church-admin",
    "cell-admin",
    "superadmin",
    "program-coordinator",
    "department-director",
  ].includes(user?.role);
  const canManageSemesters = [
    "secretary",
    "cell-admin",
    "church-admin",
    "department-director",
    "superadmin",
    "program-coordinator",
  ].includes(user?.role);
  const [academicSemesters, setAcademicSemesters] = useState([]);
  const [semesterForm, setSemesterForm] = useState({
    name: "",
    startsAt: "",
    endsAt: "",
    academicYear: "",
  });
  const [semesterSaving, setSemesterSaving] = useState(false);
  const [semesterFeedback, setSemesterFeedback] = useState(null);
  const [semesterLoadError, setSemesterLoadError] = useState("");
  const [semesterModalOpen, setSemesterModalOpen] = useState(false);
  const [shareFeedback, setShareFeedback] = useState("");
  const workspaceTools = [
    ...(["secretary", "vice-secretary"].includes(user?.role)
      ? [
          ["Manage announcements", "/secretary/notices?type=announcements", Megaphone],
          ["Manage services & notices", "/secretary/notices?type=services", BookMarked],
          ["Secretary minutes", "/secretary/minutes", NotebookPen],
          ["Department", "/secretary/department", Building2],
          ["Records", "/secretary/records", BookOpen],
        ]
      : []),
    ...(["superadmin"].includes(user?.role)
      ? [
          ["Users & roles", "/superadmin/users", Users],
          ["Leadership", "/superadmin/leadership", ShieldCheck],
        ]
      : []),
    ...(["church-admin"].includes(user?.role)
      ? [["Leadership", "/church-admin/leadership", Users]]
      : []),
    ...(["cell-admin", "cell-director"].includes(user?.role)
      ? [["Cell oversight", "/cell-admin/cells", UsersRound]]
      : []),
    ...(["department-director", "chair", "vice-chair", "treasurer", "media-director", "prayer-director"].includes(user?.role)
      ? [["Department workspace", "/departments", Building2]]
      : []),
    ...(["church-admin", "superadmin", "secretary"].includes(user?.role)
      ? [["Feedback inbox", "/feedback", MessageSquarePlus]]
      : []),
  ];

  const shareAppLink = async () => {
    const shareUrl = window.location.origin;
    const shareData = {
      title: "MustAG",
      text: "Join us on the MustAG community portal.",
      url: shareUrl,
    };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
        setShareFeedback("App link shared.");
        return;
      }
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const input = document.createElement("textarea");
        input.value = shareUrl;
        input.setAttribute("readonly", "");
        input.style.position = "fixed";
        input.style.opacity = "0";
        document.body.appendChild(input);
        input.select();
        document.execCommand("copy");
        input.remove();
      }
      setShareFeedback("App link copied to clipboard.");
    } catch (error) {
      if (error?.name !== "AbortError") {
        setShareFeedback(error.message || "The app link could not be shared.");
      }
    }
  };

  useEffect(() => {
    if (!location.hash) return;
    const target = document.getElementById(location.hash.slice(1));
    target?.scrollIntoView({ behavior: "auto", block: "start" });
  }, [location.hash]);

  useEffect(() => {
    let active = true;
    getAcademicSemesters()
      .then((items) => {
        if (active) setAcademicSemesters(Array.isArray(items) ? items : []);
      })
      .catch((error) => {
        if (active) setSemesterLoadError(error.message);
      });
    return () => {
      active = false;
    };
  }, []);

  const saveSemester = async (event) => {
    event.preventDefault();
    if (semesterSaving) return;
    setSemesterFeedback(null);
    if (
      !semesterForm.name.trim() ||
      !semesterForm.startsAt ||
      !semesterForm.endsAt ||
      !semesterForm.academicYear.trim()
    ) {
      setSemesterFeedback({
        type: "error",
        message: "Complete the semester name, academic year, start date, and end date.",
      });
      return;
    }
    if (semesterForm.endsAt < semesterForm.startsAt) {
      setSemesterFeedback({
        type: "error",
        message: "The end date must be on or after the start date.",
      });
      return;
    }
    setSemesterSaving(true);
    try {
      const saved = await createAcademicSemester({
        name: semesterForm.name.trim(),
        startsAt: semesterForm.startsAt,
        endsAt: semesterForm.endsAt,
        academicYear: semesterForm.academicYear.trim(),
      });
      setAcademicSemesters([saved]);
      setSemesterForm({
        name: "",
        startsAt: "",
        endsAt: "",
        academicYear: "",
      });
      setSemesterFeedback({
        type: "success",
        message: "Active semester saved.",
      });
    } catch (error) {
      setSemesterFeedback({
        type: "error",
        message: error.message,
      });
    } finally {
      setSemesterSaving(false);
    }
  };

  return (
    <div className="app-shell min-h-screen bg-[#f8f9fb] pb-28 lg:pb-10 text-slate-900 dark:bg-[#0c0d12] dark:text-white">
      <div className="mx-auto min-h-screen max-w-5xl">
        <Header />
        <main className="space-y-8 px-4 pb-10 pt-6 sm:px-6 lg:px-10">
          <PageHeading
            eyebrow="More"
            title="Tools, community & support"
            description="Helpful resources, your communities, and support in one place."
          />

          <MoreSection id="tools" title="Tools">
            <MoreRow
              label="Live services"
              description="Join live worship, see shared material, comment, and raise hands."
              icon={Radio}
              to="/live-services"
            />
            <MoreRow
              label="Hymnbook"
              description="Browse hymns and worship resources."
              icon={BookOpen}
              to="/tools/hymnbook"
            />
            <MoreRow
              label="Notebook"
              description="Keep your study notes and ideas together."
              icon={NotebookPen}
              to="/notebook"
            />
            <MoreRow
              label="Bible"
              description="Read and search Scripture."
              icon={BookMarked}
              to="/tools/bible"
            />
          </MoreSection>

          {canManageSemesters && (
            <Modal
              isOpen={semesterModalOpen}
              onClose={() => setSemesterModalOpen(false)}
              title="Manage active semester"
            >
              {semesterLoadError && (
                <p role="alert" className="mb-4 text-sm font-semibold text-rose-600 dark:text-rose-300">
                  {semesterLoadError}
                </p>
              )}
              {academicSemesters.find((semester) => semester.isActive) && (
                <div className="mb-5 rounded-2xl border border-indigo-200 bg-indigo-50 p-4 dark:border-indigo-800/60 dark:bg-indigo-950/40">
                  <p className="text-xs font-black uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                    Current active semester
                  </p>
                  {(() => {
                    const active = academicSemesters.find((semester) => semester.isActive);
                    return (
                      <p className="mt-1 font-extrabold text-slate-900 dark:text-white">
                        {active.name} · {active.academicYear}
                      </p>
                    );
                  })()}
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Saving a new semester replaces this one.
                  </p>
                </div>
              )}
              <form onSubmit={saveSemester} className="grid gap-4 sm:grid-cols-2">
                <label className="text-sm font-bold sm:col-span-2">
                  Semester name
                  <input
                    required
                    maxLength={80}
                    value={semesterForm.name}
                    onChange={(event) =>
                      setSemesterForm((current) => ({ ...current, name: event.target.value }))
                    }
                    placeholder="e.g. Semester 1"
                    className="ui-input mt-1.5 w-full px-4 py-3 text-sm"
                  />
                </label>
                <label className="text-sm font-bold sm:col-span-2">
                  Academic year
                  <input
                    required
                    maxLength={20}
                    value={semesterForm.academicYear}
                    onChange={(event) =>
                      setSemesterForm((current) => ({
                        ...current,
                        academicYear: event.target.value,
                      }))
                    }
                    placeholder="e.g. 2026/2027"
                    className="ui-input mt-1.5 w-full px-4 py-3 text-sm"
                  />
                </label>
                <label className="text-sm font-bold">
                  Starts at
                  <input
                    type="date"
                    required
                    value={semesterForm.startsAt}
                    onChange={(event) =>
                      setSemesterForm((current) => ({
                        ...current,
                        startsAt: event.target.value,
                      }))
                    }
                    className="ui-input mt-1.5 w-full px-3 py-3 text-sm"
                  />
                </label>
                <label className="text-sm font-bold">
                  Ends at
                  <input
                    type="date"
                    required
                    value={semesterForm.endsAt}
                    onChange={(event) =>
                      setSemesterForm((current) => ({
                        ...current,
                        endsAt: event.target.value,
                      }))
                    }
                    className="ui-input mt-1.5 w-full px-3 py-3 text-sm"
                  />
                </label>
                {semesterFeedback && (
                  <p
                    role="status"
                    className={`sm:col-span-2 text-sm font-semibold ${
                      semesterFeedback.type === "error"
                        ? "text-rose-600 dark:text-rose-300"
                        : "text-emerald-700 dark:text-emerald-300"
                    }`}
                  >
                    {semesterFeedback.message}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={semesterSaving}
                  className="h-11 rounded-full bg-indigo-700 px-5 text-sm font-bold text-white disabled:opacity-50 sm:col-span-2"
                >
                  {semesterSaving ? "Replacing..." : "Replace current semester"}
                </button>
              </form>
            </Modal>
          )}

          <MoreSection id="community" title="Community">
            {departments.length > 0 ? (
              departments.map((department) => (
                <MoreRow
                  key={`department-${department}`}
                  label={`${department} department`}
                  description="Open the department chat for your community."
                  icon={Building2}
                  to={`/group-chats?group=${encodeURIComponent(`department:${department}`)}`}
                />
              ))
            ) : (
              <MoreRow
                label="Departments not set"
                description="Add departments in Profile settings to see their community links."
                icon={Building2}
                to={`${paths.settings}?step=departments`}
              />
            )}
            {cellGroup ? (
              <MoreRow
                label={`${cellGroup} cell`}
                description="Open your cell community."
                icon={UsersRound}
                to={paths.cell}
              />
            ) : (
              <MoreRow
                label="Cell not set"
                description="Add your cell in Profile settings to see its community link."
                icon={UsersRound}
                to={`${paths.settings}?step=cellGroup`}
              />
            )}
            <MoreRow
              label="Department directory"
              description="See department membership, leaders, and announcements."
              icon={Building2}
              to="/departments"
            />
            <MoreRow
              label="Group chats"
              description="Chat with the fellowship and communities you belong to."
              icon={MessageCircle}
              to="/group-chats"
            />
            <MoreRow
              label="Reports & exports"
              description="Download available reports or your personal account data."
              icon={FileSpreadsheet}
              to="/reports"
            />
            {canManageCommunity && workspaceTools.map(([label, href, Icon]) => (
              <MoreRow key={label} label={label} description="Open your role workspace." icon={Icon} to={href} />
            ))}
            {canManageSemesters && (
              <MoreRow
                label="Manage calendars"
                description="Set the active semester and academic year for portal services."
                icon={CalendarDays}
                onClick={() => setSemesterModalOpen(true)}
              />
            )}
          </MoreSection>

          <MoreSection id="support" title="Support">
            <MoreRow
              label="Replay quick start"
              description="See the guided tips for profile, settings, devotions, and More again."
              icon={CircleHelp}
              onClick={() => {
                try {
                  window.localStorage.removeItem(
                    `must-aog-tour-suppressed:${user?.id || "guest"}`,
                  );
                  window.sessionStorage.removeItem(
                    `must-aog-tour-started:${user?.id || "guest"}`,
                  );
                } catch {
                  // Replay is still available for this session.
                }
                navigate(paths.home);
              }}
            />
            <MoreRow
              label="Help center"
              description="Browse answers and support articles for your account and community."
              icon={CircleHelp}
              to="/help"
            />
            <MoreRow
              label="Feedback & issue reports"
              description="Send a suggestion, report a problem, or raise a complaint."
              icon={MessageSquarePlus}
              to="/feedback"
            />
            <MoreRow
              label="Donate"
              description="Ask about approved giving options. Payments are not collected here."
              icon={CircleDollarSign}
              href={`mailto:${mustagEmail}?subject=${encodeURIComponent("MustAG giving information")}`}
            />
            <MoreRow
              label="Contact MustAG"
              description="Reach the team by email, phone, or WhatsApp."
              icon={Mail}
              href={`mailto:${mustagEmail}`}
            />
          </MoreSection>

          <MoreSection id="resources" title="Resources">
            <MoreRow
              label="Share app link"
              description="Invite others to join the MustAG portal."
              icon={Share2}
              onClick={() => void shareAppLink()}
            />
            <MoreRow
              label="Download MustAG app (Android APK)"
              description="Download the latest MustAG Android app package."
              icon={Smartphone}
              href="/downloads/mustag-app.apk"
              download="mustag-app.apk"
            />
            <MoreRow
              label="Download Hymnbook app (Android APK)"
              description="Download the Hymnbook Android app package."
              icon={Download}
              href="/downloads/hymn-app.apk"
              download="hymn-app.apk"
            />
          </MoreSection>
          {shareFeedback && (
            <p role="status" className="rounded-2xl bg-indigo-50 px-4 py-3 text-sm font-semibold text-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-200">
              {shareFeedback}
            </p>
          )}

          <section id="help" className={`${cardClass} scroll-mt-28`}>
            <SectionHeading
              title="Help & contact"
              subtitle="Include a short description of your question so we can direct you to the right person."
            />
            <div className="mt-4 flex flex-wrap gap-2">
              <a href={`mailto:${mustagEmail}`} className={buttonClass}>
                <Mail size={15} /> {mustagEmail}
              </a>
              <a href={`tel:${mustagPhone}`} className={buttonClass}>
                <Phone size={15} /> {mustagPhone}
              </a>
              <a href={mustagWhatsApp} target="_blank" rel="noreferrer" className={buttonClass}>
                <MessageCircle size={15} /> WhatsApp channel
              </a>
            </div>
          </section>

        </main>
      </div>
      <Navibar />
    </div>
  );
}
