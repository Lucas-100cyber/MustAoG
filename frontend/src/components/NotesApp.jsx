import { useState, useEffect, useRef } from "react";
import { getPersonalData, savePersonalData } from "../lib/authApi.js";
import {
  Search,
  Plus,
  MoreVertical,
  LayoutGrid,
  List,
  X,
  Pin,
  Folder,
  Trash2,
  ChevronLeft,
  ChevronDown,
  ChevronRight,
  ArrowLeft,
  Bell,
  CalendarDays,
  Undo2,
  Redo2,
  CheckCircle2,
  Type,
  Image as ImageIcon,
  PenTool,
  Palette,
  Check,
  Clock,
  FileText,
} from "lucide-react";

const DEFAULT_STORAGE_KEY = "xiaomi_notes_clone_v1";

const THEMES = [
  { id: "white", classes: "bg-[var(--app-surface)]", name: "Classic" },
  { id: "cream", classes: "bg-amber-50 dark:bg-amber-950/25", name: "Warm" },
  { id: "peach", classes: "bg-rose-50 dark:bg-rose-950/25", name: "Rose" },
  { id: "mint", classes: "bg-emerald-50 dark:bg-emerald-950/25", name: "Mint" },
  { id: "sky", classes: "bg-sky-50 dark:bg-sky-950/30", name: "Sky" },
  { id: "lavender", classes: "bg-indigo-50 dark:bg-indigo-950/35", name: "Indigo" },
  { id: "sand", classes: "bg-slate-100 dark:bg-slate-800/50", name: "Slate" },
];

const DEFAULT_STATE = {
  tab: "notes",
  view: "grid",
  activeFolder: "All",
  search: "",
  folders: ["All", "Personal", "Work", "Ideas"],
  notes: [
    {
      id: "n1",
      title: "Welcome to Notes",
      body: "Tap the <b>+</b> button to create a new note or switch to <b>Tasks</b> to manage your to-do list.<br><br>Try formatting text, adding checklists, changing paper backgrounds, or sketching a quick doodle.",
      checklist: [
        { id: "c1", text: "Pin important notes to the top", done: true },
        { id: "c2", text: "Organize notes into folders", done: false },
      ],
      images: [],
      folder: "Personal",
      pinned: true,
      theme: "cream",
      updatedAt: Date.now() - 1000 * 60 * 15,
    },
    {
      id: "n2",
      title: "Weekly Groceries",
      body: "",
      checklist: [
        { id: "c3", text: "Fresh tomatoes & onions", done: false },
        { id: "c4", text: "Whole milk", done: true },
        { id: "c5", text: "Avocados", done: false },
        { id: "c6", text: "Coffee beans", done: false },
      ],
      images: [],
      folder: "Personal",
      pinned: false,
      theme: "white",
      updatedAt: Date.now() - 1000 * 60 * 60 * 3,
    },
    {
      id: "n3",
      title: "App Architecture Notes",
      body: "Keep navigation snappy with bottom sheets and smooth slide transitions. Store drafts locally so nothing is ever lost.",
      checklist: [],
      images: [],
      folder: "Work",
      pinned: false,
      theme: "sky",
      updatedAt: Date.now() - 1000 * 60 * 60 * 26,
    },
  ],
  tasks: [
    {
      id: "t1",
      text: "Review project milestones before Friday",
      due: "Tomorrow, 09:00",
      completed: false,
      createdAt: Date.now() - 1000 * 60 * 40,
    },
    {
      id: "t2",
      text: "Pay internet bill",
      due: "",
      completed: true,
      createdAt: Date.now() - 1000 * 60 * 60 * 20,
    },
  ],
};

const getThemeClass = (id) =>
  THEMES.find((t) => t.id === id)?.classes || "bg-[var(--app-surface)]";

const stripHtml = (html) => {
  if (typeof document === "undefined") return html || "";
  const div = document.createElement("div");
  div.innerHTML = html || "";
  return div.textContent || div.innerText || "";
};

const formatDate = (ts) => {
  const d = new Date(ts);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) {
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }
  return d.toLocaleDateString([], { month: "short", day: "numeric" });
};

const toDateInputValue = (date) => {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const getReminderValuesFromTask = (task) => {
  if (!task) return { date: "", time: "" };
  if (task.remindDate || task.remindTime) {
    return { date: task.remindDate || "", time: task.remindTime || "" };
  }
  const match = String(task.due || "").match(/^(Today|Tomorrow),?\s*(\d{2}:\d{2})?$/i);
  if (!match) return { date: "", time: "" };
  const date = new Date();
  if (match[1].toLowerCase() === "tomorrow") date.setDate(date.getDate() + 1);
  return { date: toDateInputValue(date), time: match[2] || "09:00" };
};

const formatReminderLabel = (dateValue, timeValue) => {
  if (!dateValue && !timeValue) return "";
  const todayValue = toDateInputValue(new Date());
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowValue = toDateInputValue(tomorrow);
  const date = dateValue || todayValue;
  const time = timeValue || "09:00";
  if (date === todayValue) return `Today, ${time}`;
  if (date === tomorrowValue) return `Tomorrow, ${time}`;
  const parsed = new Date(`${date}T00:00:00`);
  const label = Number.isNaN(parsed.getTime())
    ? date
    : parsed.toLocaleDateString([], { month: "short", day: "numeric" });
  return `${label}, ${time}`;
};

const formatReminderTime = (timeValue) => {
  if (!timeValue) return "";
  const [hours, minutes] = timeValue.split(":").map(Number);
  if (Number.isNaN(hours)) return timeValue;
  const date = new Date();
  date.setHours(hours, Number.isNaN(minutes) ? 0 : minutes, 0, 0);
  return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
};

function normalizeSavedState(saved, initialData) {
  if (Array.isArray(saved)) {
    return {
      ...initialData,
      notes: saved.map((note) => ({
        id: String(note.id ?? `n_${Date.now()}`),
        title: note.title || "",
        body: note.body || "",
        checklist: [],
        images: [],
        folder: "Personal",
        pinned: false,
        theme: "white",
        updatedAt: Date.parse(note.createdAt) || Date.now(),
      })),
    };
  }
  return { ...initialData, ...saved };
}

export default function NotesApp({
  storageKey = DEFAULT_STORAGE_KEY,
  initialData = DEFAULT_STATE,
  className = "",
  onExit,
  syncKind = "",
}) {
  const [state, setState] = useState(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) return normalizeSavedState(JSON.parse(raw), initialData);
    } catch {
      // ignore storage errors
    }
    return initialData;
  });

  // Editor state
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState(null);
  const [draftTitle, setDraftTitle] = useState("");
  const [draftBody, setDraftBody] = useState("");
  const [draftChecklist, setDraftChecklist] = useState([]);
  const [draftImages, setDraftImages] = useState([]);
  const [draftTheme, setDraftTheme] = useState("white");
  const [draftFolder, setDraftFolder] = useState("Personal");
  const [draftPinned, setDraftPinned] = useState(false);
  const [draftUpdatedAt, setDraftUpdatedAt] = useState(Date.now());
  const [showFormatPanel, setShowFormatPanel] = useState(false);
  const [showThemePanel, setShowThemePanel] = useState(false);

  // Selection state
  const [multiSelect, setMultiSelect] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);

  // Modals / Sheets / Toast
  const [activeSheet, setActiveSheet] = useState(null); // { type, payload }
  const [sheetInput, setSheetInput] = useState("");
  const [reminderDate, setReminderDate] = useState("");
  const [reminderTime, setReminderTime] = useState("");
  const [drawOpen, setDrawOpen] = useState(false);
  const [brushColor, setBrushColor] = useState("#625df6");
  const [brushSize, setBrushSize] = useState(3.5);
  const [toast, setToast] = useState("");
  const [syncStatus, setSyncStatus] = useState(syncKind ? "loading" : "");
  const syncReadyRef = useRef(!syncKind);
  const syncTimerRef = useRef(null);

  // Refs
  const editorBodyRef = useRef(null);
  const titleRef = useRef(null);
  const fileInputRef = useRef(null);
  const canvasRef = useRef(null);
  const drawingRef = useRef(false);
  const pressTimerRef = useRef(null);
  const folderPressTimerRef = useRef(null);
  const folderLongPressedRef = useRef("");
  const toastTimerRef = useRef(null);

  const showToast = (msg) => {
    setToast(msg);
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(""), 2000);
  };

  const handleExit = () => {
    if (typeof onExit === "function") onExit();
    else window.history.back();
  };

  useEffect(() => {
    if (!syncKind) return undefined;
    let active = true;
    let hasLocal = false;
    try {
      hasLocal = localStorage.getItem(storageKey) !== null;
    } catch {
      hasLocal = false;
    }
    getPersonalData(syncKind)
      .then((record) => {
        if (!active) return;
        const remote = record?.data;
        if (
          !hasLocal &&
          remote &&
          typeof remote === "object" &&
          !Array.isArray(remote)
        ) {
          setState(normalizeSavedState(remote, initialData));
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!active) return;
        syncReadyRef.current = true;
        setSyncStatus("synced");
      });
    return () => {
      active = false;
    };
  }, [syncKind, storageKey]);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
    } catch {
      showToast("Storage full — could not save");
    }
    if (!syncKind || !syncReadyRef.current) return undefined;
    setSyncStatus("syncing");
    clearTimeout(syncTimerRef.current);
    syncTimerRef.current = setTimeout(() => {
      savePersonalData(syncKind, state)
        .then(() => setSyncStatus("synced"))
        .catch(() => {
          setSyncStatus("error");
          showToast("Cloud sync failed — notes are saved on this device");
        });
    }, 800);
    return () => clearTimeout(syncTimerRef.current);
  }, [state, storageKey, syncKind]);

  // Auto-resize title textarea
  useEffect(() => {
    if (titleRef.current) {
      titleRef.current.style.height = "auto";
      titleRef.current.style.height = `${titleRef.current.scrollHeight}px`;
    }
  }, [draftTitle, editorOpen]);

  // Initialize drawing canvas
  useEffect(() => {
    if (!drawOpen) return;
    const init = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.parentElement.getBoundingClientRect();
      canvas.width = rect.width;
      canvas.height = rect.height;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#fffdf8";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    };
    const id = setTimeout(init, 20);
    return () => clearTimeout(id);
  }, [drawOpen]);

  // Filtered items
  const query = state.search.trim().toLowerCase();
  const filteredNotes = state.notes
    .filter((n) => {
      const matchFolder = state.activeFolder === "All" || n.folder === state.activeFolder;
      if (!matchFolder) return false;
      if (!query) return true;
      const text = `${n.title} ${stripHtml(n.body)} ${(n.checklist || [])
        .map((c) => c.text)
        .join(" ")}`.toLowerCase();
      return text.includes(query);
    })
    .sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return b.updatedAt - a.updatedAt;
    });

  const filteredTasks = state.tasks.filter(
    (t) => !query || t.text.toLowerCase().includes(query),
  );
  const activeTasks = filteredTasks.filter((t) => !t.completed);
  const doneTasks = filteredTasks.filter((t) => t.completed);

  // Editor handlers
  const openEditor = (note = null) => {
    setEditingNoteId(note ? note.id : null);
    setDraftTitle(note ? note.title : "");
    setDraftBody(note ? note.body : "");
    setDraftChecklist(note ? (note.checklist || []).map((c) => ({ ...c })) : []);
    setDraftImages(note ? [...(note.images || [])] : []);
    setDraftTheme(note ? note.theme || "white" : "white");
    setDraftFolder(
      note
        ? note.folder || "Personal"
        : state.activeFolder === "All"
          ? "Personal"
          : state.activeFolder,
    );
    setDraftPinned(note ? !!note.pinned : false);
    setDraftUpdatedAt(note ? note.updatedAt : Date.now());
    setShowFormatPanel(false);
    setShowThemePanel(false);
    setEditorOpen(true);

    setTimeout(() => {
      if (editorBodyRef.current) {
        editorBodyRef.current.innerHTML = note ? note.body : "";
      }
      if (!note && titleRef.current) {
        titleRef.current.focus();
      }
    }, 30);
  };

  const saveAndCloseEditor = () => {
    const title = draftTitle.trim();
    const body = editorBodyRef.current
      ? editorBodyRef.current.innerHTML.trim()
      : draftBody.trim();
    const cleanChecklist = draftChecklist.filter((c) => c.text.trim() !== "");
    const hasContent =
      title || stripHtml(body).trim() || cleanChecklist.length > 0 || draftImages.length > 0;

    if (hasContent) {
      setState((prev) => {
        if (editingNoteId) {
          return {
            ...prev,
            notes: prev.notes.map((n) =>
              n.id === editingNoteId
                ? {
                    ...n,
                    title,
                    body,
                    checklist: cleanChecklist,
                    images: draftImages,
                    theme: draftTheme,
                    folder: draftFolder,
                    pinned: draftPinned,
                    updatedAt: Date.now(),
                  }
                : n,
            ),
          };
        }
        return {
          ...prev,
          notes: [
            {
              id: `n_${Date.now()}`,
              title,
              body,
              checklist: cleanChecklist,
              images: draftImages,
              theme: draftTheme,
              folder: draftFolder,
              pinned: draftPinned,
              updatedAt: Date.now(),
            },
            ...prev.notes,
          ],
        };
      });
    }
    setEditorOpen(false);
  };

  // Multi-select handlers
  const enterMultiSelect = (id) => {
    setMultiSelect(true);
    setSelectedIds([id]);
  };

  const exitMultiSelect = () => {
    setMultiSelect(false);
    setSelectedIds([]);
  };

  const toggleSelect = (id) => {
    setSelectedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      if (next.length === 0) setMultiSelect(false);
      return next;
    });
  };

  // Format command
  const execFormat = (cmd, val = null) => {
    editorBodyRef.current?.focus();
    document.execCommand(cmd, false, val);
    setDraftBody(editorBodyRef.current?.innerHTML || "");
  };

  // Drawing handlers
  const getCanvasPos = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const startDraw = (e) => {
    drawingRef.current = true;
    const ctx = canvasRef.current.getContext("2d");
    const p = getCanvasPos(e);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
  };

  const moveDraw = (e) => {
    if (!drawingRef.current) return;
    const ctx = canvasRef.current.getContext("2d");
    const p = getCanvasPos(e);
    ctx.strokeStyle = brushColor;
    ctx.lineWidth = brushSize;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  };

  const endDraw = () => {
    drawingRef.current = false;
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fffdf8";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  };

  const saveDrawing = () => {
    if (!canvasRef.current) return;
    setDraftImages((prev) => [...prev, canvasRef.current.toDataURL("image/png")]);
    setDrawOpen(false);
  };

  // Sheet openers
  const openNewFolderSheet = () => {
    setSheetInput("");
    setActiveSheet({ type: "newFolder" });
  };

  const deleteFolder = (folder) => {
    if (!folder || folder === "All") return;
    setState((prev) => {
      const remainingFolders = prev.folders.filter((name) => name !== folder);
      const fallbackFolder =
        remainingFolders.find((name) => name !== "All") || "Personal";
      return {
        ...prev,
        folders: remainingFolders,
        notes: prev.notes.map((note) =>
          note.folder === folder ? { ...note, folder: fallbackFolder } : note,
        ),
        activeFolder: prev.activeFolder === folder ? "All" : prev.activeFolder,
      };
    });
    setActiveSheet(null);
    showToast(`Folder “${folder}” deleted`);
  };

  const openTaskSheet = (task = null) => {
    const reminder = getReminderValuesFromTask(task);
    setSheetInput(task ? task.text : "");
    setReminderDate(reminder.date);
    setReminderTime(reminder.time);
    setActiveSheet({ type: "task", payload: task });
  };

  const selectReminderDate = (dateValue) => {
    setReminderDate(dateValue);
    if (dateValue && !reminderTime) setReminderTime("09:00");
  };

  const selectReminderTime = (timeValue) => {
    setReminderTime(timeValue);
    if (timeValue && !reminderDate) setReminderDate(toDateInputValue(new Date()));
  };

  const clearReminder = () => {
    setReminderDate("");
    setReminderTime("");
  };

  const charCount = draftTitle.length + stripHtml(draftBody).length;
  const selectableFolders = state.folders.filter((f) => f !== "All");

  return (
    <div
      className={`fixed inset-0 z-[70] flex h-dvh w-full flex-col overflow-hidden bg-[var(--app-bg)] font-sans text-[var(--app-text)] antialiased ${className}`}
    >
      {/* ==================== HOME SCREEN ==================== */}
      <section
        className={`absolute inset-0 flex flex-col bg-[var(--app-bg)] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          editorOpen ? "-translate-x-1/4 opacity-40 pointer-events-none" : "translate-x-0 opacity-100"
        }`}
      >
        {/* Header */}
        {!multiSelect ? (
          <header className="z-10 shrink-0 px-4 pb-2 pt-4 sm:px-6 lg:px-8">
            <div className="mx-auto w-full max-w-5xl">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <button
                    type="button"
                    onClick={handleExit}
                    aria-label="Exit notebook"
                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--app-border)] bg-[var(--app-surface)] text-[var(--app-muted)] shadow-sm transition hover:border-indigo-200 hover:text-indigo-600 active:scale-95 dark:hover:border-indigo-500/40 dark:hover:text-indigo-300"
                  >
                    <ArrowLeft size={20} strokeWidth={2} />
                  </button>
                  <div className="min-w-0">
                    <h1 className="truncate text-[28px] font-extrabold leading-tight tracking-tight sm:text-[32px]">
                      {state.tab === "notes" ? "Notes" : "Tasks"}
                    </h1>
                    <p className="mt-0.5 hidden text-xs font-medium text-[var(--app-muted)] sm:block">
                      {state.tab === "notes"
                        ? "Write, organize, and keep your thoughts close."
                        : "Plan your day and check things off."}
                      {syncKind && (
                        <span className="ml-2 text-[10px] font-bold uppercase tracking-wide text-indigo-600 dark:text-indigo-300">
                          {syncStatus === "syncing"
                            ? "Syncing..."
                            : syncStatus === "error"
                              ? "Device only"
                              : "Synced"}
                        </span>
                      )}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setState((prev) => ({
                        ...prev,
                        view: prev.view === "grid" ? "list" : "grid",
                      }))
                    }
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--app-border)] bg-[var(--app-surface)] text-[var(--app-muted)] transition hover:text-indigo-600 active:scale-95 dark:hover:text-indigo-300"
                    aria-label="Switch layout"
                    title="Switch layout"
                  >
                    {state.view === "grid" ? (
                      <List size={20} strokeWidth={1.85} />
                    ) : (
                      <LayoutGrid size={20} strokeWidth={1.85} />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveSheet({ type: "homeMore" })}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--app-border)] bg-[var(--app-surface)] text-[var(--app-muted)] transition hover:text-indigo-600 active:scale-95 dark:hover:text-indigo-300"
                    aria-label="More options"
                    title="More options"
                  >
                    <MoreVertical size={20} strokeWidth={1.85} />
                  </button>
                </div>
              </div>

              {/* Tabs + Search */}
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-6 pl-0.5">
                  {["notes", "tasks"].map((tabKey) => {
                    const active = state.tab === tabKey;
                    return (
                      <button
                        key={tabKey}
                        type="button"
                        onClick={() => {
                          exitMultiSelect();
                          setState((prev) => ({ ...prev, tab: tabKey, search: "" }));
                        }}
                        className={`relative pb-2 pt-1 text-[16px] capitalize transition-colors ${
                          active
                            ? "font-bold text-[var(--app-text)]"
                            : "font-semibold text-[var(--app-muted)] hover:text-[var(--app-text)]"
                        }`}
                      >
                        {tabKey}
                        {active && (
                          <span className="absolute bottom-0 left-1/2 h-[3px] w-6 -translate-x-1/2 rounded-full bg-indigo-600 dark:bg-indigo-400" />
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="flex h-11 w-full items-center gap-2.5 rounded-[18px] border border-[var(--app-border)] bg-[var(--app-surface)] px-3.5 shadow-[0_2px_10px_rgba(0,0,0,0.03)] transition focus-within:border-indigo-300 focus-within:shadow-[0_8px_24px_-14px_rgba(79,70,229,0.55)] dark:focus-within:border-indigo-400/50 sm:max-w-sm">
                  <Search size={17} className="shrink-0 text-[var(--app-muted)]" />
                  <input
                    type="search"
                    value={state.search}
                    onChange={(e) => setState((prev) => ({ ...prev, search: e.target.value }))}
                    placeholder={state.tab === "notes" ? "Search notes, text, folders" : "Search tasks"}
                    aria-label={state.tab === "notes" ? "Search notes" : "Search tasks"}
                    className="w-full border-0 bg-transparent p-0 text-[14.5px] text-[var(--app-text)] outline-none ring-0 placeholder:text-[var(--app-muted)] focus:border-0 focus:outline-none focus:ring-0 [&::-webkit-search-cancel-button]:hidden"
                  />
                  {state.search && (
                    <button
                      type="button"
                      onClick={() => setState((prev) => ({ ...prev, search: "" }))}
                      className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-200 text-[var(--app-muted)] transition hover:bg-slate-300 hover:text-[var(--app-text)] dark:bg-white/10 dark:hover:bg-white/15"
                      aria-label="Clear search"
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>
              </div>
              {query && (
                <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl bg-indigo-50/80 px-3.5 py-2.5 text-xs font-semibold text-indigo-800 dark:bg-indigo-500/10 dark:text-indigo-200">
                  <span className="min-w-0 truncate">
                    {state.tab === "notes"
                      ? `${filteredNotes.length} note${filteredNotes.length === 1 ? "" : "s"} found`
                      : `${filteredTasks.length} task${filteredTasks.length === 1 ? "" : "s"} found`}
                    {" for "}“{state.search.trim()}”
                    {state.tab === "notes" && state.activeFolder !== "All"
                      ? ` in ${state.activeFolder}`
                      : ""}
                  </span>
                  <button
                    type="button"
                    onClick={() => setState((prev) => ({ ...prev, search: "" }))}
                    className="shrink-0 rounded-full bg-white px-3 py-1 text-[11px] font-bold text-indigo-700 shadow-sm dark:bg-white/10 dark:text-indigo-200"
                  >
                    Clear
                  </button>
                </div>
              )}
            </div>
          </header>
        ) : (
          <div className="flex shrink-0 items-center justify-between border-b border-[var(--app-border)] bg-[var(--app-bg)] px-4 py-3.5 sm:px-6 lg:px-8">
            <div className="mx-auto flex w-full max-w-5xl items-center justify-between">
              <button
                type="button"
                onClick={exitMultiSelect}
                className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-full active:bg-slate-100 dark:active:bg-white/10"
                aria-label="Cancel selection"
              >
                <X size={22} />
              </button>
              <span className="text-[18px] font-semibold">{selectedIds.length} selected</span>
              <button
                type="button"
                onClick={() => setSelectedIds(filteredNotes.map((n) => n.id))}
                className="rounded-2xl px-3 py-1.5 text-[15px] font-semibold text-indigo-600 active:bg-indigo-600/10 dark:text-indigo-400"
              >
                Select all
              </button>
            </div>
          </div>
        )}

        {/* Folder Chips */}
        {state.tab === "notes" && (
          <div className="shrink-0 px-4 pb-1.5 pt-3 sm:px-6 lg:px-8">
            <div className="mx-auto flex w-full max-w-5xl items-center gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {state.folders.map((folder) => {
                const count =
                  folder === "All"
                    ? state.notes.length
                    : state.notes.filter((n) => n.folder === folder).length;
                const active = state.activeFolder === folder;
                return (
                  <button
                    key={folder}
                    type="button"
                    onPointerDown={() => {
                      if (folder === "All") return;
                      clearTimeout(folderPressTimerRef.current);
                      folderPressTimerRef.current = setTimeout(() => {
                        folderLongPressedRef.current = folder;
                        setActiveSheet({ type: "deleteFolder", payload: folder });
                      }, 520);
                    }}
                    onPointerUp={() => clearTimeout(folderPressTimerRef.current)}
                    onPointerLeave={() => clearTimeout(folderPressTimerRef.current)}
                    onPointerCancel={() => clearTimeout(folderPressTimerRef.current)}
                    onContextMenu={(event) => {
                      if (folder === "All") return;
                      event.preventDefault();
                      setActiveSheet({ type: "deleteFolder", payload: folder });
                    }}
                    onClick={() => {
                      if (folderLongPressedRef.current === folder) {
                        folderLongPressedRef.current = "";
                        return;
                      }
                      setState((prev) => ({ ...prev, activeFolder: folder }));
                    }}
                    title={folder === "All" ? folder : `${folder} · long-press to delete`}
                    className={`inline-flex shrink-0 select-none items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-[13.5px] transition active:scale-95 ${
                      active
                        ? "bg-indigo-50 font-semibold text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400"
                        : "bg-slate-100 font-medium text-[var(--app-muted)] hover:text-[var(--app-text)] dark:bg-white/[0.06]"
                    }`}
                  >
                    <span>{folder}</span>
                    <span className="text-[12px] opacity-70">{count}</span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={openNewFolderSheet}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[var(--app-muted)] transition hover:text-indigo-600 dark:bg-white/[0.06] dark:hover:text-indigo-300"
                title="New folder"
              >
                <Plus size={16} strokeWidth={2.2} />
              </button>
            </div>
          </div>
        )}

        {/* Scrollable Content */}
        <main className="flex-1 overflow-y-auto px-4 pb-[104px] pt-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-5xl">
          {state.tab === "notes" ? (
            filteredNotes.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-[72px] text-center text-[var(--app-muted)]">
                <FileText size={60} strokeWidth={1.2} className="mb-3.5 text-[var(--app-muted)] opacity-40" />
                <p className="text-[15px]">{query ? "No matching notes" : "No notes yet"}</p>
                {query && (
                  <button
                    type="button"
                    onClick={() => setState((prev) => ({ ...prev, search: "" }))}
                    className="mt-3 rounded-full bg-slate-100 px-4 py-2 text-xs font-bold text-[var(--app-text)] dark:bg-white/[0.06]"
                  >
                    Clear search
                  </button>
                )}
              </div>
            ) : (
              <div
                className={
                  state.view === "grid"
                    ? "grid grid-cols-2 items-start gap-3 sm:grid-cols-3 lg:grid-cols-4"
                    : "flex flex-col gap-3"
                }
              >
                {filteredNotes.map((note) => {
                  const selected = selectedIds.includes(note.id);
                  const bodyText = stripHtml(note.body).trim();
                  return (
                    <article
                      key={note.id}
                      onPointerDown={() => {
                        pressTimerRef.current = setTimeout(() => {
                          if (!multiSelect) enterMultiSelect(note.id);
                        }, 480);
                      }}
                      onPointerUp={() => clearTimeout(pressTimerRef.current)}
                      onPointerLeave={() => clearTimeout(pressTimerRef.current)}
                      onClick={() => (multiSelect ? toggleSelect(note.id) : openEditor(note))}
                      className={`relative cursor-pointer select-none break-words rounded-[18px] border-[1.5px] p-[15px] pb-[13px] shadow-[0_2px_10px_rgba(0,0,0,0.03)] transition active:scale-[0.98] ${getThemeClass(note.theme)} ${
                        selected ? "border-indigo-500 !bg-indigo-50 dark:!bg-indigo-500/10" : "border-transparent"
                      }`}
                    >
                      {multiSelect && (
                        <span
                          className={`absolute right-3 top-3 inline-flex h-[22px] w-[22px] items-center justify-center rounded-full border-2 ${
                            selected
                              ? "border-indigo-500 bg-indigo-600 text-white"
                              : "border-[var(--app-border)] bg-[var(--app-surface)]"
                          }`}
                        >
                          {selected && <Check size={13} strokeWidth={3.2} />}
                        </span>
                      )}

                      {(note.title || note.pinned) && (
                        <div className="mb-1 flex items-start justify-between gap-1.5">
                          <div className="line-clamp-2 text-[16px] font-semibold leading-[1.3] text-[var(--app-text)]">
                            {note.title || "Untitled"}
                          </div>
                          {note.pinned && !multiSelect && (
                            <Pin size={14} className="mt-0.5 shrink-0 fill-indigo-600 dark:fill-indigo-400 text-indigo-600 dark:text-indigo-400" />
                          )}
                        </div>
                      )}

                      {note.images?.length > 0 && (
                        <img
                          src={note.images[0]}
                          alt=""
                          className="mb-2 h-[92px] w-full rounded-[10px] bg-slate-100 dark:bg-white/[0.06] object-cover"
                        />
                      )}

                      {bodyText && (
                        <div
                          className={`mb-2.5 whitespace-pre-wrap text-[14px] leading-[1.45] text-[var(--app-muted)] ${
                            state.view === "grid" ? "line-clamp-5" : "line-clamp-2"
                          }`}
                        >
                          {bodyText}
                        </div>
                      )}

                      {note.checklist?.length > 0 && (
                        <div className="mb-2.5 flex flex-col gap-1">
                          {note.checklist.slice(0, 4).map((c) => (
                            <div
                              key={c.id}
                              className={`flex items-center gap-1.5 text-[13px] ${
                                c.done ? "text-[var(--app-muted)] opacity-60 line-through" : "text-[var(--app-text)]"
                              }`}
                            >
                              <span
                                className={`inline-flex h-[13px] w-[13px] shrink-0 items-center justify-center rounded-full border-[1.5px] ${
                                  c.done
                                    ? "border-indigo-500 bg-indigo-600 text-white"
                                    : "border-[var(--app-border)]"
                                }`}
                              >
                                {c.done && <Check size={8} strokeWidth={4} />}
                              </span>
                              <span className="truncate">{c.text || "Item"}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="flex items-center justify-between text-[11.5px] text-[var(--app-muted)]">
                        <div className="flex min-w-0 items-center gap-1.5">
                          <span>{formatDate(note.updatedAt)}</span>
                          {state.activeFolder === "All" && note.folder && (
                            <span className="max-w-[90px] truncate rounded-lg bg-slate-100 dark:bg-white/10 px-1.5 py-0.5 text-[11px] text-[var(--app-muted)]">
                              {note.folder}
                            </span>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )
          ) : filteredTasks.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-[72px] text-center text-[var(--app-muted)]">
              <CheckCircle2 size={60} strokeWidth={1.2} className="mb-3.5 text-[var(--app-muted)] opacity-40" />
              <p className="text-[15px]">{query ? "No matching tasks" : "No tasks yet"}</p>
              {query && (
                <button
                  type="button"
                  onClick={() => setState((prev) => ({ ...prev, search: "" }))}
                  className="mt-3 rounded-full bg-slate-100 px-4 py-2 text-xs font-bold text-[var(--app-text)] dark:bg-white/[0.06]"
                >
                  Clear search
                </button>
              )}
            </div>
          ) : (
            <div>
              {[
                { label: `To do (${activeTasks.length})`, list: activeTasks },
                { label: `Completed (${doneTasks.length})`, list: doneTasks },
              ].map(
                (group) =>
                  group.list.length > 0 && (
                    <div key={group.label}>
                      <div className="mx-1 mb-2 mt-3 text-[12px] font-semibold uppercase tracking-wide text-[var(--app-muted)]">
                        {group.label}
                      </div>
                      <div className="flex flex-col gap-2.5">
                        {group.list.map((task) => (
                          <div
                            key={task.id}
                            className={`flex items-start gap-3 rounded-[18px] bg-[var(--app-surface)] px-4 py-[15px] shadow-[0_2px_10px_rgba(0,0,0,0.03)] transition ${
                              task.completed ? "opacity-60" : ""
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() =>
                                setState((prev) => ({
                                  ...prev,
                                  tasks: prev.tasks.map((t) =>
                                    t.id === task.id ? { ...t, completed: !t.completed } : t,
                                  ),
                                }))
                              }
                              className={`mt-0.5 inline-flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border-2 transition ${
                                task.completed
                                  ? "border-indigo-500 bg-indigo-600 text-white"
                                  : "border-[var(--app-border)]"
                              }`}
                              aria-label="Toggle task"
                            >
                              {task.completed && <Check size={12} strokeWidth={3.2} />}
                            </button>
                            <div
                              onClick={() => openTaskSheet(task)}
                              className="min-w-0 flex-1 cursor-pointer"
                            >
                              <div
                                className={`break-words text-[15.5px] leading-snug ${
                                  task.completed ? "text-[var(--app-muted)] line-through" : "text-[var(--app-text)]"
                                }`}
                              >
                                {task.text}
                              </div>
                              {task.due && (
                                <div className="mt-1.5 flex items-center gap-1 text-[12px] text-indigo-600 dark:text-indigo-400">
                                  <Clock size={12} />
                                  <span>{task.due}</span>
                                </div>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                setState((prev) => ({
                                  ...prev,
                                  tasks: prev.tasks.filter((t) => t.id !== task.id),
                                }))
                              }
                              className="p-0.5 text-[var(--app-muted)] active:text-rose-600 dark:text-rose-400"
                              aria-label="Delete task"
                            >
                              <X size={18} />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  ),
              )}
            </div>
          )}
          </div>
        </main>

        {/* FAB */}
        {!multiSelect && (
          <button
            type="button"
            onClick={() => (state.tab === "notes" ? openEditor(null) : openTaskSheet(null))}
            className="absolute bottom-6 right-5 z-20 inline-flex h-14 w-14 items-center justify-center rounded-full bg-indigo-600 text-white shadow-[0_10px_24px_rgba(98,93,246,0.35)] transition hover:bg-indigo-700 active:scale-90 sm:bottom-8 sm:right-8 sm:h-16 sm:w-16"
            aria-label="Create"
          >
            <Plus size={28} strokeWidth={2.3} />
          </button>
        )}

        {/* Multi-select Bottom Bar */}
        {multiSelect && (
          <div className="absolute inset-x-0 bottom-0 z-20 flex items-center justify-around border-t border-[var(--app-border)] bg-[var(--app-surface)] px-3 pb-3.5 pt-2.5 shadow-[0_-2px_16px_rgba(0,0,0,0.06)]">
            <button
              type="button"
              onClick={() => {
                setState((prev) => ({
                  ...prev,
                  notes: prev.notes.map((n) =>
                    selectedIds.includes(n.id) ? { ...n, pinned: !n.pinned } : n,
                  ),
                }));
                exitMultiSelect();
                showToast("Updated pin status");
              }}
              className="flex flex-col items-center gap-1 px-3 py-1 text-[11px] font-medium"
            >
              <Pin size={21} strokeWidth={1.8} />
              <span>Pin</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveSheet({ type: "bulkMove" })}
              className="flex flex-col items-center gap-1 px-3 py-1 text-[11px] font-medium"
            >
              <Folder size={21} strokeWidth={1.8} />
              <span>Move</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setState((prev) => ({
                  ...prev,
                  notes: prev.notes.filter((n) => !selectedIds.includes(n.id)),
                }));
                exitMultiSelect();
                showToast("Notes deleted");
              }}
              className="flex flex-col items-center gap-1 px-3 py-1 text-[11px] font-medium text-rose-600 dark:text-rose-400"
            >
              <Trash2 size={21} strokeWidth={1.8} />
              <span>Delete</span>
            </button>
          </div>
        )}
      </section>

      {/* ==================== EDITOR SCREEN ==================== */}
      <section
        className={`absolute inset-0 z-40 flex flex-col transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${getThemeClass(draftTheme)} ${
          editorOpen ? "translate-x-0 opacity-100" : "pointer-events-none translate-x-full opacity-0"
        }`}
      >
        <header className="flex shrink-0 items-center justify-between border-b border-[var(--app-border)] px-3 py-3 sm:px-6">
          <div className="mx-auto flex w-full max-w-3xl items-center justify-between">
          <button
            type="button"
            onClick={saveAndCloseEditor}
            className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-full active:bg-slate-100 dark:active:bg-white/10"
            aria-label="Back"
          >
            <ChevronLeft size={24} />
          </button>

          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => document.execCommand("undo")}
              className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-full active:bg-slate-100 dark:active:bg-white/10"
              title="Undo"
            >
              <Undo2 size={20} strokeWidth={1.85} />
            </button>
            <button
              type="button"
              onClick={() => document.execCommand("redo")}
              className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-full active:bg-slate-100 dark:active:bg-white/10"
              title="Redo"
            >
              <Redo2 size={20} strokeWidth={1.85} />
            </button>
            <button
              type="button"
              onClick={() => {
                setDraftPinned((p) => {
                  showToast(!p ? "Pinned to top" : "Unpinned");
                  return !p;
                });
              }}
              className={`inline-flex h-[38px] w-[38px] items-center justify-center rounded-full active:bg-slate-100 dark:active:bg-white/10 ${
                draftPinned ? "text-indigo-600 dark:text-indigo-400" : "text-[var(--app-text)]"
              }`}
              title="Pin note"
            >
              <Pin size={20} strokeWidth={1.85} className={draftPinned ? "fill-indigo-600 dark:fill-indigo-400" : ""} />
            </button>
            <button
              type="button"
              onClick={() => setActiveSheet({ type: "editorMore" })}
              className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-full active:bg-slate-100 dark:active:bg-white/10"
              title="More"
            >
              <MoreVertical size={20} strokeWidth={1.85} />
            </button>
            <button
              type="button"
              onClick={saveAndCloseEditor}
              className="rounded-2xl px-3 py-1.5 text-[16px] font-semibold text-indigo-600 dark:text-indigo-400 active:bg-indigo-600/10"
            >
              Done
            </button>
          </div>
          </div>
        </header>

        <div className="mx-auto w-full max-w-3xl flex-1 overflow-y-auto px-5 pb-6 pt-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:px-8">
          <textarea
            ref={titleRef}
            rows={1}
            value={draftTitle}
            onChange={(e) => setDraftTitle(e.target.value)}
            placeholder="Title"
            className="mb-2 w-full resize-none overflow-hidden border-0 bg-transparent p-0 text-[24px] font-semibold leading-[1.3] text-[var(--app-text)] outline-none ring-0 placeholder:text-[var(--app-muted)] focus:outline-none focus:ring-0"
          />

          <div className="mb-4 flex flex-wrap items-center gap-2.5 text-[12.5px] text-[var(--app-muted)]">
            <span>{editingNoteId ? formatDate(draftUpdatedAt) : "Just now"}</span>
            <span>
              {charCount} character{charCount === 1 ? "" : "s"}
            </span>
            <button
              type="button"
              onClick={() => setActiveSheet({ type: "editorFolder" })}
              className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-2.5 py-1 text-[12px] font-medium text-[var(--app-muted)] transition hover:text-[var(--app-text)] dark:bg-white/10"
            >
              <span>{draftFolder}</span>
              <ChevronDown size={14} strokeWidth={2.2} />
            </button>
          </div>

          <div
            ref={editorBodyRef}
            contentEditable
            suppressContentEditableWarning
            onInput={(e) => setDraftBody(e.currentTarget.innerHTML)}
            data-placeholder="Start writing..."
            className="min-h-[200px] w-full break-words bg-transparent text-[16.5px] leading-[1.65] text-[var(--app-text)] outline-none empty:before:text-[var(--app-muted)] empty:before:content-[attr(data-placeholder)] [&_blockquote]:my-2 [&_blockquote]:border-l-[3px] [&_blockquote]:border-indigo-500 [&_blockquote]:pl-3 [&_blockquote]:text-[var(--app-muted)] [&_h2]:my-2 [&_h2]:text-[20px] [&_h2]:font-semibold [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5"
          />

          {/* Checklist */}
          {draftChecklist.length > 0 && (
            <div className="mt-3 flex flex-col gap-2">
              {draftChecklist.map((item, idx) => (
                <div key={item.id} className="flex items-start gap-2.5 py-1">
                  <button
                    type="button"
                    onClick={() =>
                      setDraftChecklist((prev) =>
                        prev.map((c) => (c.id === item.id ? { ...c, done: !c.done } : c)),
                      )
                    }
                    className={`mt-[3px] inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-[1.8px] ${
                      item.done ? "border-indigo-500 bg-indigo-600 text-white" : "border-[var(--app-border)]"
                    }`}
                  >
                    {item.done && <Check size={11} strokeWidth={3.4} />}
                  </button>
                  <input
                    type="text"
                    value={item.text}
                    placeholder="To-do item"
                    onChange={(e) => {
                      const val = e.target.value;
                      setDraftChecklist((prev) =>
                        prev.map((c) => (c.id === item.id ? { ...c, text: val } : c)),
                      );
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        const next = [...draftChecklist];
                        next.splice(idx + 1, 0, {
                          id: `c_${Date.now()}`,
                          text: "",
                          done: false,
                        });
                        setDraftChecklist(next);
                      }
                    }}
                    className={`flex-1 bg-transparent text-[16px] leading-[1.45] outline-none ${
                      item.done ? "text-[var(--app-muted)] opacity-60 line-through" : "text-[var(--app-text)]"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setDraftChecklist((prev) => prev.filter((c) => c.id !== item.id))}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--app-muted)] transition hover:bg-slate-100 hover:text-[var(--app-text)] dark:hover:bg-white/10"
                    aria-label="Remove item"
                  >
                    <X size={16} />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  setDraftChecklist((prev) => [
                    ...prev,
                    { id: `c_${Date.now()}`, text: "", done: false },
                  ])
                }
                className="self-start py-1.5 text-[14px] font-medium text-indigo-600 dark:text-indigo-400"
              >
                + Add item
              </button>
            </div>
          )}

          {/* Images */}
          {draftImages.length > 0 && (
            <div className="mt-3.5 flex flex-col gap-2.5">
              {draftImages.map((src, idx) => (
                <div key={idx} className="relative overflow-hidden rounded-[14px] bg-slate-100 dark:bg-white/[0.06]">
                  <img
                    src={src}
                    alt="Attachment"
                    className="block max-h-[360px] w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setDraftImages((prev) => prev.filter((_, i) => i !== idx))}
                    className="absolute right-2 top-2 inline-flex h-[26px] w-[26px] items-center justify-center rounded-full bg-slate-900/55 text-white dark:bg-black/65"
                  >
                    <X size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Formatting Panel */}
        {showFormatPanel && (
          <div className="mx-auto flex w-full max-w-3xl flex-wrap items-center justify-between gap-2 border-t border-[var(--app-border)] px-4 py-2.5">
            {[
              { label: <b>B</b>, cmd: "bold" },
              { label: <i>I</i>, cmd: "italic" },
              { label: <u>U</u>, cmd: "underline" },
              { label: <s>S</s>, cmd: "strikeThrough" },
              { label: "H", cmd: "formatBlock", val: "H2" },
              { label: "• List", cmd: "insertUnorderedList" },
              { label: "“ ”", cmd: "formatBlock", val: "BLOCKQUOTE" },
            ].map((b, i) => (
              <button
                key={i}
                type="button"
                onClick={() => execFormat(b.cmd, b.val || null)}
                className="rounded-[10px] border border-[var(--app-border)] bg-[var(--app-surface)] px-3 py-1.5 text-[14px] font-medium text-[var(--app-text)] active:bg-indigo-600/15 active:text-indigo-600 dark:active:text-indigo-400"
              >
                {b.label}
              </button>
            ))}
          </div>
        )}

        {/* Paper Theme Panel */}
        {showThemePanel && (
          <div className="mx-auto flex w-full max-w-3xl gap-3 overflow-x-auto border-t border-[var(--app-border)] px-4 py-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                title={t.name}
                onClick={() => setDraftTheme(t.id)}
                className={`h-[42px] w-[42px] shrink-0 rounded-xl border-2 transition ${t.classes} ${
                  draftTheme === t.id ? "scale-110 border-indigo-500" : "border-[var(--app-border)]"
                }`}
              />
            ))}
          </div>
        )}

        {/* Bottom Toolbar */}
        <div className="mx-auto flex w-full max-w-3xl shrink-0 items-center justify-around border-t border-[var(--app-border)] px-2.5 py-2">
          <button
            type="button"
            onClick={() =>
              setDraftChecklist((prev) => [
                ...prev,
                { id: `c_${Date.now()}`, text: "", done: false },
              ])
            }
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-[var(--app-muted)] active:bg-indigo-600/15 active:text-indigo-600 dark:active:text-indigo-400"
            title="Checklist"
          >
            <CheckCircle2 size={21} strokeWidth={1.85} />
          </button>
          <button
            type="button"
            onClick={() => {
              setShowThemePanel(false);
              setShowFormatPanel((v) => !v);
            }}
            className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${
              showFormatPanel ? "bg-indigo-600/15 text-indigo-600 dark:text-indigo-400" : "text-[var(--app-muted)]"
            }`}
            title="Format text"
          >
            <Type size={21} strokeWidth={1.85} />
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-[var(--app-muted)] active:bg-indigo-600/15 active:text-indigo-600 dark:active:text-indigo-400"
            title="Add image"
          >
            <ImageIcon size={21} strokeWidth={1.85} />
          </button>
          <button
            type="button"
            onClick={() => setDrawOpen(true)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-[var(--app-muted)] active:bg-indigo-600/15 active:text-indigo-600 dark:active:text-indigo-400"
            title="Doodle"
          >
            <PenTool size={21} strokeWidth={1.85} />
          </button>
          <button
            type="button"
            onClick={() => {
              setShowFormatPanel(false);
              setShowThemePanel((v) => !v);
            }}
            className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${
              showThemePanel ? "bg-indigo-600/15 text-indigo-600 dark:text-indigo-400" : "text-[var(--app-muted)]"
            }`}
            title="Paper theme"
          >
            <Palette size={21} strokeWidth={1.85} />
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = (ev) => setDraftImages((prev) => [...prev, ev.target.result]);
            reader.readAsDataURL(file);
            e.target.value = "";
          }}
        />
      </section>

      {/* ==================== DRAWING MODAL ==================== */}
      {drawOpen && (
        <div className="absolute inset-0 z-[60] flex flex-col bg-[var(--app-surface)]">
          <header className="flex items-center justify-between border-b border-[var(--app-border)] px-3.5 py-3">
            <button
              type="button"
              onClick={() => setDrawOpen(false)}
              className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-full"
            >
              <X size={22} />
            </button>
            <span className="text-[16px] font-semibold">Doodle</span>
            <button
              type="button"
              onClick={saveDrawing}
              className="px-3 py-1 text-[16px] font-semibold text-indigo-600 dark:text-indigo-400"
            >
              Save
            </button>
          </header>
          <div className="relative flex-1 touch-none bg-[#fffdf8]">
            <canvas
              ref={canvasRef}
              onPointerDown={startDraw}
              onPointerMove={moveDraw}
              onPointerUp={endDraw}
              onPointerLeave={endDraw}
              className="block h-full w-full cursor-crosshair"
            />
          </div>
          <div className="flex items-center justify-between border-t border-[var(--app-border)] bg-[var(--app-surface)] px-4 py-3">
            <div className="flex items-center gap-2.5">
              {["#121727", "#625df6", "#0ea5e9", "#10b981", "#f43f5e"].map((col) => (
                <button
                  key={col}
                  type="button"
                  style={{ backgroundColor: col }}
                  onClick={() => {
                    setBrushColor(col);
                    setBrushSize(3.5);
                  }}
                  className={`h-6 w-6 rounded-full border-2 transition ${
                    brushColor === col && brushSize < 10
                      ? "scale-115 border-indigo-500"
                      : "border-transparent"
                  }`}
                />
              ))}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setBrushColor("#fffdf8");
                  setBrushSize(20);
                }}
                className="rounded-[10px] border border-[var(--app-border)] px-3 py-1.5 text-[14px] font-medium"
              >
                Eraser
              </button>
              <button
                type="button"
                onClick={clearCanvas}
                className="rounded-[10px] border border-[var(--app-border)] px-3 py-1.5 text-[14px] font-medium"
              >
                Clear
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== BOTTOM SHEETS ==================== */}
      {activeSheet && (
        <div
          onClick={() => setActiveSheet(null)}
          className="absolute inset-0 z-[70] flex items-end justify-center bg-slate-950/40"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[88vh] w-full overflow-y-auto rounded-t-[26px] bg-[var(--app-surface)] px-5 pb-[26px] pt-3 shadow-[0_-4px_24px_rgba(0,0,0,0.08)]"
          >
            <div className="mx-auto mb-3.5 h-1 w-9 rounded-sm bg-slate-300 dark:bg-slate-600" />

            {activeSheet.type === "deleteFolder" && (
              <>
                <div className="mb-3 text-center text-[17px] font-semibold">
                  Delete “{activeSheet.payload}”?
                </div>
                <p className="mb-4 text-center text-sm leading-relaxed text-[var(--app-muted)]">
                  Notes in this folder will be moved to another folder. This cannot
                  be undone.
                </p>
                <div className="flex gap-2.5">
                  <button
                    type="button"
                    onClick={() => setActiveSheet(null)}
                    className="h-11 flex-1 rounded-[22px] bg-slate-100 text-[15px] font-semibold dark:bg-white/[0.06]"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteFolder(activeSheet.payload)}
                    className="h-11 flex-1 rounded-[22px] bg-rose-600 text-[15px] font-semibold text-white"
                  >
                    Delete folder
                  </button>
                </div>
              </>
            )}

            {activeSheet.type === "newFolder" && (
              <>
                <div className="mb-4 text-center text-[17px] font-semibold">New folder</div>
                <input
                  autoFocus
                  maxLength={24}
                  value={sheetInput}
                  onChange={(e) => setSheetInput(e.target.value)}
                  placeholder="Folder name"
                  className="mb-3.5 w-full rounded-[14px] border-[1.5px] border-[var(--app-border)] bg-[var(--app-bg)] px-3.5 py-3 text-[15px] outline-none focus:border-indigo-500 focus:bg-[var(--app-surface)]"
                />
                <div className="flex gap-2.5">
                  <button
                    type="button"
                    onClick={() => setActiveSheet(null)}
                    className="h-11 flex-1 rounded-[22px] bg-slate-100 dark:bg-white/[0.06] text-[15px] font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const name = sheetInput.trim();
                      if (!name) return;
                      setState((prev) => ({
                        ...prev,
                        folders: prev.folders.includes(name)
                          ? prev.folders
                          : [...prev.folders, name],
                        activeFolder: name,
                      }));
                      setActiveSheet(null);
                    }}
                    className="h-11 flex-1 rounded-[22px] bg-indigo-600 text-[15px] font-semibold text-white"
                  >
                    OK
                  </button>
                </div>
              </>
            )}

            {activeSheet.type === "task" && (
              <>
                <div className="mb-4 text-center text-[17px] font-semibold">
                  {activeSheet.payload ? "Edit task" : "New task"}
                </div>
                <input
                  autoFocus
                  value={sheetInput}
                  onChange={(e) => setSheetInput(e.target.value)}
                  placeholder="Enter a task..."
                  className="mb-3 w-full rounded-[14px] border border-[var(--app-border)] bg-[var(--app-bg)] px-3.5 py-3 text-[15px] outline-none focus:border-indigo-500 focus:bg-[var(--app-surface)]"
                />
                <button
                  type="button"
                  onClick={() => setActiveSheet({ type: "reminder" })}
                  className="mb-3.5 flex w-full items-center justify-between gap-3 rounded-[16px] border border-[var(--app-border)] bg-[var(--app-bg)] px-4 py-3 text-left transition hover:border-indigo-300 dark:hover:border-indigo-500/40"
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
                      <Bell size={17} />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[11px] font-bold uppercase tracking-wider text-[var(--app-muted)]">
                        Reminder
                      </span>
                      <span className="block truncate text-sm font-semibold text-[var(--app-text)]">
                        {reminderDate || reminderTime
                          ? formatReminderLabel(reminderDate, reminderTime)
                          : "Set date & time"}
                      </span>
                    </span>
                  </span>
                  <ChevronRight size={18} className="shrink-0 text-[var(--app-muted)]" />
                </button>
                <div className="flex gap-2.5">
                  <button
                    type="button"
                    onClick={() => setActiveSheet(null)}
                    className="h-11 flex-1 rounded-[22px] bg-slate-100 text-[15px] font-semibold dark:bg-white/[0.06]"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const text = sheetInput.trim();
                      if (!text) return;
                      const hasReminder = Boolean(reminderDate || reminderTime);
                      const due = hasReminder
                        ? formatReminderLabel(
                            reminderDate || toDateInputValue(new Date()),
                            reminderTime || "09:00",
                          )
                        : "";
                      setState((prev) => {
                        if (activeSheet.payload) {
                          return {
                            ...prev,
                            tasks: prev.tasks.map((t) =>
                              t.id === activeSheet.payload.id
                                ? {
                                    ...t,
                                    text,
                                    due,
                                    remindDate: reminderDate,
                                    remindTime: reminderTime,
                                  }
                                : t,
                            ),
                          };
                        }
                        return {
                          ...prev,
                          tasks: [
                            {
                              id: `t_${Date.now()}`,
                              text,
                              due,
                              remindDate: reminderDate,
                              remindTime: reminderTime,
                              completed: false,
                              createdAt: Date.now(),
                            },
                            ...prev.tasks,
                          ],
                        };
                      });
                      setActiveSheet(null);
                    }}
                    className="h-11 flex-1 rounded-[22px] bg-indigo-600 text-[15px] font-semibold text-white transition hover:bg-indigo-700"
                  >
                    Done
                  </button>
                </div>
              </>
            )}

            {activeSheet.type === "reminder" && (
              <>
                <div className="mb-4 text-center text-[17px] font-semibold">Set reminder</div>

                <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[var(--app-muted)]">
                  Date
                </p>
                <div className="mb-3 flex flex-wrap gap-2">
                  {[
                    ["Today", toDateInputValue(new Date())],
                    [
                      "Tomorrow",
                      (() => {
                        const date = new Date();
                        date.setDate(date.getDate() + 1);
                        return toDateInputValue(date);
                      })(),
                    ],
                  ].map(([label, value]) => {
                    const selected = reminderDate === value;
                    return (
                      <button
                        key={label}
                        type="button"
                        onClick={() => selectReminderDate(value)}
                        className={`rounded-full px-4 py-2 text-[13px] font-semibold transition ${
                          selected
                            ? "bg-indigo-600 text-white shadow-sm"
                            : "bg-slate-100 text-[var(--app-muted)] hover:text-[var(--app-text)] dark:bg-white/[0.06]"
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>

                <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-bg)] px-4 py-3 focus-within:border-indigo-400">
                    <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--app-muted)]">
                      <CalendarDays size={14} /> Pick date
                    </span>
                    <input
                      type="date"
                      value={reminderDate}
                      onChange={(e) => selectReminderDate(e.target.value)}
                      className="mt-1.5 w-full border-0 bg-transparent p-0 text-[15px] font-bold text-[var(--app-text)] outline-none ring-0 focus:outline-none focus:ring-0 [color-scheme:light] dark:[color-scheme:dark]"
                    />
                  </label>
                  <label className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-bg)] px-4 py-3 focus-within:border-indigo-400">
                    <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--app-muted)]">
                      <Clock size={14} /> Pick time
                    </span>
                    <input
                      type="time"
                      value={reminderTime}
                      onChange={(e) => selectReminderTime(e.target.value)}
                      className="mt-1.5 w-full border-0 bg-transparent p-0 text-[15px] font-bold text-[var(--app-text)] outline-none ring-0 focus:outline-none focus:ring-0 [color-scheme:light] dark:[color-scheme:dark]"
                    />
                  </label>
                </div>

                <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[var(--app-muted)]">
                  Quick time
                </p>
                <div className="mb-4 flex flex-wrap gap-2">
                  {[
                    ["09:00", "Morning"],
                    ["12:00", "Noon"],
                    ["18:00", "Evening"],
                    ["21:00", "Night"],
                  ].map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => selectReminderTime(value)}
                      className={`rounded-full px-3.5 py-2 text-[12.5px] font-semibold transition ${
                        reminderTime === value
                          ? "bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300"
                          : "bg-slate-100 text-[var(--app-muted)] hover:text-[var(--app-text)] dark:bg-white/[0.06]"
                      }`}
                    >
                      {label} · {formatReminderTime(value)}
                    </button>
                  ))}
                </div>

                <div className="mb-4 rounded-2xl bg-indigo-50 px-4 py-3 text-sm font-semibold text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-200">
                  {reminderDate || reminderTime
                    ? formatReminderLabel(
                        reminderDate || toDateInputValue(new Date()),
                        reminderTime || "09:00",
                      )
                    : "Choose a date and time for your reminder."}
                </div>

                <div className="flex gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      clearReminder();
                      setActiveSheet({ type: "task" });
                    }}
                    className="h-11 rounded-[22px] bg-slate-100 px-4 text-[14px] font-semibold text-[var(--app-muted)] dark:bg-white/[0.06]"
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveSheet({ type: "task" })}
                    className="h-11 flex-1 rounded-[22px] bg-slate-100 text-[15px] font-semibold dark:bg-white/[0.06]"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const date = reminderDate || (reminderTime ? toDateInputValue(new Date()) : "");
                      const time = reminderTime || (reminderDate ? "09:00" : "");
                      setReminderDate(date);
                      setReminderTime(time);
                      setActiveSheet({ type: "task" });
                    }}
                    className="h-11 flex-1 rounded-[22px] bg-indigo-600 text-[15px] font-semibold text-white transition hover:bg-indigo-700"
                  >
                    Set
                  </button>
                </div>
              </>
            )}

            {activeSheet.type === "editorFolder" && (
              <>
                <div className="mb-3 text-center text-[17px] font-semibold">Move to folder</div>
                {selectableFolders.map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => {
                      setDraftFolder(f);
                      setActiveSheet(null);
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-2 py-3 text-[15.5px] active:bg-slate-100 dark:bg-white/[0.06]"
                  >
                    <span>{f}</span>
                    {f === draftFolder && <Check size={18} className="text-indigo-600 dark:text-indigo-400" />}
                  </button>
                ))}
              </>
            )}

            {activeSheet.type === "bulkMove" && (
              <>
                <div className="mb-3 text-center text-[17px] font-semibold">
                  Move {selectedIds.length} note(s)
                </div>
                {selectableFolders.map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => {
                      setState((prev) => ({
                        ...prev,
                        notes: prev.notes.map((n) =>
                          selectedIds.includes(n.id) ? { ...n, folder: f } : n,
                        ),
                      }));
                      setActiveSheet(null);
                      exitMultiSelect();
                      showToast(`Moved to ${f}`);
                    }}
                    className="w-full rounded-xl px-2 py-3 text-left text-[15.5px] active:bg-slate-100 dark:bg-white/[0.06]"
                  >
                    {f}
                  </button>
                ))}
              </>
            )}

            {activeSheet.type === "editorMore" && (
              <>
                <div className="mb-3 text-center text-[17px] font-semibold">Note options</div>
                <button
                  type="button"
                  onClick={() => {
                    const txt = `${draftTitle}\n\n${stripHtml(
                      editorBodyRef.current?.innerHTML || "",
                    )}`;
                    navigator.clipboard
                      ?.writeText(txt)
                      .then(() => showToast("Copied to clipboard"));
                    setActiveSheet(null);
                  }}
                  className="w-full rounded-xl px-2 py-3 text-left text-[15.5px] active:bg-slate-100 dark:bg-white/[0.06]"
                >
                  Copy text
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const txt = `${draftTitle}\n\n${stripHtml(
                      editorBodyRef.current?.innerHTML || "",
                    )}`;
                    const blob = new Blob([txt], { type: "text/plain" });
                    const a = document.createElement("a");
                    a.href = URL.createObjectURL(blob);
                    a.download = `${draftTitle.trim() || "note"}.txt`;
                    a.click();
                    setActiveSheet(null);
                  }}
                  className="w-full rounded-xl px-2 py-3 text-left text-[15.5px] active:bg-slate-100 dark:bg-white/[0.06]"
                >
                  Export as .txt
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSheet({ type: "editorFolder" })}
                  className="w-full rounded-xl px-2 py-3 text-left text-[15.5px] active:bg-slate-100 dark:bg-white/[0.06]"
                >
                  Move to folder
                </button>
                {editingNoteId && (
                  <button
                    type="button"
                    onClick={() => {
                      setState((prev) => ({
                        ...prev,
                        notes: prev.notes.filter((n) => n.id !== editingNoteId),
                      }));
                      setActiveSheet(null);
                      setEditorOpen(false);
                      showToast("Note deleted");
                    }}
                    className="w-full rounded-xl px-2 py-3 text-left text-[15.5px] text-rose-600 dark:text-rose-400 active:bg-slate-100 dark:bg-white/[0.06]"
                  >
                    Delete note
                  </button>
                )}
              </>
            )}

            {activeSheet.type === "homeMore" && (
              <>
                <div className="mb-3 text-center text-[17px] font-semibold">Settings</div>
                <button
                  type="button"
                  onClick={openNewFolderSheet}
                  className="w-full rounded-xl px-2 py-3 text-left text-[15.5px] active:bg-slate-100 dark:bg-white/[0.06]"
                >
                  Create new folder
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setState((prev) => ({
                      ...prev,
                      view: prev.view === "grid" ? "list" : "grid",
                    }));
                    setActiveSheet(null);
                  }}
                  className="w-full rounded-xl px-2 py-3 text-left text-[15.5px] active:bg-slate-100 dark:bg-white/[0.06]"
                >
                  Switch to {state.view === "grid" ? "list" : "grid"} view
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setState((prev) => ({
                      ...prev,
                      tasks: prev.tasks.filter((t) => !t.completed),
                    }));
                    setActiveSheet(null);
                    showToast("Completed tasks cleared");
                  }}
                  className="w-full rounded-xl px-2 py-3 text-left text-[15.5px] text-rose-600 dark:text-rose-400 active:bg-slate-100 dark:bg-white/[0.06]"
                >
                  Clear completed tasks
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="pointer-events-none absolute bottom-[92px] left-1/2 z-[90] -translate-x-1/2 whitespace-nowrap rounded-[20px] bg-slate-900/95 dark:bg-slate-100 dark:text-slate-900 px-4 py-2 text-[13.5px] font-medium text-white">
          {toast}
        </div>
      )}
    </div>
  );
}
