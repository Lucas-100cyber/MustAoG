import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Check,
  Flame,
  RotateCw,
  Star,
  Trophy,
  X,
  Zap,
} from "lucide-react";
import useAuth from "../context/useAuth.js";
import {
  awardLearningXp,
  getLearningGameStats,
} from "../lib/authApi.js";

const cards = [
  {
    question: "Which early church leader was known as “son of encouragement”?",
    answer: "Barnabas",
    reference: "Acts 4:36",
  },
  {
    question: "Which shepherd boy defeated Goliath?",
    answer: "David",
    reference: "1 Samuel 17",
  },
  {
    question: "Who was swallowed by a great fish?",
    answer: "Jonah",
    reference: "Jonah 1–2",
  },
  {
    question: "Which queen risked her life to speak for her people?",
    answer: "Esther",
    reference: "Esther 4–5",
  },
  {
    question: "Who led Israel across the Jordan?",
    answer: "Joshua",
    reference: "Joshua 3–4",
  },
  {
    question: "Which Gospel writer was a physician?",
    answer: "Luke",
    reference: "Colossians 4:14",
  },
];

function shuffleCards(items) {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[swapIndex]] = [copy[swapIndex], copy[index]];
  }
  return copy;
}

export default function FlashCardGame({ onExit }) {
  const { applyActivityStats } = useAuth();
  const [order, setOrder] = useState(() => shuffleCards(cards));
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [xp, setXp] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [known, setKnown] = useState(0);
  const [again, setAgain] = useState(0);
  const awardedRef = useRef(false);

  const complete = index >= order.length;
  const card = complete ? null : order[index];

  useEffect(() => {
    getLearningGameStats("flash-cards")
      .then((stats) => {
        setStreak(stats.streak);
        setBestStreak(stats.bestStreak);
      })
      .catch(() => {});
  }, []);

  const restart = () => {
    setOrder(shuffleCards(cards));
    setIndex(0);
    setRevealed(false);
    setXp(0);
    setStreak(0);
    setBestStreak(0);
    setKnown(0);
    setAgain(0);
    awardedRef.current = false;
  };

  const awardProgress = async (earnedXp, currentStreak) => {
    if (awardedRef.current) return;
    awardedRef.current = true;
    try {
      const stats = await awardLearningXp(
        earnedXp,
        currentStreak,
        "flash-cards",
      );
      applyActivityStats?.(stats);
    } catch {
      // XP is optional and must not interrupt the game.
    }
  };

  const finishCard = (isKnown) => {
    if (!card) return;
    if (isKnown) {
      const nextStreak = streak + 1;
      const nextXp = xp + 10;
      setKnown((value) => value + 1);
      setXp(nextXp);
      setStreak(nextStreak);
      setBestStreak((value) => Math.max(value, nextStreak));
      if (index + 1 >= order.length) {
        awardProgress(nextXp, nextStreak);
      }
    } else {
      setAgain((value) => value + 1);
      setStreak(0);
    }
    setRevealed(false);
    setIndex((value) => value + 1);
  };

  return (
    <div className="fixed inset-0 z-[70] flex min-h-[100dvh] flex-col overflow-hidden bg-[#eef4ff] text-slate-900 dark:bg-[#111827] dark:text-white">
      <div className="flex h-16 items-center justify-between px-4 lg:px-8">
        <button
          type="button"
          onClick={onExit}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:border-indigo-300 hover:text-indigo-700 dark:border-white/10 dark:bg-slate-900 dark:text-slate-300"
          aria-label="Exit flash cards"
        >
          <ArrowLeft size={20} />
        </button>
        <p className="text-sm font-black text-slate-700 dark:text-slate-200">
          Flash cards
        </p>
        <div className="w-10" />
      </div>

      <main className="flex flex-1 flex-col px-4 pb-6 lg:mx-auto lg:w-full lg:max-w-3xl lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1.5 text-xs font-black text-amber-800 dark:bg-amber-500/15 dark:text-amber-200">
              <Flame size={14} /> {streak} streak
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-3 py-1.5 text-xs font-black text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-200">
              <Star size={14} /> {xp} XP
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1.5 text-xs font-black text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-200">
              <Trophy size={14} /> {bestStreak} best
            </span>
          </div>
          <span className="text-xs font-black uppercase tracking-wide text-slate-500 dark:text-slate-400">
            {complete ? "Complete" : `Card ${index + 1} of ${order.length}`}
          </span>
        </div>

        <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-cyan-500"
            animate={{
              width: `${complete ? 100 : (index / order.length) * 100}%`,
            }}
            transition={{ duration: 0.35, ease: "easeOut" }}
          />
        </div>

        <div className="flex flex-1 items-center justify-center py-5">
          <AnimatePresence mode="wait">
            {complete ? (
              <motion.section
                key="complete"
                initial={{ y: 18, scale: 0.96, opacity: 0 }}
                animate={{ y: 0, scale: 1, opacity: 1 }}
                exit={{ opacity: 0 }}
                className="w-full rounded-[28px] bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-700 p-6 text-center text-white shadow-[0_24px_60px_-30px_rgba(67,56,202,.75)] sm:p-8"
              >
                <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-white/15">
                  <Trophy size={30} />
                </span>
                <h2 className="mt-5 text-3xl font-black">Deck complete!</h2>
                <p className="mx-auto mt-2 max-w-md text-sm text-indigo-100">
                  You mastered {known} of {order.length} cards and earned {xp} XP.
                </p>
                <button
                  type="button"
                  onClick={restart}
                  className="mt-6 inline-flex h-12 items-center gap-2 rounded-full bg-white px-5 text-sm font-black text-indigo-800"
                >
                  <RotateCw size={17} />
                  Practice again
                </button>
              </motion.section>
            ) : (
              <motion.button
                key={`${card.answer}-${index}`}
                type="button"
                onClick={() => {
                  if (!revealed) setRevealed(true);
                }}
                initial={{ y: 16, scale: 0.96, opacity: 0 }}
                animate={{ y: 0, scale: 1, opacity: 1 }}
                exit={{ y: -14, scale: 0.94, opacity: 0 }}
                transition={{ type: "spring", stiffness: 280, damping: 24 }}
                className="relative h-[min(56dvh,420px)] w-full max-w-xl [perspective:1200px]"
              >
                <motion.div
                  animate={{ rotateY: revealed ? 180 : 0 }}
                  transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                  className="relative h-full w-full [transform-style:preserve-3d]"
                >
                  <div className="absolute inset-0 flex flex-col items-center justify-center rounded-[28px] border-2 border-indigo-100 bg-gradient-to-br from-indigo-50 via-white to-cyan-50 p-6 text-center shadow-[0_24px_60px_-32px_rgba(67,56,202,.7)] [backface-visibility:hidden] dark:border-indigo-400/20 dark:from-indigo-950/60 dark:via-slate-900 dark:to-slate-950">
                    <span className="rounded-full bg-indigo-600/10 px-3 py-1 text-[11px] font-black uppercase tracking-[0.18em] text-indigo-700 dark:bg-indigo-400/15 dark:text-indigo-200">
                      Question
                    </span>
                    <p className="mt-5 max-w-lg text-2xl font-black leading-snug text-slate-900 dark:text-white sm:text-3xl">
                      {card.question}
                    </p>
                    <span className="mt-6 inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-white/80 px-4 py-2 text-xs font-black text-indigo-700 dark:border-white/10 dark:bg-white/[0.06] dark:text-indigo-200">
                      <RotateCw size={14} />
                      Tap to flip
                    </span>
                  </div>

                  <div className="absolute inset-0 flex flex-col items-center justify-center rounded-[28px] bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-700 p-6 text-center text-white shadow-[0_24px_60px_-26px_rgba(67,56,202,.85)] [backface-visibility:hidden] [transform:rotateY(180deg)]">
                    <span className="rounded-full bg-white/15 px-3 py-1 text-[11px] font-black uppercase tracking-[0.18em] text-indigo-100">
                      Answer
                    </span>
                    <p className="mt-4 text-4xl font-black tracking-tight sm:text-5xl">
                      {card.answer}
                    </p>
                    <p className="mt-2 text-sm font-black text-indigo-200">
                      {card.reference}
                    </p>
                  </div>
                </motion.div>
              </motion.button>
            )}
          </AnimatePresence>
        </div>

        {revealed && !complete && (
          <div className="grid grid-cols-2 gap-3 pb-2">
            <button
              type="button"
              onClick={() => finishCard(false)}
              className="flex h-12 items-center justify-center gap-2 rounded-full border-2 border-rose-200 bg-rose-50 text-sm font-black text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-200"
            >
              <X size={17} />
              Still learning
            </button>
            <button
              type="button"
              onClick={() => finishCard(true)}
              className="flex h-12 items-center justify-center gap-2 rounded-full bg-indigo-700 text-sm font-black text-white shadow-[0_4px_0_#3730a3]"
            >
              <Check size={17} />
              Got it
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
