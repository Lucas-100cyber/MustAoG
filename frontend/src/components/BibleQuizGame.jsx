import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Heart,
  Pause,
  Play,
  RotateCw,
  Volume2,
  Trophy,
} from "lucide-react";
import useAuth from "../context/useAuth.js";
import {
  awardLearningXp,
  getLearningGameStats,
} from "../lib/authApi.js";

const ROUND_TIME = 60;
const BEST_SCORE_KEY = "hc_bible_best";

const questions = [
  { q: "Who built the ark to survive the great flood?", a: "Noah", opts: ["Noah", "Moses", "Abraham", "David"], ref: "Genesis 6:14", cat: "OT" },
  { q: "Who led the Israelites out of Egypt?", a: "Moses", opts: ["Moses", "Joshua", "Aaron", "Joseph"], ref: "Exodus 3:10", cat: "OT" },
  { q: "Who defeated the giant Goliath with a sling?", a: "David", opts: ["David", "Saul", "Samson", "Gideon"], ref: "1 Samuel 17:49", cat: "OT" },
  { q: "Which prophet was swallowed by a great fish?", a: "Jonah", opts: ["Jonah", "Elijah", "Elisha", "Isaiah"], ref: "Jonah 1:17", cat: "OT" },
  { q: "Who was thrown into a den of lions?", a: "Daniel", opts: ["Daniel", "Ezekiel", "Jeremiah", "Nehemiah"], ref: "Daniel 6:16", cat: "OT" },
  { q: "What is the first book of the Bible?", a: "Genesis", opts: ["Genesis", "Exodus", "Psalms", "Leviticus"], ref: "Old Testament", cat: "OT" },
  { q: "Who was given a coat of many colors?", a: "Joseph", opts: ["Joseph", "Jacob", "Benjamin", "Isaac"], ref: "Genesis 37:3", cat: "OT" },
  { q: "Whose strength was in his uncut hair?", a: "Samson", opts: ["Samson", "Gideon", "Solomon", "Samuel"], ref: "Judges 16:17", cat: "OT" },
  { q: "Which king was famous for his great wisdom?", a: "Solomon", opts: ["Solomon", "David", "Josiah", "Hezekiah"], ref: "1 Kings 3:12", cat: "OT" },
  { q: "What city's walls fell after marching 7 days?", a: "Jericho", opts: ["Jericho", "Babylon", "Jerusalem", "Nineveh"], ref: "Joshua 6:20", cat: "OT" },
  { q: "Who parted the Red Sea?", a: "Moses", opts: ["Moses", "Elijah", "Joshua", "Noah"], ref: "Exodus 14:21", cat: "OT" },
  { q: "Who was the first woman?", a: "Eve", opts: ["Eve", "Sarah", "Rebekah", "Ruth"], ref: "Genesis 3:20", cat: "OT" },
  { q: "On which mountain did Moses receive the 10 Commandments?", a: "Mount Sinai", opts: ["Mount Sinai", "Mount Carmel", "Mount Zion", "Mount Ararat"], ref: "Exodus 19:20", cat: "OT" },
  { q: "Which queen saved her people from Haman's plot?", a: "Esther", opts: ["Esther", "Ruth", "Deborah", "Naomi"], ref: "Esther 7:3", cat: "OT" },
  { q: "Who wrote most of the Psalms?", a: "David", opts: ["David", "Solomon", "Asaph", "Moses"], ref: "Book of Psalms", cat: "OT" },
  { q: "Which river did Naaman wash in to be healed?", a: "Jordan", opts: ["Jordan", "Nile", "Euphrates", "Tigris"], ref: "2 Kings 5:14", cat: "OT" },
  { q: "Who was Abraham's promised son?", a: "Isaac", opts: ["Isaac", "Ishmael", "Jacob", "Esau"], ref: "Genesis 21:3", cat: "OT" },
  { q: "Which prophet was taken to heaven in a whirlwind?", a: "Elijah", opts: ["Elijah", "Elisha", "Isaiah", "Samuel"], ref: "2 Kings 2:11", cat: "OT" },
  { q: "Where was Jesus born?", a: "Bethlehem", opts: ["Bethlehem", "Nazareth", "Jerusalem", "Capernaum"], ref: "Luke 2:4-7", cat: "NT" },
  { q: "Who baptized Jesus in the Jordan River?", a: "John the Baptist", opts: ["John the Baptist", "Peter", "Andrew", "James"], ref: "Matthew 3:13", cat: "NT" },
  { q: "How many disciples did Jesus choose?", a: "12", opts: ["12", "10", "7", "70"], ref: "Luke 6:13", cat: "NT" },
  { q: "Which disciple walked on water toward Jesus?", a: "Peter", opts: ["Peter", "John", "Thomas", "Matthew"], ref: "Matthew 14:29", cat: "NT" },
  { q: "What was Jesus' first recorded miracle?", a: "Water into wine", opts: ["Water into wine", "Feeding 5,000", "Healing a leper", "Calming the storm"], ref: "John 2:1-11", cat: "NT" },
  { q: "Which disciple betrayed Jesus for 30 pieces of silver?", a: "Judas Iscariot", opts: ["Judas Iscariot", "Thomas", "Peter", "Philip"], ref: "Matthew 26:15", cat: "NT" },
  { q: "What is the last book of the Bible?", a: "Revelation", opts: ["Revelation", "Jude", "Acts", "Hebrews"], ref: "New Testament", cat: "NT" },
  { q: "Which disciple doubted Jesus' resurrection?", a: "Thomas", opts: ["Thomas", "Peter", "Andrew", "Judas"], ref: "John 20:25", cat: "NT" },
  { q: "Who wrote most of the New Testament epistles?", a: "Paul", opts: ["Paul", "Peter", "John", "Luke"], ref: "Romans-Philemon", cat: "NT" },
  { q: "What was Matthew's job before following Jesus?", a: "Tax collector", opts: ["Tax collector", "Fisherman", "Carpenter", "Doctor"], ref: "Matthew 9:9", cat: "NT" },
  { q: "Who climbed a sycamore tree to see Jesus?", a: "Zacchaeus", opts: ["Zacchaeus", "Nicodemus", "Lazarus", "Bartimaeus"], ref: "Luke 19:4", cat: "NT" },
  { q: "Which Gospel writer was a physician?", a: "Luke", opts: ["Luke", "Mark", "Matthew", "John"], ref: "Colossians 4:14", cat: "NT" },
  { q: "How many days was Lazarus dead before Jesus raised him?", a: "4 days", opts: ["4 days", "3 days", "2 days", "7 days"], ref: "John 11:39", cat: "NT" },
  { q: "On which day did Jesus rise from the dead?", a: "Third day", opts: ["Third day", "Second day", "Seventh day", "Fourth day"], ref: "1 Corinthians 15:4", cat: "NT" },
  { q: "What is the shortest verse in the Bible?", a: "Jesus wept.", opts: ["Jesus wept.", "Pray continually.", "Rejoice always.", "God is love."], ref: "John 11:35", cat: "NT" },
  { q: "Who denied Jesus three times before the rooster crowed?", a: "Peter", opts: ["Peter", "John", "James", "Judas"], ref: "Luke 22:61", cat: "NT" },
  { q: "On what road was Saul converted to Christianity?", a: "Damascus road", opts: ["Damascus road", "Jericho road", "Emmaus road", "Bethlehem road"], ref: "Acts 9:3", cat: "NT" },
  { q: "Who led the church at Pentecost?", a: "Peter", opts: ["Peter", "Paul", "Stephen", "Barnabas"], ref: "Acts 2:14", cat: "NT" },
];

function shuffle(items) {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[swapIndex]] = [copy[swapIndex], copy[index]];
  }
  return copy;
}

export default function BibleQuizGame({ onExit }) {
  const { applyActivityStats } = useAuth();
  const [screen, setScreen] = useState("start");
  const [category, setCategory] = useState("all");
  const [showRef, setShowRef] = useState(true);
  const [soundOn, setSoundOn] = useState(true);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [totalAnswered, setTotalAnswered] = useState(0);
  const [lives, setLives] = useState(3);
  const [timeLeft, setTimeLeft] = useState(ROUND_TIME);
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [choices, setChoices] = useState([]);
  const [locked, setLocked] = useState(false);
  const [answerState, setAnswerState] = useState({});
  const [pointsText, setPointsText] = useState("");
  const [resultReason, setResultReason] = useState("Time's Up!");
  const [paused, setPaused] = useState(false);
  const [bestScore, setBestScore] = useState(() => {
    try {
      return Number(localStorage.getItem(BEST_SCORE_KEY) || 0);
    } catch {
      return 0;
    }
  });
  const poolRef = useRef([]);
  const timerRef = useRef(null);
  const questionTimerRef = useRef(null);
  const audioRef = useRef(null);
  const scoreRef = useRef(0);
  const streakRef = useRef(0);
  const maxStreakRef = useRef(0);
  const awardedRef = useRef(false);
  const pausedRef = useRef(false);

  useEffect(() => {
    getLearningGameStats("bible-quiz")
      .then((stats) => {
        setStreak(stats.streak);
        streakRef.current = stats.streak;
        setMaxStreak((current) => Math.max(current, stats.bestStreak));
        maxStreakRef.current = stats.bestStreak;
        setBestScore((current) => Math.max(current, stats.xp));
      })
      .catch(() => {});
  }, []);

  const playTone = (type) => {
    if (!soundOn) return;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      if (!audioRef.current) audioRef.current = new AudioContext();
      const context = audioRef.current;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const now = context.currentTime;
      if (type === "wrong") {
        oscillator.type = "triangle";
        oscillator.frequency.setValueAtTime(220, now);
        oscillator.frequency.linearRampToValueAtTime(140, now + 0.22);
        gain.gain.setValueAtTime(0.25, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.28);
        oscillator.connect(gain);
        gain.connect(context.destination);
        oscillator.start(now);
        oscillator.stop(now + 0.28);
      } else {
        oscillator.type = "sine";
        oscillator.connect(gain);
        gain.connect(context.destination);
        oscillator.frequency.setValueAtTime(523.25, now);
        oscillator.frequency.exponentialRampToValueAtTime(880, now + 0.12);
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.18);
        oscillator.start(now);
        oscillator.stop(now + 0.18);
      }
    } catch {
      // Audio is optional.
    }
  };

  const speakQuestion = () => {
    if (!soundOn || !currentQuestion || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(currentQuestion.q);
    utterance.lang = "en-US";
    utterance.rate = 1.05;
    window.speechSynthesis.speak(utterance);
  };

  const nextQuestion = (pool = poolRef.current) => {
    if (!pool.length) return;
    setLocked(false);
    setAnswerState({});
    setPointsText("");
    let next;
    do {
      next = pool[Math.floor(Math.random() * pool.length)];
    } while (pool.length > 1 && next.q === currentQuestion?.q);
    setCurrentQuestion(next);
    setChoices(shuffle(next.opts));
  };

  const endGame = async (reason) => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (questionTimerRef.current) clearTimeout(questionTimerRef.current);
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setResultReason(reason);
    if (scoreRef.current > bestScore) {
      setBestScore(scoreRef.current);
      try {
        localStorage.setItem(BEST_SCORE_KEY, String(scoreRef.current));
      } catch {
        // Best score storage is optional.
      }
    }
    if (!awardedRef.current && scoreRef.current > 0) {
      awardedRef.current = true;
      try {
        const stats = await awardLearningXp(
          scoreRef.current,
          maxStreakRef.current,
          "bible-quiz",
        );
        applyActivityStats?.(stats);
      } catch {
        // XP award is not allowed to block the game result.
      }
    }
    setScreen("result");
  };

  useEffect(() => {
    if (screen !== "game") return undefined;
    timerRef.current = window.setInterval(() => {
      if (pausedRef.current) return;
      setTimeLeft((value) => {
        const next = Math.max(0, value - 0.1);
        if (next <= 0) {
          window.clearInterval(timerRef.current);
          endGame("Time's Up!");
        }
        return next;
      });
    }, 100);
    return () => window.clearInterval(timerRef.current);
  }, [screen]);

  useEffect(() => () => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (questionTimerRef.current) clearTimeout(questionTimerRef.current);
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  }, []);

  const startGame = () => {
    const pool = category === "all"
      ? [...questions]
      : questions.filter((question) => question.cat === category);
    poolRef.current = pool;
    setScore(0);
    setStreak(0);
    setMaxStreak(0);
    setCorrectCount(0);
    setTotalAnswered(0);
    setLives(3);
    setTimeLeft(ROUND_TIME);
    setLocked(false);
    setAnswerState({});
    setPaused(false);
    pausedRef.current = false;
    scoreRef.current = 0;
    streakRef.current = 0;
    maxStreakRef.current = 0;
    awardedRef.current = false;
    setScreen("game");
    nextQuestion(pool);
  };

  const handleAnswer = (answer) => {
    if (locked || !currentQuestion) return;
    setLocked(true);
    setTotalAnswered((value) => value + 1);
    const correct = answer === currentQuestion.a;
    if (correct) {
      setCorrectCount((value) => value + 1);
      const nextStreak = streak + 1;
      setMaxStreak((current) => Math.max(current, nextStreak));
      const multiplier = nextStreak >= 10 ? 3 : nextStreak >= 5 ? 2 : 1;
      const nextScore = scoreRef.current + 10 * multiplier;
      scoreRef.current = nextScore;
      setScore(nextScore);
      setStreak(nextStreak);
      streakRef.current = nextStreak;
      maxStreakRef.current = Math.max(maxStreakRef.current, nextStreak);
      setAnswerState({ [answer]: "correct" });
      setPointsText(`+${10 * multiplier}`);
      playTone("correct");
      questionTimerRef.current = window.setTimeout(() => nextQuestion(), 320);
    } else {
      setStreak(0);
      streakRef.current = 0;
      setLives((value) => {
        const next = value - 1;
        if (next <= 0) {
          questionTimerRef.current = window.setTimeout(() => endGame("Out of Hearts!"), 550);
        } else {
          questionTimerRef.current = window.setTimeout(() => nextQuestion(), 700);
        }
        return next;
      });
      setAnswerState({
        [answer]: "wrong",
        [currentQuestion.a]: "correct",
      });
      setPointsText("-1 Heart");
      playTone("wrong");
    }
  };

  const quitGame = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (questionTimerRef.current) clearTimeout(questionTimerRef.current);
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    if (typeof onExit === "function") onExit();
    else setScreen("start");
  };

  const accuracy = totalAnswered > 0
    ? Math.round((correctCount / totalAnswered) * 100)
    : 0;
  const multiplier = streak >= 10 ? 3 : streak >= 5 ? 2 : 1;
  const timerPercent = Math.max(0, (timeLeft / ROUND_TIME) * 100);
  const timerColor = timerPercent < 25
    ? "bg-rose-500"
    : timerPercent < 50
      ? "bg-amber-400"
      : "bg-emerald-500";

  return (
    <div className="fixed inset-0 z-[70] flex w-full flex-col overflow-hidden bg-[var(--app-bg)] text-[var(--app-text)] transition-colors">
      {screen === "start" && (
        <section className="flex min-h-[100dvh] flex-col justify-between px-5 py-7 text-center sm:px-7 lg:px-12 lg:py-9">
          <button
            type="button"
            onClick={quitGame}
            className="absolute left-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full text-[var(--app-muted)] transition hover:bg-indigo-50 hover:text-indigo-700 dark:hover:bg-white/10 dark:hover:text-white"
            aria-label="Exit Bible quiz"
          >
            <ArrowLeft size={22} />
          </button>
          <div>
            <span className="inline-flex rounded-full bg-rose-100 px-4 py-1.5 text-xs font-black uppercase tracking-wider text-rose-600 dark:bg-rose-500/15 dark:text-rose-300">
              Bible Game Center
            </span>
            <div className="mx-auto mt-5 flex h-24 w-24 items-center justify-center rounded-[26px] bg-rose-500 text-5xl shadow-[0_8px_0_#c83e38,0_16px_24px_rgba(234,82,75,.3)]">
              📖
            </div>
            <h1 className="mt-5 text-3xl font-black tracking-tight text-[var(--app-text)]">Rapid Bible Quiz</h1>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-[var(--app-muted)]">
              Test your scripture knowledge as fast as you can before time runs out!
            </p>
          </div>

          <div className="rounded-[20px] border-2 border-[var(--app-border)] bg-[var(--app-surface)] p-4 text-left">
            <div className="flex items-center justify-between border-b border-[var(--app-border)] pb-3">
              <span className="text-sm font-black">Testament</span>
              <div className="flex gap-1.5">
                {[
                  ["all", "Mix"],
                  ["OT", "Old T."],
                  ["NT", "New T."],
                ].map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setCategory(value)}
                    className={`rounded-xl border-2 px-3 py-1.5 text-xs font-black ${
                      category === value
                        ? "border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300"
                        : "border-[var(--app-border)] bg-[var(--app-surface)] text-[var(--app-muted)] hover:text-[var(--app-text)]"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <ToggleRow label="Show Verse Hint" checked={showRef} onChange={setShowRef} />
            <ToggleRow label="Sound & Speech" checked={soundOn} onChange={setSoundOn} />
          </div>

          <div>
            <button
              type="button"
              onClick={startGame}
              className="h-14 w-full rounded-[18px] bg-emerald-500 text-base font-black uppercase tracking-wide text-white shadow-[0_5px_0_#46a302] active:translate-y-1 active:shadow-[0_1px_0_#46a302]"
            >
              Start Challenge
            </button>
            <p className="mt-4 text-sm font-bold text-[var(--app-muted)]">
              Best Score: <span className="text-[var(--app-text)]">{bestScore}</span>
            </p>
          </div>
        </section>
      )}

      {screen === "game" && currentQuestion && (
        <section className="flex min-h-[100dvh] flex-col bg-[var(--app-bg)]">
          <div className="flex items-center gap-3 border-b border-[var(--app-border)] bg-[var(--app-surface)] px-4 py-3">
            <button
              type="button"
              onClick={() => {
                pausedRef.current = true;
                setPaused(true);
              }}
              className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-[var(--app-border)] bg-[var(--app-surface)] text-[var(--app-text)] shadow-sm transition hover:border-indigo-300 hover:text-indigo-600 dark:hover:border-indigo-500/50 dark:hover:text-indigo-300"
              aria-label="Pause Bible quiz"
            >
              <Pause size={18} fill="currentColor" />
            </button>
            <div className="flex-1">
              <div className="h-3.5 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                <div className={`h-full rounded-full transition-all duration-100 ${timerColor}`} style={{ width: `${timerPercent}%` }} />
              </div>
              <div className="mt-1 flex justify-between text-xs font-black text-[var(--app-muted)]">
                <span>{Math.ceil(timeLeft)}s</span>
                <span className={multiplier > 1 ? "text-rose-500" : ""}>{multiplier}x</span>
              </div>
            </div>
            <div className="min-w-12 text-right text-lg font-black text-rose-500">{score}</div>
          </div>

          <div className="flex items-center justify-between px-5 pt-3">
            <div className="flex gap-1">
              {[0, 1, 2].map((index) => (
                <Heart
                  key={index}
                  size={21}
                  className={index < lives ? "fill-rose-500 text-rose-500" : "text-slate-300 dark:text-slate-600"}
                />
              ))}
            </div>
            {streak >= 3 && (
              <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-black text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
                🔥 {streak} Streak!
              </span>
            )}
          </div>

          <div className="flex flex-1 items-center justify-center px-5 py-4">
            <motion.div
              key={currentQuestion.q}
              initial={{ y: 18, scale: 0.96, opacity: 0 }}
              animate={{ y: 0, scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 300, damping: 24 }}
              className="relative w-full rounded-[28px] border-2 border-[var(--app-border)] bg-[var(--app-surface)] px-5 pb-7 pt-12 text-center shadow-[0_8px_24px_rgba(0,0,0,.06)] lg:px-8"
            >
              <button
                type="button"
                onClick={speakQuestion}
                className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full border-2 border-[var(--app-border)] text-indigo-600 dark:text-indigo-300"
                aria-label="Read question aloud"
              >
                <Volume2 size={18} />
              </button>
              <AnimatePresence>
              {pointsText && (
                <motion.p
                  initial={{ y: 8, scale: 0.7, opacity: 0 }}
                  animate={{ y: -8, scale: 1, opacity: 1 }}
                  exit={{ y: -18, opacity: 0 }}
                  className={`absolute left-1/2 top-2 -translate-x-1/2 text-lg font-black ${pointsText.startsWith("-") ? "text-rose-500" : "text-emerald-500"}`}
                >
                  {pointsText}
                </motion.p>
              )}
              </AnimatePresence>
              <p className="text-xl font-black leading-snug text-[var(--app-text)] lg:text-2xl">{currentQuestion.q}</p>
              {showRef && (
                <span className="mt-4 inline-flex rounded-xl bg-indigo-50 px-3 py-1 text-xs font-black text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                  {currentQuestion.ref}
                </span>
              )}
            </motion.div>
          </div>

          <div className="grid grid-cols-1 gap-3 px-5 pb-6 sm:grid-cols-2 lg:px-8">
            {choices.map((choice) => {
              const state = answerState[choice];
              return (
                <motion.button
                  key={choice}
                  type="button"
                  onClick={() => handleAnswer(choice)}
                  disabled={locked}
                  whileTap={{ y: 3, scale: 0.98 }}
                  animate={
                    state === "correct"
                      ? { scale: [1, 1.03, 1] }
                      : state === "wrong"
                        ? { x: [0, -8, 8, -5, 5, 0] }
                        : {}
                  }
                  className={`min-h-16 rounded-[18px] border-2 px-3 py-3 text-sm font-black shadow-[0_4px_0_#e5e8ec] dark:shadow-[0_4px_0_rgba(0,0,0,0.35)] sm:min-h-20 lg:text-base ${
                    state === "correct"
                      ? "border-emerald-600 bg-emerald-500 text-white shadow-[0_4px_0_#46a302]"
                      : state === "wrong"
                        ? "border-rose-700 bg-rose-500 text-white shadow-[0_4px_0_#c83e38]"
                        : "border-[var(--app-border)] bg-[var(--app-surface)] text-[var(--app-text)]"
                  }`}
                >
                  {choice}
                </motion.button>
              );
            })}
          </div>
        </section>
      )}

      <AnimatePresence>
        {paused && screen === "game" && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[80] flex flex-col items-center justify-center gap-3 bg-[#081810]/78 px-7 backdrop-blur-[5px]"
          >
            <motion.h2
              initial={{ y: -12, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              className="mb-1 text-[26px] font-black text-white"
            >
              Paused
            </motion.h2>
            <motion.button
              initial={{ y: 16, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.05 }}
              type="button"
              onClick={() => {
                pausedRef.current = false;
                setPaused(false);
              }}
              className="flex h-14 w-full max-w-sm items-center justify-center gap-2 rounded-full bg-[#22c55e] text-base font-black text-[#062814] shadow-[0_5px_0_#15803d]"
            >
              <Play size={18} fill="currentColor" />
              Resume
            </motion.button>
            <motion.button
              initial={{ y: 16, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.1 }}
              type="button"
              onClick={startGame}
              className="flex h-12 w-full max-w-sm items-center justify-center gap-2 rounded-full border-2 border-white/25 bg-white/[0.08] text-[15px] font-black text-white"
            >
              <RotateCw size={17} />
              Restart
            </motion.button>
            <motion.button
              initial={{ y: 16, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.15 }}
              type="button"
              onClick={quitGame}
              className="flex h-12 w-full max-w-sm items-center justify-center gap-2 rounded-full border-2 border-white/25 bg-white/[0.08] text-[15px] font-black text-white"
            >
              <ArrowLeft size={17} />
              Menu
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>

      {screen === "result" && (
        <section className="flex min-h-[100dvh] flex-col justify-between px-5 py-8 text-center lg:px-10">
          <div>
            <Trophy size={72} className="mx-auto text-amber-500" strokeWidth={1.8} />
            <h2 className="mt-3 text-2xl font-black text-[var(--app-text)]">
              {score > 0 && score >= bestScore ? "New Record!" : resultReason}
            </h2>
            <p className="mt-2 text-sm text-[var(--app-muted)]">Well done, good and faithful player!</p>
            <p className="mt-5 text-6xl font-black leading-none text-rose-500">{score}</p>
            <p className="mt-2 text-xs font-black uppercase text-[var(--app-muted)]">Points</p>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <ResultStat value={correctCount} label="Correct" />
            <ResultStat value={`${accuracy}%`} label="Accuracy" />
            <ResultStat value={maxStreak} label="Max Streak" />
          </div>

          <div>
            <button
              type="button"
              onClick={startGame}
              className="flex h-14 w-full items-center justify-center gap-2 rounded-[18px] bg-emerald-500 text-base font-black uppercase text-white shadow-[0_5px_0_#46a302]"
            >
              <RotateCw size={18} />
              Play Again
            </button>
            <button
              type="button"
              onClick={typeof onExit === "function" ? onExit : () => setScreen("start")}
              className="mt-3 h-12 w-full rounded-[18px] border-2 border-[var(--app-border)] bg-[var(--app-surface)] text-sm font-black text-[var(--app-text)]"
            >
              Back to Menu
            </button>
          </div>
        </section>
      )}
    </div>
  );
}

function ToggleRow({ label, checked, onChange }) {
  return (
    <div className="flex items-center justify-between border-b border-[var(--app-border)] py-3 last:border-b-0">
      <span className="text-sm font-black">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-7 w-12 rounded-full transition ${checked ? "bg-emerald-500" : "bg-slate-300 dark:bg-slate-600"}`}
      >
        <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition ${checked ? "left-5" : "left-0.5"}`} />
      </button>
    </div>
  );
}

function ResultStat({ value, label }) {
  return (
    <div className="rounded-2xl border-2 border-[var(--app-border)] bg-[var(--app-surface)] px-2 py-4">
      <p className="text-xl font-black text-[var(--app-text)]">{value}</p>
      <p className="mt-1 text-[10px] font-black uppercase text-[var(--app-muted)]">{label}</p>
    </div>
  );
}
