import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Brain,
  Check,
  CheckCircle2,
  ChevronRight,
  Flame,
  Heart,
  Lightbulb,
  MessageCircle,
  Play,
  RotateCw,
  Send,
  Sparkles,
  Star,
  Timer,
  Trophy,
  Zap,
} from "lucide-react";
import Header from "../components/Header.jsx";
import Navibar from "../components/Navibar.jsx";
import PageHeading from "../components/PageHeading.jsx";
import SectionHeading from "../components/SectionHeading.jsx";
import useDailyDevotionUnread from "../hooks/useDailyDevotionUnread.js";
import useAuth from "../context/useAuth.js";
import BibleQuizGame from "../components/BibleQuizGame.jsx";
import RapidRecognitionGame from "../components/RapidRecognitionGame.jsx";
import FlashCardGame from "../components/FlashCardGame.jsx";
import {
  createGameRoom,
  getGameCells,
  getGameMembers,
  getGameRooms,
  getPersonalData,
  getPrayerPartner,
  joinGameRoom,
  savePersonalData,
} from "../lib/authApi.js";

const cardClass = "ui-card rounded-[26px] border p-5 sm:p-6";
const buttonClass =
  "rounded-full bg-indigo-700 px-4 py-2 text-sm font-bold text-white transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-50";
const secondaryButtonClass =
  "rounded-full border border-slate-200 px-4 py-2 text-sm font-bold text-slate-700 transition hover:bg-slate-50 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/[0.06]";

const verses = [
  {
    reference: "Psalm 28:7",
    text: "The Lord is my strength and my shield; my heart trusts in him, and he helps me.",
    thought: "Where do you need to trust God for strength today?",
  },
  {
    reference: "Proverbs 3:5–6",
    text: "Trust in the Lord with all your heart and lean not on your own understanding.",
    thought: "Name one decision you can bring to God in prayer.",
  },
  {
    reference: "Isaiah 40:31",
    text: "Those who hope in the Lord will renew their strength.",
    thought: "What would it look like to wait with hope this week?",
  },
  {
    reference: "Micah 6:8",
    text: "Act justly, love mercy, and walk humbly with your God.",
    thought: "Choose one small way to practice mercy today.",
  },
];

const flashcards = [
  {
    question: "Which early church leader was known as “son of encouragement”?",
    answer: "Barnabas",
    reference: "Acts 4:36",
    hint: "He welcomed Saul when others were afraid.",
  },
  {
    question: "Which shepherd boy defeated Goliath with a sling and a stone?",
    answer: "David",
    reference: "1 Samuel 17",
    hint: "He later became king of Israel.",
  },
  {
    question: "Who was swallowed by a great fish after fleeing God’s call?",
    answer: "Jonah",
    reference: "Jonah 1–2",
    hint: "He was sent to preach in Nineveh.",
  },
  {
    question: "Which queen risked her life to speak up for her people?",
    answer: "Esther",
    reference: "Esther 4–5",
    hint: "She was made queen in Persia.",
  },
  {
    question: "Who led the Israelites across the Jordan River into the promised land?",
    answer: "Joshua",
    reference: "Joshua 3–4",
    hint: "He succeeded Moses as leader.",
  },
  {
    question: "Which Gospel writer was called “the beloved physician”?",
    answer: "Luke",
    reference: "Colossians 4:14",
    hint: "He also wrote the book of Acts.",
  },
];

const recognitionCards = [
  {
    clues: ["I faced Goliath with a sling.", "I later became king of Israel."],
    answers: ["David", "Saul", "Solomon"],
    correct: "David",
  },
  {
    clues: ["I was swallowed by a great fish.", "I was sent to preach in Nineveh."],
    answers: ["Elijah", "Jonah", "Amos"],
    correct: "Jonah",
  },
  {
    clues: ["I was a queen in Persia.", "I spoke up to help save my people."],
    answers: ["Ruth", "Esther", "Deborah"],
    correct: "Esther",
  },
  {
    clues: ["I built a huge ark at God’s command.", "A rainbow marked God’s covenant after the flood."],
    answers: ["Abraham", "Moses", "Noah"],
    correct: "Noah",
  },
  {
    clues: ["I stayed loyal to Naomi.", "I gathered grain in Boaz’s field."],
    answers: ["Ruth", "Hannah", "Rachel"],
    correct: "Ruth",
  },
  {
    clues: ["I denied Jesus three times before the rooster crowed.", "I preached boldly at Pentecost."],
    answers: ["John", "Peter", "Thomas"],
    correct: "Peter",
  },
  {
    clues: ["I was rescued from a basket in the Nile.", "I led Israel out of Egypt."],
    answers: ["Aaron", "Moses", "Joshua"],
    correct: "Moses",
  },
  {
    clues: ["An angel told me I would give birth to Jesus.", "I sang a song of praise called the Magnificat."],
    answers: ["Martha", "Elizabeth", "Mary"],
    correct: "Mary",
  },
];

const RECOGNITION_SECONDS = 15;
const RECOGNITION_ROUNDS = 6;

function shuffledIndexes(length) {
  const indexes = Array.from({ length }, (_, index) => index);
  for (let index = indexes.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [indexes[index], indexes[swapIndex]] = [indexes[swapIndex], indexes[index]];
  }
  return indexes;
}

function gameStatClass(tone) {
  if (tone === "amber") return "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-200";
  if (tone === "emerald") return "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-200";
  if (tone === "rose") return "bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-200";
  return "bg-indigo-100 text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-200";
}

function GameStat({ icon: Icon, label, value, tone = "indigo" }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-extrabold tabular-nums ${gameStatClass(tone)}`}>
      <Icon size={14} aria-hidden="true" />
      <span>{value}</span>
      <span className="font-semibold opacity-80">{label}</span>
    </span>
  );
}

const sortingCards = [
  ["Ruth", "Old Testament"],
  ["Luke", "New Testament"],
  ["Nehemiah", "Old Testament"],
  ["Acts", "New Testament"],
];

const spotlight = [
  {
    name: "Barnabas",
    title: "The encourager",
    reference: "Acts 9:26–27; 11:22–26",
    detail:
      "Barnabas welcomed Saul when other believers were afraid and later helped strengthen the growing church in Antioch.",
    prompt: "Who could you encourage or help feel welcome this week?",
  },
  {
    name: "Ruth",
    title: "Faithful in a hard season",
    reference: "Ruth 1:16–17; 2:11–12",
    detail:
      "Ruth stayed loyal to Naomi and took courageous steps into an uncertain future.",
    prompt: "What does faithful friendship look like in your life?",
  },
  {
    name: "Daniel",
    title: "Steady under pressure",
    reference: "Daniel 1:8; 6:10",
    detail:
      "Daniel held to his convictions while serving faithfully in a culture that did not share them.",
    prompt: "Which conviction helps you stay grounded at school or work?",
  },
];

const puzzleWords = ["Your", "word", "is", "a", "lamp", "for", "my", "feet"];

function dailyVerseIndex() {
  const start = new Date(new Date().getFullYear(), 0, 0);
  const today = new Date();
  const day = Math.floor((today - start) / 86400000);
  return day % verses.length;
}

function loadSaved(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return { value: fallback, error: "" };
    const value = JSON.parse(raw);
    if (!Array.isArray(value)) throw new Error("Saved data has an invalid format.");
    return { value, error: "" };
  } catch (error) {
    return {
      value: fallback,
      error: error.message || "Saved learning data could not be loaded.",
    };
  }
}

function localKey(userId, name) {
  return `mustag:${name}:${userId || "guest"}`;
}

function mergePersonalRecords(remote, local) {
  if (!Array.isArray(remote)) return local;
  const byId = new Map();
  for (const item of remote) {
    if (item && typeof item === "object" && item.id) {
      byId.set(String(item.id), item);
    }
  }
  for (const item of local) {
    if (item && typeof item === "object" && item.id) {
      byId.set(String(item.id), item);
    }
  }
  return [...byId.values()].sort((left, right) =>
    String(right.createdAt || "").localeCompare(String(left.createdAt || "")),
  );
}

export default function LearnHub() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const activityMode = searchParams.get("activity");
  const shouldReduceMotion = useReducedMotion();
  const { markRead: markDevotionRead } = useDailyDevotionUnread();

  useEffect(() => {
    markDevotionRead();
  }, [markDevotionRead]);
  const [flashcardOrder, setFlashcardOrder] = useState(() =>
    shuffledIndexes(flashcards.length),
  );
  const [flashcardIndex, setFlashcardIndex] = useState(0);
  const [flashcardRevealed, setFlashcardRevealed] = useState(false);
  const [flashcardXp, setFlashcardXp] = useState(0);
  const [flashcardStreak, setFlashcardStreak] = useState(0);
  const [flashcardKnown, setFlashcardKnown] = useState(0);
  const [flashcardAgain, setFlashcardAgain] = useState(0);
  const [recognitionOrder, setRecognitionOrder] = useState(() =>
    shuffledIndexes(recognitionCards.length).slice(0, RECOGNITION_ROUNDS),
  );
  const [recognitionStatus, setRecognitionStatus] = useState("idle");
  const [recognitionIndex, setRecognitionIndex] = useState(0);
  const [recognitionTimeLeft, setRecognitionTimeLeft] = useState(RECOGNITION_SECONDS);
  const [recognitionSelected, setRecognitionSelected] = useState("");
  const [recognitionOutcome, setRecognitionOutcome] = useState("");
  const [recognitionScore, setRecognitionScore] = useState(0);
  const [recognitionStreak, setRecognitionStreak] = useState(0);
  const [recognitionBestStreak, setRecognitionBestStreak] = useState(0);
  const [recognitionXp, setRecognitionXp] = useState(0);
  const [guessAnswer, setGuessAnswer] = useState("");
  const [puzzleOrder, setPuzzleOrder] = useState([]);
  const [puzzleFeedback, setPuzzleFeedback] = useState("");
  const [sortingAnswers, setSortingAnswers] = useState({});
  const [prayerDraft, setPrayerDraft] = useState("");
  const [reviewDraft, setReviewDraft] = useState({
    sermon: "",
    speaker: "",
    scripture: "",
    reflection: "",
    action: "",
  });
  const [prayerState, setPrayerState] = useState(() =>
    loadSaved(localKey(user?.id, "prayer-requests"), []),
  );
  const [reviewState, setReviewState] = useState(() =>
    loadSaved(localKey(user?.id, "sermon-reviews"), []),
  );
  const [storageError, setStorageError] = useState("");
  const [personalSyncStatus, setPersonalSyncStatus] = useState("loading");
  const [gameRooms, setGameRooms] = useState([]);
  const [gameMembers, setGameMembers] = useState([]);
  const [gameCells, setGameCells] = useState([]);
  const [gameRoomLoading, setGameRoomLoading] = useState(false);
  const [gameRoomSaving, setGameRoomSaving] = useState(false);
  const [gameRoomError, setGameRoomError] = useState("");
  const [gameRoomForm, setGameRoomForm] = useState({
    name: "",
    gameType: "bible-quiz",
    scope: "open",
    opponentId: "",
    cellId: "",
  });
  const [prayerPartner, setPrayerPartner] = useState(null);
  const [prayerPartnerLoading, setPrayerPartnerLoading] = useState(false);
  const personalSyncReady = useRef(false);
  const personalSaveTimer = useRef(null);
  const verse = verses[dailyVerseIndex()];
  const spotlightOfDay = spotlight[dailyVerseIndex() % spotlight.length];
  const flashcardComplete = flashcardIndex >= flashcardOrder.length;
  const activeFlashcard = flashcardComplete
    ? null
    : flashcards[flashcardOrder[flashcardIndex]];
  const activeRecognitionCard =
    recognitionStatus === "complete" || recognitionOrder.length === 0
      ? null
      : recognitionCards[
          recognitionOrder[
            Math.min(recognitionIndex, recognitionOrder.length - 1)
          ]
        ];
  const recognitionProgress =
    recognitionOrder.length > 0
      ? Math.round((recognitionIndex / recognitionOrder.length) * 100)
      : 0;
  const recognitionTimePercent = Math.max(
    0,
    Math.min(100, (recognitionTimeLeft / RECOGNITION_SECONDS) * 100),
  );

  useEffect(() => {
    if (activityMode !== "interactive-learning") return;
    let active = true;
    setGameRoomLoading(true);
    const roomManagers = ["cell-admin", "cell-director", "church-admin", "superadmin"];
    Promise.all([
      getGameRooms(),
      getGameMembers(),
      roomManagers.includes(user?.role) ? getGameCells() : Promise.resolve([]),
    ])
      .then(([rooms, members, cells]) => {
        if (!active) return;
        setGameRooms(Array.isArray(rooms) ? rooms : []);
        setGameMembers(Array.isArray(members) ? members : []);
        setGameCells(Array.isArray(cells) ? cells : []);
      })
      .catch((loadError) => {
        if (active) setGameRoomError(loadError.message || "Rooms could not be loaded.");
      })
      .finally(() => {
        if (active) setGameRoomLoading(false);
      });
    return () => {
      active = false;
    };
  }, [activityMode, user?.role]);

  const createCompetitionRoom = async (event) => {
    event.preventDefault();
    if (gameRoomSaving) return;
    setGameRoomError("");
    setGameRoomSaving(true);
    try {
      const room = await createGameRoom({
        name: gameRoomForm.name,
        gameType: gameRoomForm.gameType,
        scope: gameRoomForm.scope,
        opponentId: gameRoomForm.opponentId || null,
        cellId: gameRoomForm.scope === "cell" ? gameRoomForm.cellId : null,
      });
      setGameRooms((current) => [room, ...current.filter((item) => item.id !== room.id)]);
      setGameRoomForm((current) => ({
        ...current,
        name: "",
        opponentId: "",
        cellId: "",
      }));
    } catch (createError) {
      setGameRoomError(createError.message || "The room could not be created.");
    } finally {
      setGameRoomSaving(false);
    }
  };

  const enterCompetitionRoom = async (roomId) => {
    setGameRoomError("");
    try {
      const room = await joinGameRoom(roomId);
      setGameRooms((current) => [room, ...current.filter((item) => item.id !== room.id)]);
    } catch (joinError) {
      setGameRoomError(joinError.message || "The room could not be opened.");
    }
  };

  const findPrayerPartner = async () => {
    setPrayerPartnerLoading(true);
    setGameRoomError("");
    try {
      setPrayerPartner(await getPrayerPartner());
    } catch (partnerError) {
      setPrayerPartner(null);
      setGameRoomError(partnerError.message || "No active prayer partner is available.");
    } finally {
      setPrayerPartnerLoading(false);
    }
  };
  const scrambledPuzzle = useMemo(
    () => [...puzzleWords].sort((left, right) => right.localeCompare(left)),
    [],
  );
  const puzzleComplete = puzzleOrder.length === puzzleWords.length;

  useEffect(() => {
    if (recognitionStatus !== "playing") return undefined;
    const timer = window.setTimeout(() => {
      if (recognitionTimeLeft <= 1) {
        setRecognitionTimeLeft(0);
        setRecognitionSelected("");
        setRecognitionOutcome("timeout");
        setRecognitionStreak(0);
        setRecognitionStatus("feedback");
      } else {
        setRecognitionTimeLeft((seconds) => seconds - 1);
      }
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [recognitionStatus, recognitionTimeLeft]);

  useEffect(() => {
    if (!user?.id) return undefined;
    let active = true;
    Promise.allSettled([
      getPersonalData("prayer"),
      getPersonalData("sermon"),
    ]).then(([prayerResult, sermonResult]) => {
      if (!active) return;
      if (prayerResult.status === "fulfilled") {
        const remotePrayer = prayerResult.value?.data;
        if (Array.isArray(remotePrayer)) {
          setPrayerState((current) => ({
            ...current,
            value: mergePersonalRecords(remotePrayer, current.value),
          }));
        }
      }
      if (sermonResult.status === "fulfilled") {
        const remoteSermon = sermonResult.value?.data;
        if (Array.isArray(remoteSermon)) {
          setReviewState((current) => ({
            ...current,
            value: mergePersonalRecords(remoteSermon, current.value),
          }));
        }
      }
    }).finally(() => {
      if (!active) return;
      personalSyncReady.current = true;
      setPersonalSyncStatus("synced");
    });
    return () => {
      active = false;
    };
  }, [user?.id]);

  useEffect(() => {
    if (storageError) return undefined;
    try {
      localStorage.setItem(
        localKey(user?.id, "prayer-requests"),
        JSON.stringify(prayerState.value),
      );
      localStorage.setItem(
        localKey(user?.id, "sermon-reviews"),
        JSON.stringify(reviewState.value),
      );
    } catch (error) {
      setStorageError(error.message || "Your study notes could not be saved.");
    }
    if (!user?.id || !personalSyncReady.current) return undefined;
    setPersonalSyncStatus("syncing");
    clearTimeout(personalSaveTimer.current);
    personalSaveTimer.current = window.setTimeout(() => {
      Promise.all([
        savePersonalData("prayer", prayerState.value),
        savePersonalData("sermon", reviewState.value),
      ])
        .then(() => setPersonalSyncStatus("synced"))
        .catch(() => setPersonalSyncStatus("error"));
    }, 800);
    return () => window.clearTimeout(personalSaveTimer.current);
  }, [prayerState.value, reviewState.value, storageError, user?.id]);

  const addPrayerRequest = (event) => {
    event.preventDefault();
    const body = prayerDraft.trim();
    if (!body) return;
    setPrayerState((current) => ({
      ...current,
      value: [
        { id: `${Date.now()}`, body, prayed: false, createdAt: new Date().toISOString() },
        ...current.value,
      ],
    }));
    setPrayerDraft("");
  };

  const saveSermonReview = (event) => {
    event.preventDefault();
    if (!reviewDraft.sermon.trim() || !reviewDraft.reflection.trim()) return;
    setReviewState((current) => ({
      ...current,
      value: [
        { ...reviewDraft, id: `${Date.now()}`, createdAt: new Date().toISOString() },
        ...current.value,
      ],
    }));
    setReviewDraft({
      sermon: "",
      speaker: "",
      scripture: "",
      reflection: "",
      action: "",
    });
  };

  const restartFlashcards = () => {
    setFlashcardOrder(shuffledIndexes(flashcards.length));
    setFlashcardIndex(0);
    setFlashcardRevealed(false);
    setFlashcardXp(0);
    setFlashcardStreak(0);
    setFlashcardKnown(0);
    setFlashcardAgain(0);
  };

  const advanceFlashcard = (known) => {
    if (!flashcardRevealed || flashcardComplete) return;
    if (known) {
      setFlashcardKnown((count) => count + 1);
      setFlashcardXp((xp) => xp + 10);
      setFlashcardStreak((streak) => streak + 1);
    } else {
      setFlashcardAgain((count) => count + 1);
      setFlashcardStreak(0);
    }
    setFlashcardRevealed(false);
    setFlashcardIndex((index) => index + 1);
  };

  const startRecognition = () => {
    setRecognitionOrder(
      shuffledIndexes(recognitionCards.length).slice(0, RECOGNITION_ROUNDS),
    );
    setRecognitionIndex(0);
    setRecognitionTimeLeft(RECOGNITION_SECONDS);
    setRecognitionSelected("");
    setRecognitionOutcome("");
    setRecognitionScore(0);
    setRecognitionStreak(0);
    setRecognitionBestStreak(0);
    setRecognitionXp(0);
    setRecognitionStatus("playing");
  };

  const answerRecognition = (answer) => {
    if (recognitionStatus !== "playing" || !activeRecognitionCard) return;
    const isCorrect = answer === activeRecognitionCard.correct;
    setRecognitionSelected(answer);
    setRecognitionOutcome(isCorrect ? "correct" : "incorrect");
    if (isCorrect) {
      const nextStreak = recognitionStreak + 1;
      setRecognitionScore((score) => score + 1);
      setRecognitionStreak(nextStreak);
      setRecognitionBestStreak((best) => Math.max(best, nextStreak));
      setRecognitionXp((xp) => xp + 10);
    } else {
      setRecognitionStreak(0);
    }
    setRecognitionStatus("feedback");
  };

  const nextRecognitionRound = () => {
    if (recognitionIndex + 1 >= recognitionOrder.length) {
      setRecognitionStatus("complete");
      return;
    }
    setRecognitionIndex((index) => index + 1);
    setRecognitionSelected("");
    setRecognitionOutcome("");
    setRecognitionTimeLeft(RECOGNITION_SECONDS);
    setRecognitionStatus("playing");
  };

  const choosePuzzleWord = (word) => {
    if (puzzleComplete) return;
    setPuzzleOrder((order) => [...order, word]);
    setPuzzleFeedback("");
  };

  const checkPuzzle = () => {
    const correct = puzzleOrder.join(" ") === puzzleWords.join(" ");
    setPuzzleFeedback(
      correct ? "Correct — Psalm 119:105." : "Not quite. Try a different order.",
    );
  };

  const resetPuzzle = () => {
    setPuzzleOrder([]);
    setPuzzleFeedback("");
  };

  const closeActivity = () =>
    setSearchParams(
      activityMode === "interactive-learning"
        ? {}
        : activityMode === "sermon-review" || activityMode === "prayer-warrior"
          ? {}
          : { activity: "interactive-learning" },
    );

  if (activityMode) {
    return (
      <div className="app-shell min-h-[100dvh] bg-[#f8f9fb] text-slate-900 dark:bg-[#0c0d12] dark:text-white">
        {activityMode === "rapid-recognition" && (
          <RapidRecognitionGame onExit={closeActivity} />
        )}

        {activityMode !== "rapid-recognition" && (
          <main className="relative mx-auto min-h-[100dvh] max-w-3xl px-4 pb-6 pt-4">
            <div className="mb-4 flex h-12 items-center">
              <button
                type="button"
                onClick={() =>
                  setSearchParams(
                    activityMode === "interactive-learning"
                      ? {}
                      : activityMode === "sermon-review" || activityMode === "prayer-warrior"
                        ? {}
                        : { activity: "interactive-learning" },
                  )
                }
                className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:border-indigo-300 hover:text-indigo-700 dark:border-white/10 dark:bg-slate-900 dark:text-slate-300"
                aria-label="Back to Learn"
              >
                <ArrowLeft size={20} />
              </button>
            </div>
            {activityMode === "interactive-learning" && (
              <section className={`${cardClass} space-y-5`}>
                <SectionHeading
                  title="Interactive learning"
                  subtitle="Choose an activity to launch its game mode"
                />
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  {[
                    ["Flash cards", "flashcards", Brain],
                    ["Bible quiz", "bible-quiz", CheckCircle2],
                    ["Rapid recognition", "rapid-recognition", Timer],
                    ["Character spotlight", "character-spotlight", Sparkles],
                    ["Guess the character", "guess-the-character", Lightbulb],
                    ["Scripture puzzle", "scripture-puzzle", BookOpen],
                    ["Bible sorting", "bible-sorting", RotateCw],
                  ].map(([label, mode, Icon]) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setSearchParams({ activity: mode })}
                      className="flex min-h-20 items-center gap-3 rounded-2xl border border-slate-200 p-4 text-left transition hover:border-indigo-300 hover:bg-indigo-50 dark:border-white/10 dark:hover:bg-white/[0.06]"
                    >
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                        <Icon size={20} />
                      </span>
                      <span className="font-extrabold">{label}</span>
                    </button>
                  ))}
                </div>
                <div className="border-t border-slate-200 pt-5 dark:border-white/10">
                  <SectionHeading
                    title="Competition rooms"
                    subtitle="Create a room or join an open room to compete with another member."
                  />
                  <form onSubmit={createCompetitionRoom} className="mt-4 grid gap-3 sm:grid-cols-2">
                    <input
                      value={gameRoomForm.name}
                      onChange={(event) =>
                        setGameRoomForm((current) => ({ ...current, name: event.target.value }))
                      }
                      maxLength={120}
                      required
                      placeholder="Room name"
                      className="ui-input px-4 py-3 text-sm"
                    />
                    <select
                      value={gameRoomForm.gameType}
                      onChange={(event) =>
                        setGameRoomForm((current) => ({ ...current, gameType: event.target.value }))
                      }
                      className="ui-input ui-select px-4 py-3 text-sm"
                    >
                      <option value="bible-quiz">Bible quiz</option>
                      <option value="rapid-recognition">Rapid recognition</option>
                      <option value="flashcards">Flashcards</option>
                      <option value="general">General</option>
                    </select>
                    {["cell-admin", "cell-director", "church-admin", "superadmin"].includes(
                      user?.role,
                    ) && (
                      <>
                        <select
                          value={gameRoomForm.scope}
                          onChange={(event) =>
                            setGameRoomForm((current) => ({
                              ...current,
                              scope: event.target.value,
                              cellId: "",
                            }))
                          }
                          className="ui-input ui-select px-4 py-3 text-sm"
                        >
                          <option value="open">Open room</option>
                          <option value="cell">Cell room</option>
                        </select>
                        {gameRoomForm.scope === "cell" && (
                          <select
                            value={gameRoomForm.cellId}
                            onChange={(event) =>
                              setGameRoomForm((current) => ({
                                ...current,
                                cellId: event.target.value,
                              }))
                            }
                            required
                            className="ui-input ui-select px-4 py-3 text-sm"
                          >
                            <option value="">Choose a cell</option>
                            {gameCells.map((cell) => (
                              <option key={cell.id} value={cell.id}>
                                {cell.name}
                              </option>
                            ))}
                          </select>
                        )}
                      </>
                    )}
                    <select
                      value={gameRoomForm.opponentId}
                      onChange={(event) =>
                        setGameRoomForm((current) => ({ ...current, opponentId: event.target.value }))
                      }
                      className="ui-input ui-select px-4 py-3 text-sm"
                    >
                      <option value="">Open room (any active member)</option>
                      {gameMembers
                        .filter((member) => String(member.id) !== String(user?.id))
                        .map((member) => (
                          <option key={member.id} value={member.id}>
                            Invite {member.fullName}
                          </option>
                        ))}
                    </select>
                    <button
                      type="submit"
                      disabled={gameRoomSaving}
                      className="h-12 rounded-full bg-indigo-700 px-5 text-sm font-extrabold text-white disabled:opacity-50"
                    >
                      {gameRoomSaving ? "Creating..." : "Create room"}
                    </button>
                  </form>
                  {gameRoomError && (
                    <p role="alert" className="mt-3 text-sm font-semibold text-rose-600 dark:text-rose-300">
                      {gameRoomError}
                    </p>
                  )}
                  <div className="mt-4 space-y-2">
                    {gameRoomLoading ? (
                      <p className="text-sm text-slate-500">Loading rooms...</p>
                    ) : gameRooms.length === 0 ? (
                      <p className="text-sm text-slate-500">No open rooms yet.</p>
                    ) : (
                      gameRooms.map((room) => (
                        <div
                          key={room.id}
                          className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 p-3 dark:border-white/10"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-bold">{room.name}</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {room.gameType.replace(/-/g, " ")} · {room.scope}
                              {room.cellName ? ` · ${room.cellName}` : ""}
                            </p>
                          </div>
                          {room.inviteCode && (
                            <code className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold dark:bg-white/10">
                              {room.inviteCode}
                            </code>
                          )}
                          <button
                            type="button"
                            onClick={() => void enterCompetitionRoom(room.id)}
                            className={secondaryButtonClass}
                          >
                            Join room
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </section>
            )}
            {activityMode === "flashcards" && (
              <FlashCardGame
                onExit={() =>
                  setSearchParams({ activity: "interactive-learning" })
                }
              />
            )}
            {activityMode === "bible-quiz" && (
              <BibleQuizGame
                onExit={() =>
                  setSearchParams({ activity: "interactive-learning" })
                }
              />
            )}
            {activityMode === "character-spotlight" && (
              <section className={`${cardClass} ui-card-accent`}>
                <p className="text-xs font-black uppercase tracking-wider">Character spotlight</p>
                <h2 className="mt-2 text-3xl font-black">{spotlightOfDay.name}</h2>
                <p className="mt-2 text-sm font-bold">{spotlightOfDay.title} · {spotlightOfDay.reference}</p>
                <p className="mt-5 leading-relaxed">{spotlightOfDay.detail}</p>
                <p className="mt-4 font-bold text-indigo-700">Reflect: {spotlightOfDay.prompt}</p>
              </section>
            )}
            {activityMode === "guess-the-character" && (
              <section className={cardClass}>
                <SectionHeading title="Guess the character" subtitle="Who hid the Israelite spies in Jericho?" />
                <div className="mt-5 flex flex-wrap gap-2">
                  {["Rahab", "Deborah", "Hannah", "Miriam"].map((answer) => (
                    <button key={answer} type="button" onClick={() => setGuessAnswer(answer)} className="rounded-full border border-slate-200 px-4 py-2 text-sm font-bold dark:border-white/10">
                      {answer}
                    </button>
                  ))}
                </div>
                {guessAnswer && (
                  <p className="mt-4 font-bold">
                    {guessAnswer === "Rahab" ? "Correct — Rahab sheltered the spies." : "Not this time. Read Joshua 2."}
                  </p>
                )}
              </section>
            )}
            {activityMode === "scripture-puzzle" && (
              <section className={cardClass}>
                <SectionHeading title="Scripture puzzle" subtitle="Psalm 119:105" />
                <div className="mt-4 flex min-h-12 flex-wrap gap-2 rounded-2xl bg-slate-50 p-3 dark:bg-white/[0.04]">
                  {puzzleOrder.map((word, index) => <span key={`${word}-${index}`} className="rounded-full bg-indigo-100 px-3 py-1.5 font-bold">{word}</span>)}
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {scrambledPuzzle.map((word, index) => (
                    <button key={`${word}-${index}`} type="button" onClick={() => choosePuzzleWord(word)} className={secondaryButtonClass}>{word}</button>
                  ))}
                </div>
                <div className="mt-4 flex gap-2">
                  <button type="button" disabled={!puzzleComplete} onClick={checkPuzzle} className={buttonClass}>Check order</button>
                  <button type="button" onClick={resetPuzzle} className={secondaryButtonClass}>Start over</button>
                </div>
                {puzzleFeedback && <p className="mt-3 font-bold">{puzzleFeedback}</p>}
              </section>
            )}
            {activityMode === "bible-sorting" && (
              <section className={cardClass}>
                <SectionHeading title="Bible sorting" subtitle="Sort books into the Old or New Testament." />
                <div className="mt-4 space-y-3">
                  {sortingCards.map(([book, _correct]) => (
                    <div key={book} className="flex items-center justify-between rounded-2xl bg-slate-50 p-4 dark:bg-white/[0.04]">
                      <span className="font-black">{book}</span>
                      <div className="flex gap-2">
                        {["Old Testament", "New Testament"].map((answer) => (
                          <button key={answer} type="button" onClick={() => setSortingAnswers((current) => ({ ...current, [book]: answer }))} className="rounded-full border px-3 py-1.5 text-xs font-bold">
                            {answer}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
            {activityMode === "prayer-warrior" && (
              <section className={`${cardClass} space-y-5`}>
                <SectionHeading title="Prayer warrior" subtitle="Keep prayer requests and mark them as prayed." />
                <form onSubmit={addPrayerRequest} className="mt-4 flex gap-2">
                  <input value={prayerDraft} onChange={(event) => setPrayerDraft(event.target.value)} placeholder="Add a prayer request" className="ui-input min-w-0 flex-1 px-4 py-3" />
                  <button type="submit" className={buttonClass}>Save</button>
                </form>
                <div className="mt-4 space-y-2">
                  {prayerState.value.map((item) => (
                    <button key={item.id} type="button" onClick={() => setPrayerState((current) => ({ ...current, value: current.value.map((entry) => entry.id === item.id ? { ...entry, prayed: !entry.prayed } : entry) }))} className="w-full rounded-2xl bg-slate-50 px-4 py-3 text-left text-sm font-bold dark:bg-white/[0.04]">
                      {item.prayed ? "✓ " : ""}{item.body}
                    </button>
                  ))}
                </div>
                <div className="border-t border-slate-200 pt-5 dark:border-white/10">
                  <SectionHeading
                    title="Pray with another member"
                    subtitle="Get matched with a random active member for shared prayer."
                  />
                  {prayerPartner && (
                    <div className="mt-4 rounded-2xl bg-indigo-50 px-4 py-3 text-sm dark:bg-indigo-950/40">
                      <p className="font-extrabold">{prayerPartner.fullName}</p>
                      {prayerPartner.cellGroup && (
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                          {prayerPartner.cellGroup}
                        </p>
                      )}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => void findPrayerPartner()}
                    disabled={prayerPartnerLoading}
                    className={`${buttonClass} mt-4`}
                  >
                    {prayerPartnerLoading ? "Finding..." : "Find random prayer partner"}
                  </button>
                </div>
              </section>
            )}
            {activityMode === "sermon-review" && (
              <section className={cardClass}>
                <SectionHeading title="After-service sermon review" subtitle="Reflect and save the next step." />
                <form onSubmit={saveSermonReview} className="mt-4 grid gap-3">
                  {[
                    ["sermon", "Sermon title", true],
                    ["speaker", "Speaker", false],
                    ["scripture", "Scripture reference", false],
                    ["action", "One action to take", false],
                  ].map(([key, label, required]) => (
                    <label key={key} className="text-sm font-bold">
                      {label}
                      <input required={required} value={reviewDraft[key]} onChange={(event) => setReviewDraft((current) => ({ ...current, [key]: event.target.value }))} className="ui-input mt-1.5 w-full px-3 py-3" />
                    </label>
                  ))}
                  <textarea required value={reviewDraft.reflection} onChange={(event) => setReviewDraft((current) => ({ ...current, reflection: event.target.value }))} rows={4} placeholder="Reflection and meditation" className="ui-input w-full px-3 py-3" />
                  <button type="submit" className={buttonClass}>Save reflection</button>
                </form>
              </section>
            )}
          </main>
        )}
      </div>
    );
  }

  return (
    <div className="app-shell min-h-screen bg-[#f8f9fb] pb-28 lg:pb-10 text-slate-900 dark:bg-[#0c0d12] dark:text-white">
      <div className="mx-auto min-h-screen max-w-7xl">
        <Header />
        <main className="space-y-8 px-4 pb-10 pt-6 sm:px-6 lg:px-10">
          <PageHeading
            eyebrow="Learn"
            title="Grow in the Word"
            description="Practice, reflect, and learn at your own pace. Your prayer and sermon notes are synced to your account across devices."
            icon={BookOpen}
          />

          <section className="grid gap-4 sm:grid-cols-3">
            {[
              {
                title: "Interactive Learning",
                subtitle: "Flash cards, quiz, recognition, spotlight, character guess, puzzles, and sorting",
                icon: Brain,
                activity: "interactive-learning",
              },
              {
                title: "Sermons",
                subtitle: "After-service review and meditation",
                icon: BookOpen,
                activity: "sermon-review",
              },
              {
                title: "Prayers",
                subtitle: "Prayer Warrior",
                icon: Heart,
                activity: "prayer-warrior",
              },
            ].map(({ title, subtitle, icon: Icon, activity }) => (
              <button
                key={title}
                type="button"
                onClick={() => setSearchParams({ activity })}
                className={`${cardClass} text-left transition hover:-translate-y-1 hover:border-indigo-300`}
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                  <Icon size={22} />
                </span>
                <h2 className="mt-4 text-lg font-black">{title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-500 dark:text-slate-400">{subtitle}</p>
              </button>
            ))}
          </section>

          {/* Legacy full Learn activity sections.
          <>
          <section id="flash-cards" className={`${cardClass} overflow-hidden`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                  Interactive learning
                </p>
                <h2 className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white">
                  Flash card sprint
                </h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Flip, recall, and rate yourself to build your streak.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <GameStat icon={Flame} label="streak" value={flashcardStreak} tone="amber" />
                <GameStat icon={Star} label="XP" value={flashcardXp} />
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                  <Brain size={20} aria-hidden="true" />
                </span>
              </div>
            </div>

            {flashcardComplete || !activeFlashcard ? (
              <motion.div
                initial={{ opacity: shouldReduceMotion ? 1 : 0, y: shouldReduceMotion ? 0 : 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: shouldReduceMotion ? 0 : 0.25 }}
                className="mt-5 rounded-[24px] bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-700 p-6 text-center text-white sm:p-8"
              >
                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15">
                  <Trophy size={27} aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-2xl font-extrabold">Deck complete!</h3>
                <p className="mx-auto mt-2 max-w-md text-sm text-indigo-100">
                  You mastered {flashcardKnown} of {flashcardOrder.length} cards and earned {flashcardXp} XP.
                  {flashcardAgain > 0 ? ` ${flashcardAgain} marked for more practice.` : " Perfect recall!"}
                </p>
                <button
                  type="button"
                  onClick={restartFlashcards}
                  className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-white px-5 text-sm font-extrabold text-indigo-800 transition hover:bg-indigo-50"
                >
                  <RotateCw size={16} /> Practice again
                </button>
              </motion.div>
            ) : (
              <>
                <div className="mt-5 flex items-center justify-between gap-3 text-xs font-extrabold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  <span>Card {flashcardIndex + 1} of {flashcardOrder.length}</span>
                  <span>{flashcardKnown} mastered</span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-cyan-500 transition-[width] duration-300"
                    style={{ width: `${(flashcardIndex / flashcardOrder.length) * 100}%` }}
                  />
                </div>

                <div className="flip-card-scene mt-5">
                  <div className={`flip-card ${flashcardRevealed ? "is-flipped" : ""}`}>
                    <button
                      type="button"
                      onClick={() => setFlashcardRevealed(true)}
                      tabIndex={flashcardRevealed ? -1 : 0}
                      aria-hidden={flashcardRevealed}
                      className="flip-face flip-front flex flex-col items-center justify-center border border-indigo-100 bg-gradient-to-br from-indigo-50 via-white to-cyan-50 p-6 text-center shadow-[0_18px_45px_-28px_rgba(67,56,202,0.55)] transition hover:border-indigo-300 dark:border-indigo-400/20 dark:from-indigo-950/60 dark:via-slate-900 dark:to-slate-950"
                    >
                      <span className="rounded-full bg-indigo-600/10 px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.18em] text-indigo-700 dark:bg-indigo-400/15 dark:text-indigo-200">
                        Question
                      </span>
                      <span className="mt-4 max-w-xl text-xl font-extrabold leading-snug text-slate-900 dark:text-white sm:text-2xl">
                        {activeFlashcard.question}
                      </span>
                      <span className="mt-5 inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-white/80 px-4 py-2 text-xs font-bold text-indigo-700 dark:border-white/10 dark:bg-white/[0.06] dark:text-indigo-200">
                        <RotateCw size={14} /> Tap to flip
                      </span>
                    </button>

                    <div
                      aria-hidden={!flashcardRevealed}
                      className="flip-face flip-back flex flex-col items-center justify-center bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-700 p-6 text-center text-white shadow-[0_22px_50px_-24px_rgba(67,56,202,0.85)]"
                    >
                      <span className="rounded-full bg-white/15 px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.18em] text-indigo-100">
                        Answer
                      </span>
                      <p className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
                        {activeFlashcard.answer}
                      </p>
                      <p className="mt-1 text-sm font-bold text-indigo-200">
                        {activeFlashcard.reference}
                      </p>
                      <p className="mt-3 max-w-md text-sm leading-relaxed text-indigo-100">
                        {activeFlashcard.hint}
                      </p>
                      <div className="mt-5 flex w-full max-w-md flex-col gap-2 sm:flex-row">
                        <button
                          type="button"
                          tabIndex={flashcardRevealed ? 0 : -1}
                          onClick={() => advanceFlashcard(false)}
                          className="min-h-11 flex-1 rounded-full border border-white/25 bg-white/10 px-4 text-sm font-extrabold text-white transition hover:bg-white/20"
                        >
                          Still learning
                        </button>
                        <button
                          type="button"
                          tabIndex={flashcardRevealed ? 0 : -1}
                          onClick={() => advanceFlashcard(true)}
                          className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-white px-4 text-sm font-extrabold text-indigo-800 transition hover:bg-indigo-50"
                        >
                          Got it <Zap size={15} /> +10 XP
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>
                    {flashcardRevealed
                      ? "Rate yourself to keep your streak alive."
                      : "Say the answer out loud, then flip the card."}
                  </span>
                  <button
                    type="button"
                    onClick={restartFlashcards}
                    className="font-bold text-indigo-700 hover:underline dark:text-indigo-300"
                  >
                    Shuffle deck
                  </button>
                </div>
              </>
            )}
          </section>

          <section id="rapid-recognition" className={`${cardClass} overflow-hidden`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                  Interactive learning
                </p>
                <h2 className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white">
                  Rapid recognition
                </h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Beat the clock, identify the Bible character, and build a combo.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <GameStat icon={Flame} label="streak" value={recognitionStreak} tone="amber" />
                <GameStat icon={Star} label="XP" value={recognitionXp} />
                <GameStat icon={Timer} label="best" value={recognitionBestStreak} tone="emerald" />
              </div>
            </div>

            {recognitionStatus === "idle" && (
              <motion.div
                initial={{ opacity: shouldReduceMotion ? 1 : 0, y: shouldReduceMotion ? 0 : 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: shouldReduceMotion ? 0 : 0.25 }}
                className="mt-5 rounded-[24px] bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-950 p-6 text-center text-white sm:p-8"
              >
                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-cyan-200">
                  <Timer size={27} aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-2xl font-extrabold">Ready for a quick round?</h3>
                <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-indigo-100">
                  {RECOGNITION_ROUNDS} quick clues, {RECOGNITION_SECONDS} seconds each.
                  Answer fast, chain correct answers, and earn XP.
                </p>
                <button
                  type="button"
                  onClick={startRecognition}
                  className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-white px-5 text-sm font-extrabold text-indigo-800 transition hover:bg-indigo-50"
                >
                  <Play size={16} /> Start rapid recognition
                </button>
              </motion.div>
            )}

            {(recognitionStatus === "playing" || recognitionStatus === "feedback") && activeRecognitionCard && (
              <div className="mt-5">
                <div className="flex items-center justify-between gap-3 text-xs font-extrabold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  <span>Round {recognitionIndex + 1} of {recognitionOrder.length}</span>
                  <span>{recognitionScore} correct</span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-cyan-500 transition-[width] duration-300"
                    style={{ width: `${recognitionProgress}%` }}
                  />
                </div>

                <div className="mt-4 flex items-center gap-3">
                  <Timer
                    size={17}
                    className={recognitionTimeLeft <= 5 ? "shrink-0 text-rose-600 dark:text-rose-300" : "shrink-0 text-indigo-600 dark:text-indigo-300"}
                    aria-hidden="true"
                  />
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
                    <div
                      className={`h-full rounded-full transition-[width] duration-1000 ease-linear ${
                        recognitionTimeLeft <= 5 ? "bg-rose-500" : "bg-indigo-600 dark:bg-indigo-400"
                      }`}
                      style={{ width: `${recognitionTimePercent}%` }}
                    />
                  </div>
                  <span className={`w-10 text-right text-sm font-extrabold tabular-nums ${recognitionTimeLeft <= 5 ? "text-rose-600 dark:text-rose-300" : "text-indigo-700 dark:text-indigo-300"}`}>
                    {recognitionTimeLeft}s
                  </span>
                </div>

                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={recognitionIndex}
                    initial={{ opacity: 0, x: shouldReduceMotion ? 0 : 24 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: shouldReduceMotion ? 0 : -24 }}
                    transition={{ duration: shouldReduceMotion ? 0 : 0.2 }}
                    className="mt-4 rounded-[24px] border border-indigo-100 bg-gradient-to-br from-indigo-50/70 via-white to-cyan-50/60 p-5 dark:border-indigo-400/15 dark:from-indigo-950/40 dark:via-slate-900 dark:to-slate-950 sm:p-6"
                  >
                    <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-indigo-700 dark:text-indigo-300">
                      Who am I?
                    </p>
                    <ul className="mt-3 space-y-2">
                      {activeRecognitionCard.clues.map((clue) => (
                        <li key={clue} className="flex items-start gap-2.5 text-sm font-semibold leading-relaxed text-slate-700 dark:text-slate-200">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
                          {clue}
                        </li>
                      ))}
                    </ul>
                    <div className="mt-5 grid gap-2 sm:grid-cols-3">
                      {activeRecognitionCard.answers.map((answer) => {
                        const feedbackActive = recognitionStatus === "feedback";
                        const isCorrectAnswer = answer === activeRecognitionCard.correct;
                        const isSelected = answer === recognitionSelected;
                        const stateClass = feedbackActive && isCorrectAnswer
                          ? "border-emerald-400 bg-emerald-50 text-emerald-800 shadow-[0_0_0_3px_rgba(16,185,129,0.12)] dark:border-emerald-500/40 dark:bg-emerald-950/50 dark:text-emerald-200"
                          : feedbackActive && isSelected
                            ? "border-rose-400 bg-rose-50 text-rose-800 dark:border-rose-500/40 dark:bg-rose-950/40 dark:text-rose-200"
                            : feedbackActive
                              ? "border-slate-200 text-slate-400 opacity-60 dark:border-white/10 dark:text-slate-500"
                              : "border-slate-200 bg-white text-slate-800 hover:-translate-y-0.5 hover:border-indigo-300 hover:bg-indigo-50 dark:border-white/10 dark:bg-white/[0.04] dark:text-white dark:hover:border-indigo-400/40 dark:hover:bg-indigo-500/10";
                        return (
                          <button
                            key={answer}
                            type="button"
                            disabled={recognitionStatus !== "playing"}
                            onClick={() => answerRecognition(answer)}
                            className={`min-h-12 rounded-2xl border px-4 py-3 text-sm font-extrabold transition ${stateClass}`}
                          >
                            {answer}
                          </button>
                        );
                      })}
                    </div>
                  </motion.div>
                </AnimatePresence>

                {recognitionStatus === "feedback" && (
                  <motion.div
                    initial={{ opacity: shouldReduceMotion ? 1 : 0, y: shouldReduceMotion ? 0 : 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: shouldReduceMotion ? 0 : 0.2 }}
                    role="status"
                    aria-live="polite"
                    className="mt-4 flex flex-wrap items-center justify-between gap-3"
                  >
                    <p className={`flex items-center gap-2 text-sm font-extrabold ${
                      recognitionOutcome === "correct"
                        ? "text-emerald-700 dark:text-emerald-300"
                        : "text-rose-700 dark:text-rose-300"
                    }`}>
                      {recognitionOutcome === "correct" ? <CheckCircle2 size={18} /> : <X size={18} />}
                      {recognitionOutcome === "correct"
                        ? `Correct! ${activeRecognitionCard.correct} — +10 XP`
                        : recognitionOutcome === "timeout"
                          ? `Time’s up! The answer is ${activeRecognitionCard.correct}.`
                          : `Not quite. The answer is ${activeRecognitionCard.correct}.`}
                    </p>
                    <button
                      type="button"
                      onClick={nextRecognitionRound}
                      className={`${buttonClass} inline-flex items-center gap-1.5`}
                    >
                      {recognitionIndex + 1 >= recognitionOrder.length ? "See results" : "Next round"}
                      <ChevronRight size={16} />
                    </button>
                  </motion.div>
                )}
              </div>
            )}

            {recognitionStatus === "complete" && (
              <motion.div
                initial={{ opacity: shouldReduceMotion ? 1 : 0, y: shouldReduceMotion ? 0 : 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: shouldReduceMotion ? 0 : 0.25 }}
                className="mt-5 rounded-[24px] bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-700 p-6 text-center text-white sm:p-8"
              >
                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15">
                  <Trophy size={27} aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-2xl font-extrabold">Round complete!</h3>
                <p className="mx-auto mt-2 max-w-md text-sm text-indigo-100">
                  You got {recognitionScore} of {recognitionOrder.length} right, earned {recognitionXp} XP,
                  and hit a best streak of {recognitionBestStreak}.
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  <GameStat icon={Flame} label="best streak" value={recognitionBestStreak} tone="amber" />
                  <GameStat icon={Star} label="XP" value={recognitionXp} tone="emerald" />
                </div>
                <button
                  type="button"
                  onClick={startRecognition}
                  className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-white px-5 text-sm font-extrabold text-indigo-800 transition hover:bg-indigo-50"
                >
                  <Play size={16} /> Play again
                </button>
              </motion.div>
            )}
          </section>

          <section id="character-spotlight" className={`${cardClass} ui-card-accent`}>
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white text-indigo-700 dark:bg-white/10 dark:text-indigo-300">
                <Sparkles size={19} />
              </span>
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                  Bible character spotlight
                </p>
                <h2 className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white">
                  {spotlightOfDay.name}: {spotlightOfDay.title}
                </h2>
                <p className="mt-1 text-xs font-bold text-slate-500 dark:text-slate-400">
                  {spotlightOfDay.reference}
                </p>
              </div>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              {spotlightOfDay.detail}
            </p>
            <p className="mt-3 text-sm font-bold text-indigo-800 dark:text-indigo-200">
              Reflect: {spotlightOfDay.prompt}
            </p>
          </section>

          <section id="guess-character" className={cardClass}>
            <SectionHeading
              title="Guess the Bible character"
              subtitle="Who hid the Israelite spies in Jericho?"
            />
            <div className="mt-4 flex flex-wrap gap-2">
              {["Rahab", "Deborah", "Hannah", "Miriam"].map((answer) => (
                <button
                  key={answer}
                  type="button"
                  onClick={() => setGuessAnswer(answer)}
                  className={`${guessAnswer === answer ? buttonClass : secondaryButtonClass}`}
                >
                  {answer}
                </button>
              ))}
            </div>
            {guessAnswer && (
              <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
                {guessAnswer === "Rahab"
                  ? "Correct — Rahab sheltered the spies (Joshua 2)."
                  : "Not this time. Read Joshua 2 and try again."}
              </p>
            )}
          </section>

          <section id="scripture-puzzle" className={cardClass}>
            <SectionHeading
              title="Scripture puzzle"
              subtitle="Tap the words in the order they appear in Psalm 119:105."
            />
            <div className="mt-4 flex min-h-12 flex-wrap gap-2 rounded-2xl bg-slate-50 p-3 dark:bg-white/[0.04]">
              {puzzleOrder.map((word, index) => (
                <span key={`${word}-${index}`} className="rounded-full bg-indigo-100 px-3 py-1.5 text-sm font-bold text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200">
                  {word}
                </span>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {scrambledPuzzle.map((word, index) => {
                const used = puzzleOrder.filter((item) => item === word).length;
                const occurrences = scrambledPuzzle.slice(0, index).filter((item) => item === word).length;
                const selected = used > occurrences;
                return (
                  <button
                    key={`${word}-${index}`}
                    type="button"
                    disabled={selected || puzzleComplete}
                    onClick={() => choosePuzzleWord(word)}
                    className={secondaryButtonClass}
                  >
                    {word}
                  </button>
                );
              })}
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button type="button" disabled={!puzzleComplete} onClick={checkPuzzle} className={buttonClass}>
                Check order
              </button>
              <button type="button" onClick={resetPuzzle} className={secondaryButtonClass}>
                Start over
              </button>
              {puzzleFeedback && <span className="text-sm font-semibold text-slate-600 dark:text-slate-300">{puzzleFeedback}</span>}
            </div>
          </section>

          <section id="bible-sorting" className={cardClass}>
            <SectionHeading
              title="Bible sorting"
              subtitle="Choose whether each book is in the Old or New Testament."
            />
            <div className="mt-4 space-y-3">
              {sortingCards.map(([book, correct]) => (
                <div key={book} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-50 px-4 py-3 dark:bg-white/[0.04]">
                  <span className="font-bold text-slate-900 dark:text-white">{book}</span>
                  <div className="flex gap-2">
                    {["Old Testament", "New Testament"].map((answer) => (
                      <button
                        key={answer}
                        type="button"
                        onClick={() => setSortingAnswers((current) => ({ ...current, [book]: answer }))}
                        className={`rounded-full px-3 py-1.5 text-xs font-bold ${
                          sortingAnswers[book] === answer
                            ? answer === correct
                              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"
                              : "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-200"
                            : "border border-slate-200 text-slate-600 dark:border-white/10 dark:text-slate-300"
                        }`}
                      >
                        {answer}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-3 text-sm font-semibold text-slate-600 dark:text-slate-300">
              {Object.keys(sortingAnswers).length === sortingCards.length
                ? `${sortingCards.filter(([book, answer]) => sortingAnswers[book] === answer).length} of ${sortingCards.length} correct`
                : "Your score appears when all four are sorted."}
            </p>
          </section>

          <section id="prayer-warrior" className={cardClass}>
            <SectionHeading
              title="Prayer warrior"
              subtitle="Keep prayer requests here and mark them as you pray."
            />
            <p className="text-xs font-bold text-indigo-700 dark:text-indigo-300">
              {personalSyncStatus === "syncing"
                ? "Syncing to your account..."
                : personalSyncStatus === "error"
                  ? "Saved on this device; cloud sync will retry on your next change."
                  : "Synced to your account"}
            </p>
            {storageError && (
              <p role="alert" className="mt-3 text-sm font-semibold text-rose-700 dark:text-rose-300">
                {storageError}
              </p>
            )}
            {prayerState.error && (
              <p role="alert" className="mt-3 text-sm font-semibold text-rose-700 dark:text-rose-300">
                {prayerState.error}
              </p>
            )}
            <form onSubmit={addPrayerRequest} className="mt-4 flex flex-col gap-2 sm:flex-row">
              <input
                value={prayerDraft}
                onChange={(event) => setPrayerDraft(event.target.value)}
                maxLength={500}
                placeholder="Add a prayer request"
                className="ui-input min-h-11 flex-1 px-4 text-sm"
              />
              <button type="submit" disabled={!prayerDraft.trim()} className={`${buttonClass} inline-flex items-center justify-center gap-2`}>
                <Send size={15} /> Add request
              </button>
            </form>
            <div className="mt-4 space-y-2">
              {prayerState.value.map((item) => (
                <article key={item.id} className="flex items-start gap-3 rounded-2xl bg-slate-50 p-3 dark:bg-white/[0.04]">
                  <button
                    type="button"
                    aria-label={item.prayed ? "Mark prayer as not prayed" : "Mark prayer as prayed"}
                    aria-pressed={item.prayed}
                    onClick={() => setPrayerState((current) => ({
                      ...current,
                      value: current.value.map((entry) => entry.id === item.id ? { ...entry, prayed: !entry.prayed } : entry),
                    }))}
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                      item.prayed ? "border-emerald-600 bg-emerald-600 text-white" : "border-slate-300 text-transparent dark:border-slate-600"
                    }`}
                  >
                    <Check size={14} />
                  </button>
                  <p className={`flex-1 text-sm leading-relaxed ${item.prayed ? "text-slate-400 line-through" : "text-slate-700 dark:text-slate-200"}`}>
                    {item.body}
                  </p>
                  <button
                    type="button"
                    onClick={() => setPrayerState((current) => ({
                      ...current,
                      value: current.value.filter((entry) => entry.id !== item.id),
                    }))}
                    className="text-xs font-bold text-rose-600 hover:underline dark:text-rose-300"
                  >
                    Remove
                  </button>
                </article>
              ))}
              {prayerState.value.length === 0 && !prayerState.error && (
                <p className="rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-500 dark:bg-white/[0.04] dark:text-slate-400">
                  No prayer requests saved yet.
                </p>
              )}
            </div>
          </section>

          <section id="sermon-review" className={cardClass}>
            <SectionHeading
              title="After-service sermon review & meditation"
              subtitle="Capture what stood out and how you want to respond."
            />
            {reviewState.error && (
              <p role="alert" className="mt-3 text-sm font-semibold text-rose-700 dark:text-rose-300">
                {reviewState.error}
              </p>
            )}
            <form onSubmit={saveSermonReview} className="mt-4 grid gap-3 sm:grid-cols-2">
              {[
                ["sermon", "Sermon title", true],
                ["speaker", "Speaker", false],
                ["scripture", "Scripture reference", false],
                ["action", "One action to take", false],
              ].map(([key, label, required]) => (
                <label key={key} className="text-sm font-bold text-slate-700 dark:text-slate-200">
                  {label}
                  <input
                    value={reviewDraft[key]}
                    onChange={(event) => setReviewDraft((current) => ({ ...current, [key]: event.target.value }))}
                    maxLength={200}
                    required={required}
                    className="ui-input mt-1.5 min-h-11 w-full px-3 text-sm font-normal"
                  />
                </label>
              ))}
              <label className="text-sm font-bold text-slate-700 dark:text-slate-200 sm:col-span-2">
                Reflection and meditation
                <textarea
                  value={reviewDraft.reflection}
                  onChange={(event) => setReviewDraft((current) => ({ ...current, reflection: event.target.value }))}
                  maxLength={3000}
                  required
                  rows={4}
                  className="ui-input mt-1.5 w-full resize-y px-3 py-2 text-sm font-normal"
                />
              </label>
              <button type="submit" className={`${buttonClass} sm:col-span-2 sm:justify-self-start`}>
                Save reflection
              </button>
            </form>
            <div className="mt-5 space-y-3">
              {reviewState.value.map((review) => (
                <article key={review.id} className="rounded-2xl bg-slate-50 p-4 dark:bg-white/[0.04]">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-slate-900 dark:text-white">{review.sermon}</h3>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {[review.speaker, review.scripture].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setReviewState((current) => ({
                        ...current,
                        value: current.value.filter((entry) => entry.id !== review.id),
                      }))}
                      className="text-xs font-bold text-rose-600 hover:underline dark:text-rose-300"
                    >
                      Remove
                    </button>
                  </div>
                  <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-700 dark:text-slate-300">{review.reflection}</p>
                  {review.action && <p className="mt-2 text-sm font-semibold text-indigo-700 dark:text-indigo-300">Next step: {review.action}</p>}
                </article>
              ))}
            </div>
          </section>

          <section id="daily-verse" className={`${cardClass} overflow-hidden`}>
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                <BookOpen size={19} />
              </span>
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                  Daily Bible verse
                </p>
                <h2 className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white">
                  {verse.reference}
                </h2>
              </div>
            </div>
            <blockquote className="mt-4 text-lg font-semibold leading-relaxed text-slate-800 dark:text-slate-100">
              “{verse.text}”
            </blockquote>
            <p className="mt-3 flex items-start gap-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              <Lightbulb size={17} className="mt-0.5 shrink-0 text-amber-500" />
              {verse.thought}
            </p>
            <a
              href={`https://www.biblegateway.com/passage/?search=${encodeURIComponent(verse.reference)}&version=KJV`}
              target="_blank"
              rel="noreferrer"
              className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-indigo-700 hover:underline dark:text-indigo-300"
            >
              Read the passage <ArrowRight size={15} />
            </a>
          </section>

          <p className="flex items-start gap-2 rounded-2xl border border-indigo-100 bg-indigo-50 p-4 text-sm leading-relaxed text-indigo-900 dark:border-indigo-800/50 dark:bg-indigo-950/40 dark:text-indigo-100">
            <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
            Prayer requests and sermon reflections are synced to your account
            browser on this device. Do not save private information you would
            not want someone else using this device to see.
          </p>
          <Link to="/more" className="inline-flex items-center gap-2 text-sm font-bold text-indigo-700 dark:text-indigo-300">
            More tools and community <MessageCircle size={16} />
          </Link>
          </>
          */}
        </main>
      </div>
      <Navibar />
    </div>
  );
}
