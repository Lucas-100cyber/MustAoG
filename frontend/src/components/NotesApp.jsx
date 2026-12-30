import { useEffect, useRef, useState } from "react";
import {
  Check,
  CheckCircle2,
  ChevronLeft,
  Clock3,
  FileText,
  Folder,
  Image as ImageIcon,
  LayoutGrid,
  List,
  MoreVertical,
  Palette,
  PenTool,
  Pin,
  Plus,
  Redo2,
  Search,
  Trash2,
  Type,
  Undo2,
  X,
} from "lucide-react";

const THEMES = [
  ["white", "#ffffff", "Classic"],
  ["cream", "#fff8e8", "Warm"],
  ["peach", "#fff1ed", "Peach"],
  ["mint", "#eef8f1", "Mint"],
  ["sky", "#edf5ff", "Sky"],
  ["lavender", "#f4f0ff", "Lavender"],
  ["sand", "#f5f2eb", "Paper"],
];

function themeBackground(id) {
  return THEMES.find(([themeId]) => themeId === id)?.[1] || "#ffffff";
}

function formatDate(timestamp) {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return "";
  if (date.toDateString() === new Date().toDateString()) {
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }
  return date.toLocaleDateString([], { month: "short", day: "numeric" });
}

function plainText(html) {
  if (typeof document === "undefined") return html || "";
  const element = document.createElement("div");
  element.innerHTML = html || "";
  return element.textContent || element.innerText || "";
}

export default function NotesApp({ storageKey = "xiaomi_notes_clone_v1", className = "" }) {
  const [state, setState] = useState(() => {
    const fallback = {
      tab: "notes",
      view: "grid",
      activeFolder: "All",
      search: "",
      folders: ["All", "Personal", "Work", "Ideas"],
      notes: [],
      tasks: [],
    };
    try {
      const saved = localStorage.getItem(storageKey);
      return saved ? { ...fallback, ...JSON.parse(saved) } : fallback;
    } catch {
      return fallback;
    }
  });
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [checklist, setChecklist] = useState([]);
  const [images, setImages] = useState([]);
  const [theme, setTheme] = useState("white");
  const [folder, setFolder] = useState("Personal");
  const [pinned, setPinned] = useState(false);
  const [updatedAt, setUpdatedAt] = useState(Date.now());
  const [formatOpen, setFormatOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  const [multiSelect, setMultiSelect] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [sheet, setSheet] = useState(null);
  const [sheetText, setSheetText] = useState("");
  const [sheetDue, setSheetDue] = useState("");
  const [drawOpen, setDrawOpen] = useState(false);
  const [brushColor, setBrushColor] = useState("#1a1a1a");
  const [brushSize, setBrushSize] = useState(3.5);
  const [toast, setToast] = useState("");

  const titleRef = useRef(null);
  const bodyRef = useRef(null);
  const fileRef = useRef(null);
  const canvasRef = useRef(null);
  const drawingRef = useRef(false);
  const toastTimerRef = useRef(null);
  const pressTimerRef = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
    } catch {
      setToast("Storage is unavailable");
    }
  }, [state, storageKey]);

  useEffect(() => {
    if (!titleRef.current) return;
    titleRef.current.style.height = "auto";
    titleRef.current.style.height = `${titleRef.current.scrollHeight}px`;
  }, [title, editorOpen]);

  useEffect(() => {
    if (!drawOpen || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const rect = canvas.parentElement?.getBoundingClientRect();
    if (!rect) return;
    canvas.width = rect.width;
    canvas.height = rect.height;
    const context = canvas.getContext("2d");
    context.fillStyle = "#fffdf8";
    context.fillRect(0, 0, canvas.width, canvas.height);
  }, [drawOpen]);

  const showToast = (message) => {
    setToast(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(""), 2000);
  };

  const query = state.search.trim().toLowerCase();
  const filteredNotes = state.notes
    .filter((note) => state.activeFolder === "All" || note.folder === state.activeFolder)
    .filter((note) =>
      !query
        ? true
        : `${note.title} ${plainText(note.body)} ${(note.checklist || []).map((item) => item.text).join(" ")}`
            .toLowerCase()
            .includes(query),
    )
    .sort((left, right) => {
      if (left.pinned !== right.pinned) return left.pinned ? -1 : 1;
      return right.updatedAt - left.updatedAt;
    });
  const filteredTasks = state.tasks.filter(
    (task) => !query || task.text.toLowerCase().includes(query),
  );
  const activeTasks = filteredTasks.filter((task) => !task.completed);
  const doneTasks = filteredTasks.filter((task) => task.completed);
  const charCount = title.length + plainText(body).length;
  const selectableFolders = state.folders.filter((item) => item !== "All");

  const openEditor = (note = null) => {
    setEditingId(note?.id || null);
    setTitle(note?.title || "");
    setBody(note?.body || "");
    setChecklist((note?.checklist || []).map((item) => ({ ...item })));
    setImages([...(note?.images || [])]);
    setTheme(note?.theme || "white");
    setFolder(
      note?.folder ||
        (state.activeFolder === "All" ? "Personal" : state.activeFolder),
    );
    setPinned(Boolean(note?.pinned));
    setUpdatedAt(note?.updatedAt || Date.now());
    setFormatOpen(false);
    setThemeOpen(false);
    setEditorOpen(true);
    setTimeout(() => {
      if (bodyRef.current) bodyRef.current.innerHTML = note?.body || "";
      if (!note) titleRef.current?.focus();
    }, 30);
  };

  const saveEditor = () => {
    const cleanTitle = title.trim();
    const cleanBody = bodyRef.current?.innerHTML?.trim() || body.trim();
    const cleanChecklist = checklist.filter((item) => item.text.trim());
    if (
      cleanTitle ||
      plainText(cleanBody).trim() ||
      cleanChecklist.length ||
      images.length
    ) {
      setState((current) => {
        const note = {
          id: editingId || `n_${Date.now()}`,
          title: cleanTitle,
          body: cleanBody,
          checklist: cleanChecklist,
          images,
          theme,
          folder,
          pinned,
          updatedAt: Date.now(),
        };
        return {
          ...current,
          notes: editingId
            ? current.notes.map((item) => (item.id === editingId ? note : item))
            : [note, ...current.notes],
        };
      });
    }
    setEditorOpen(false);
  };

  const execFormat = (command, value = null) => {
    bodyRef.current?.focus();
    document.execCommand(command, false, value);
    setBody(bodyRef.current?.innerHTML || "");
  };

  const openTaskSheet = (task = null) => {
    setSheetText(task?.text || "");
    setSheetDue(task?.due || "");
    setSheet({ type: "task", payload: task });
  };

  const canvasPosition = (event) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };

  const startDraw = (event) => {
    drawingRef.current = true;
    const context = canvasRef.current.getContext("2d");
    const point = canvasPosition(event);
    context.beginPath();
    context.moveTo(point.x, point.y);
  };

  const moveDraw = (event) => {
    if (!drawingRef.current) return;
    const context = canvasRef.current.getContext("2d");
    const point = canvasPosition(event);
    context.strokeStyle = brushColor;
    context.lineWidth = brushSize;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.lineTo(point.x, point.y);
    context.stroke();
  };

  const clearDrawing = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    context.fillStyle = "#fffdf8";
    context.fillRect(0, 0, canvas.width, canvas.height);
  };

  const saveDrawing = () => {
    if (!canvasRef.current) return;
    setImages((current) => [...current, canvasRef.current.toDataURL("image/png")]);
    setDrawOpen(false);
  };

  return (
    <div className={`relative mx-auto flex h-full min-h-[600px] w-full max-w-[440px] flex-col overflow-hidden bg-[#f7f7f7] text-[#1a1a1a] shadow-[0_0_40px_rgba(0,0,0,.08)] sm:h-[min(900px,calc(100vh-32px))] sm:rounded-[32px] sm:border-[6px] sm:border-[#1f1f21] ${className}`}>
      <section className={`absolute inset-0 flex flex-col bg-[#f7f7f7] transition-all duration-300 ${editorOpen ? "-translate-x-1/4 opacity-40 pointer-events-none" : "translate-x-0 opacity-100"}`}>
        {!multiSelect ? (
          <header className="z-10 shrink-0 bg-[#f7f7f7] px-5 pb-2 pt-[18px]">
            <div className="mb-3.5 flex items-center justify-between">
              <h1 className="text-[30px] font-medium tracking-tight">{state.tab === "notes" ? "Notes" : "Tasks"}</h1>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setState((current) => ({ ...current, view: current.view === "grid" ? "list" : "grid" }))}
                  className="flex h-[38px] w-[38px] items-center justify-center rounded-full active:bg-black/5"
                >
                  {state.view === "grid" ? <List size={21} /> : <LayoutGrid size={21} />}
                </button>
                <button
                  type="button"
                  onClick={() => setSheet({ type: "homeMore" })}
                  className="flex h-[38px] w-[38px] items-center justify-center rounded-full active:bg-black/5"
                >
                  <MoreVertical size={21} />
                </button>
              </div>
            </div>

            <div className="mb-3.5 flex items-center gap-6 pl-0.5">
              {["notes", "tasks"].map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    setMultiSelect(false);
                    setSelectedIds([]);
                    setState((current) => ({ ...current, tab, search: "" }));
                  }}
                  className={`relative pb-2 pt-1 text-[16px] capitalize ${state.tab === tab ? "font-semibold text-[#1a1a1a]" : "font-medium text-[#8e8e93]"}`}
                >
                  {tab}
                  {state.tab === tab && (
                    <span className="absolute bottom-0 left-1/2 h-[3px] w-5 -translate-x-1/2 rounded-sm bg-[#ff9500]" />
                  )}
                </button>
              ))}
            </div>

            <div className="flex h-[42px] items-center gap-2 rounded-3xl bg-[#ededed] px-3.5">
              <Search size={18} className="shrink-0 text-[#8e8e93]" />
              <input
                value={state.search}
                onChange={(event) => setState((current) => ({ ...current, search: event.target.value }))}
                placeholder={state.tab === "notes" ? "Search notes" : "Search tasks"}
                className="w-full bg-transparent text-[15px] outline-none placeholder:text-[#8e8e93]"
              />
              {state.search && (
                <button type="button" onClick={() => setState((current) => ({ ...current, search: "" }))} className="flex h-[18px] w-[18px] items-center justify-center rounded-full bg-[#d1d1d6] text-white">
                  <X size={12} />
                </button>
              )}
            </div>
          </header>
        ) : (
          <div className="flex shrink-0 items-center justify-between border-b border-[#ececec] bg-[#f7f7f7] px-4 py-3.5">
            <button type="button" onClick={() => { setMultiSelect(false); setSelectedIds([]); }} className="flex h-[38px] w-[38px] items-center justify-center rounded-full">
              <X size={22} />
            </button>
            <span className="text-[18px] font-semibold">{selectedIds.length} selected</span>
            <button type="button" onClick={() => setSelectedIds(filteredNotes.map((note) => note.id))} className="px-3 py-1.5 text-[15px] font-semibold text-[#ff8f00]">Select all</button>
          </div>
        )}

        {state.tab === "notes" && (
          <div className="flex shrink-0 items-center gap-2 overflow-x-auto px-5 pt-3 pb-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {state.folders.map((name) => {
              const count =
                name === "All"
                  ? state.notes.length
                  : state.notes.filter((note) => note.folder === name).length;
              const active = state.activeFolder === name;
              return (
                <button
                  key={name}
                  type="button"
                  onClick={() => setState((current) => ({ ...current, activeFolder: name }))}
                  className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[18px] px-3.5 py-[7px] text-[13.5px] ${active ? "bg-[#ffecd6] font-semibold text-[#ff8f00]" : "bg-[#efefef] font-medium text-[#555]"}`}
                >
                  {name}
                  <span className="text-[12px] opacity-70">{count}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setSheetText("");
                setSheet({ type: "newFolder" });
              }}
              className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[18px] bg-[#efefef] text-[#666]"
              aria-label="New folder"
            >
              <Plus size={16} />
            </button>
          </div>
        )}

        <main className="flex-1 overflow-y-auto px-4 pt-2 pb-[104px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {state.tab === "notes" ? (
            filteredNotes.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-[72px] text-center text-[#8e8e93]">
                <FileText size={60} strokeWidth={1.2} className="mb-3.5 text-[#d1d1d6]" />
                <p className="text-[15px]">{query ? "No matching notes" : "No notes yet"}</p>
              </div>
            ) : (
              <div className={state.view === "grid" ? "grid grid-cols-2 items-start gap-2.5" : "flex flex-col gap-2.5"}>
                {filteredNotes.map((note) => {
                  const selected = selectedIds.includes(note.id);
                  const bodyText = plainText(note.body).trim();
                  return (
                    <article
                      key={note.id}
                      style={{ backgroundColor: themeBackground(note.theme) }}
                      onPointerDown={() => {
                        pressTimerRef.current = setTimeout(() => {
                          if (!multiSelect) {
                            setMultiSelect(true);
                            setSelectedIds([note.id]);
                          }
                        }, 480);
                      }}
                      onPointerUp={() => clearTimeout(pressTimerRef.current)}
                      onPointerLeave={() => clearTimeout(pressTimerRef.current)}
                      onClick={() => (multiSelect ? setSelectedIds((ids) => ids.includes(note.id) ? ids.filter((id) => id !== note.id) : [...ids, note.id]) : openEditor(note))}
                      className={`relative cursor-pointer select-none break-words rounded-[18px] border-[1.5px] p-[15px] pb-[13px] shadow-[0_2px_10px_rgba(0,0,0,.03)] transition active:scale-[0.98] ${selected ? "border-[#ff9500] !bg-[#fffaf2]" : "border-transparent"}`}
                    >
                      {multiSelect && (
                        <span className={`absolute right-3 top-3 flex h-[22px] w-[22px] items-center justify-center rounded-full border-2 ${selected ? "border-[#ff9500] bg-[#ff9500] text-white" : "border-[#c7c7cc] bg-white"}`}>
                          {selected && <Check size={13} strokeWidth={3.2} />}
                        </span>
                      )}
                      {(note.title || note.pinned) && (
                        <div className="mb-1 flex items-start justify-between gap-1.5">
                          <div className="line-clamp-2 text-[16px] font-semibold leading-[1.3]">{note.title || "Untitled"}</div>
                          {note.pinned && !multiSelect && <Pin size={14} className="mt-0.5 shrink-0 fill-[#ff9500] text-[#ff9500]" />}
                        </div>
                      )}
                      {note.images?.length > 0 && (
                        <img src={note.images[0]} alt="" className="mb-2 h-[92px] w-full rounded-[10px] object-cover" />
                      )}
                      {bodyText && (
                        <div className={`mb-2.5 whitespace-pre-wrap text-[14px] leading-[1.45] text-[#66666b] ${state.view === "grid" ? "line-clamp-5" : "line-clamp-2"}`}>
                          {bodyText}
                        </div>
                      )}
                      {note.checklist?.length > 0 && (
                        <div className="mb-2.5 flex flex-col gap-1">
                          {note.checklist.slice(0, 4).map((item) => (
                            <div key={item.id} className={`flex items-center gap-1.5 text-[13px] ${item.done ? "line-through text-[#b3b3b8]" : "text-[#5a5a5e]"}`}>
                              <span className={`flex h-[13px] w-[13px] shrink-0 items-center justify-center rounded-full border-[1.5px] ${item.done ? "border-[#ff9500] bg-[#ff9500] text-white" : "border-[#c7c7cc]"}`}>
                                {item.done && <Check size={8} strokeWidth={4} />}
                              </span>
                              <span className="truncate">{item.text || "Item"}</span>
                            </div>
                          ))}
                        </div>
                      )}
                      <div className="flex items-center justify-between text-[11.5px] text-[#8e8e93]">
                        <span>{formatDate(note.updatedAt)}</span>
                        {state.activeFolder === "All" && note.folder && (
                          <span className="max-w-[90px] truncate rounded-lg bg-black/5 px-1.5 py-0.5 text-[11px] text-[#666]">{note.folder}</span>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )
          ) : (
            <div>
              {[
                { label: `To do (${activeTasks.length})`, list: activeTasks },
                { label: `Completed (${doneTasks.length})`, list: doneTasks },
              ].map((group) =>
                group.list.length > 0 ? (
                  <div key={group.label}>
                    <div className="mx-1 mb-2 mt-3 text-[12px] font-semibold uppercase tracking-wide text-[#8e8e93]">{group.label}</div>
                    <div className="flex flex-col gap-2.5">
                      {group.list.map((task) => (
                        <div key={task.id} className={`flex items-start gap-3 rounded-[18px] bg-white px-4 py-[15px] shadow-[0_2px_10px_rgba(0,0,0,.03)] ${task.completed ? "opacity-60" : ""}`}>
                          <button
                            type="button"
                            onClick={() =>
                              setState((current) => ({
                                ...current,
                                tasks: current.tasks.map((item) =>
                                  item.id === task.id ? { ...item, completed: !item.completed } : item,
                                ),
                              }))
                            }
                            className={`mt-0.5 flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border-2 ${task.completed ? "border-[#ff9500] bg-[#ff9500] text-white" : "border-[#c7c7cc]"}`}
                          >
                            {task.completed && <Check size={12} strokeWidth={3.2} />}
                          </button>
                          <button type="button" onClick={() => openTaskSheet(task)} className="min-w-0 flex-1 text-left">
                            <div className={`break-words text-[15.5px] leading-snug ${task.completed ? "line-through text-[#8e8e93]" : "text-[#1a1a1a]"}`}>{task.text}</div>
                            {task.due && (
                              <div className="mt-1.5 flex items-center gap-1 text-[12px] text-[#ff8f00]">
                                <Clock3 size={12} /> {task.due}
                              </div>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => setState((current) => ({ ...current, tasks: current.tasks.filter((item) => item.id !== task.id) }))}
                            className="p-0.5 text-[#c7c7cc]"
                            aria-label="Delete task"
                          >
                            <X size={18} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null,
              )}
            </div>
          )}
        </main>

        {!multiSelect && (
          <button
            type="button"
            onClick={() => (state.tab === "notes" ? openEditor(null) : openTaskSheet(null))}
            className="absolute bottom-7 right-[22px] z-20 flex h-[58px] w-[58px] items-center justify-center rounded-full bg-gradient-to-br from-[#ffc107] to-[#ff9800] text-white shadow-[0_6px_18px_rgba(255,160,0,.35)] active:scale-90"
            aria-label="Create"
          >
            <Plus size={28} strokeWidth={2.3} />
          </button>
        )}

        {multiSelect && (
          <div className="absolute inset-x-0 bottom-0 z-20 flex items-center justify-around border-t border-[#ececec] bg-white px-3 pb-3.5 pt-2.5 shadow-[0_-2px_16px_rgba(0,0,0,.06)]">
            <button
              type="button"
              onClick={() => {
                setState((current) => ({
                  ...current,
                  notes: current.notes.map((note) =>
                    selectedIds.includes(note.id) ? { ...note, pinned: !note.pinned } : note,
                  ),
                }));
                setMultiSelect(false);
                setSelectedIds([]);
                showToast("Pin status updated");
              }}
              className="flex flex-col items-center gap-1 px-3 py-1 text-[11px]"
            >
              <Pin size={21} /> Pin
            </button>
            <button type="button" onClick={() => setSheet({ type: "bulkMove" })} className="flex flex-col items-center gap-1 px-3 py-1 text-[11px]">
              <Folder size={21} /> Move
            </button>
            <button
              type="button"
              onClick={() => {
                setState((current) => ({
                  ...current,
                  notes: current.notes.filter((note) => !selectedIds.includes(note.id)),
                }));
                setMultiSelect(false);
                setSelectedIds([]);
                showToast("Notes deleted");
              }}
              className="flex flex-col items-center gap-1 px-3 py-1 text-[11px] text-[#ff3b30]"
            >
              <Trash2 size={21} /> Delete
            </button>
          </div>
        )}
      </section>

      <section
        style={{ backgroundColor: themeBackground(theme) }}
        className={`absolute inset-0 z-40 flex flex-col transition-all duration-300 ${editorOpen ? "translate-x-0 opacity-100" : "pointer-events-none translate-x-full opacity-0"}`}
      >
        <header className="flex shrink-0 items-center justify-between px-2.5 py-3">
          <button type="button" onClick={saveEditor} className="flex h-[38px] w-[38px] items-center justify-center rounded-full" aria-label="Back">
            <ChevronLeft size={24} />
          </button>
          <div className="flex items-center">
            <button type="button" onClick={() => document.execCommand("undo")} className="flex h-[38px] w-[38px] items-center justify-center rounded-full" title="Undo">
              <Undo2 size={20} />
            </button>
            <button type="button" onClick={() => document.execCommand("redo")} className="flex h-[38px] w-[38px] items-center justify-center rounded-full" title="Redo">
              <Redo2 size={20} />
            </button>
            <button
              type="button"
              onClick={() => setPinned((current) => !current)}
              className={`flex h-[38px] w-[38px] items-center justify-center rounded-full ${pinned ? "text-[#ff9500]" : ""}`}
              title="Pin note"
            >
              <Pin size={20} className={pinned ? "fill-[#ff9500]" : ""} />
            </button>
            <button type="button" onClick={() => setSheet({ type: "editorMore" })} className="flex h-[38px] w-[38px] items-center justify-center rounded-full" title="More">
              <MoreVertical size={20} />
            </button>
            <button type="button" onClick={saveEditor} className="rounded-2xl px-3 py-1.5 text-[16px] font-semibold text-[#ff8f00]">Done</button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto px-[22px] pb-6 pt-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <textarea
            ref={titleRef}
            rows={1}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Title"
            className="mb-2 w-full resize-none overflow-hidden bg-transparent text-[24px] font-semibold leading-[1.3] outline-none placeholder:text-[#c2c2c7]"
          />
          <div className="mb-4 flex flex-wrap items-center gap-2.5 text-[12.5px] text-[#8e8e93]">
            <span>{editingId ? formatDate(updatedAt) : "Just now"}</span>
            <span>{charCount} character{charCount === 1 ? "" : "s"}</span>
            <button type="button" onClick={() => setSheet({ type: "editorFolder" })} className="inline-flex items-center gap-1 rounded-xl bg-black/5 px-2.5 py-0.5 font-medium text-[#555]">
              {folder} <span>▾</span>
            </button>
          </div>
          <div
            ref={bodyRef}
            contentEditable
            suppressContentEditableWarning
            onInput={(event) => setBody(event.currentTarget.innerHTML)}
            data-placeholder="Start writing..."
            className="min-h-[200px] w-full break-words bg-transparent text-[16.5px] leading-[1.65] text-[#2b2b2e] outline-none empty:before:text-[#c2c2c7] empty:before:content-[attr(data-placeholder)]"
          />

          {checklist.length > 0 && (
            <div className="mt-3 flex flex-col gap-2">
              {checklist.map((item) => (
                <div key={item.id} className="flex items-start gap-2.5 py-1">
                  <button
                    type="button"
                    onClick={() => setChecklist((current) => current.map((entry) => entry.id === item.id ? { ...entry, done: !entry.done } : entry))}
                    className={`mt-[3px] flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-[1.8px] ${item.done ? "border-[#ff9500] bg-[#ff9500] text-white" : "border-[#c7c7cc]"}`}
                  >
                    {item.done && <Check size={11} strokeWidth={3.4} />}
                  </button>
                  <input
                    value={item.text}
                    onChange={(event) => setChecklist((current) => current.map((entry) => entry.id === item.id ? { ...entry, text: event.target.value } : entry))}
                    placeholder="To-do item"
                    className={`flex-1 bg-transparent text-[16px] outline-none ${item.done ? "line-through text-[#b3b3b8]" : "text-[#1a1a1a]"}`}
                  />
                  <button type="button" onClick={() => setChecklist((current) => current.filter((entry) => entry.id !== item.id))} className="px-1 text-lg text-[#c7c7cc]">&times;</button>
                </div>
              ))}
              <button type="button" onClick={() => setChecklist((current) => [...current, { id: `c_${Date.now()}`, text: "", done: false }])} className="self-start py-1.5 text-[14px] font-medium text-[#ff8f00]">+ Add item</button>
            </div>
          )}

          {images.length > 0 && (
            <div className="mt-3.5 flex flex-col gap-2.5">
              {images.map((src, index) => (
                <div key={index} className="relative overflow-hidden rounded-[14px] bg-[#f2f2f2]">
                  <img src={src} alt="Attachment" className="block max-h-[360px] w-full object-cover" />
                  <button type="button" onClick={() => setImages((current) => current.filter((_, imageIndex) => imageIndex !== index))} className="absolute right-2 top-2 flex h-[26px] w-[26px] items-center justify-center rounded-full bg-black/55 text-white">
                    <X size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {formatOpen && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/[0.06] px-4 py-2.5">
            {[
              ["B", "bold", null],
              ["I", "italic", null],
              ["U", "underline", null],
              ["S", "strikeThrough", null],
              ["H", "formatBlock", "H2"],
              ["• List", "insertUnorderedList", null],
              ["“ ”", "formatBlock", "BLOCKQUOTE"],
            ].map(([label, command, value]) => (
              <button key={label} type="button" onClick={() => execFormat(command, value)} className="rounded-[10px] border border-black/[0.08] bg-white/70 px-3 py-1.5 text-[14px] font-medium">{label}</button>
            ))}
          </div>
        )}

        {themeOpen && (
          <div className="flex gap-3 overflow-x-auto border-t border-black/[0.06] px-4 py-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {THEMES.map(([id, background, name]) => (
              <button
                key={id}
                type="button"
                title={name}
                onClick={() => setTheme(id)}
                style={{ backgroundColor: background }}
                className={`h-[42px] w-[42px] shrink-0 rounded-xl border-2 ${theme === id ? "scale-110 border-[#ff9500]" : "border-black/10"}`}
              />
            ))}
          </div>
        )}

        <div className="flex shrink-0 items-center justify-around border-t border-black/[0.06] px-2.5 py-2">
          <button type="button" onClick={() => setChecklist((current) => [...current, { id: `c_${Date.now()}`, text: "", done: false }])} className="flex h-10 w-10 items-center justify-center rounded-xl text-[#3a3a3c]" title="Checklist"><CheckCircle2 size={21} /></button>
          <button type="button" onClick={() => { setThemeOpen(false); setFormatOpen((open) => !open); }} className={`flex h-10 w-10 items-center justify-center rounded-xl ${formatOpen ? "bg-[#ff9500]/15 text-[#ff8f00]" : "text-[#3a3a3c]"}`} title="Format text"><Type size={21} /></button>
          <button type="button" onClick={() => fileRef.current?.click()} className="flex h-10 w-10 items-center justify-center rounded-xl text-[#3a3a3c]" title="Add image"><ImageIcon size={21} /></button>
          <button type="button" onClick={() => setDrawOpen(true)} className="flex h-10 w-10 items-center justify-center rounded-xl text-[#3a3a3c]" title="Doodle"><PenTool size={21} /></button>
          <button type="button" onClick={() => { setFormatOpen(false); setThemeOpen((open) => !open); }} className={`flex h-10 w-10 items-center justify-center rounded-xl ${themeOpen ? "bg-[#ff9500]/15 text-[#ff8f00]" : "text-[#3a3a3c]"}`} title="Paper theme"><Palette size={21} /></button>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = (loadEvent) => setImages((current) => [...current, loadEvent.target.result]);
            reader.readAsDataURL(file);
            event.target.value = "";
          }}
        />
      </section>

