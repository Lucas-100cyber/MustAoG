import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Check,
  Heart,
  Pause,
  Trophy,
  X,
  Zap,
} from "lucide-react";
import useAuth from "../context/useAuth.js";
import {
  awardLearningXp,
  getLearningGameStats,
} from "../lib/authApi.js";

const QUESTION_DURATION = 5600;
const BEST_SCORE_KEY = "hc_bible_slice_best";

const QUESTIONS = [
  { q: "Who built the ark?", a: "Noah", opts: ["Noah", "Moses", "Abraham", "David"], ref: "Genesis 6:14", cat: "OT" },
  { q: "Who parted the Red Sea?", a: "Moses", opts: ["Moses", "Joshua", "Aaron", "Elijah"], ref: "Exodus 14:21", cat: "OT" },
  { q: "Who defeated Goliath?", a: "David", opts: ["David", "Saul", "Samson", "Gideon"], ref: "1 Samuel 17:49", cat: "OT" },
  { q: "Swallowed by a great fish?", a: "Jonah", opts: ["Jonah", "Daniel", "Isaiah", "Job"], ref: "Jonah 1:17", cat: "OT" },
  { q: "Thrown into the lions' den?", a: "Daniel", opts: ["Daniel", "Joseph", "Ezekiel", "Amos"], ref: "Daniel 6:16", cat: "OT" },
  { q: "First book of the Bible?", a: "Genesis", opts: ["Genesis", "Exodus", "Psalms", "Ruth"], ref: "Old Testament", cat: "OT" },
  { q: "Coat of many colors?", a: "Joseph", opts: ["Joseph", "Jacob", "Isaac", "Esau"], ref: "Genesis 37:3", cat: "OT" },
  { q: "Strength in uncut hair?", a: "Samson", opts: ["Samson", "Solomon", "Samuel", "Caleb"], ref: "Judges 16:17", cat: "OT" },
  { q: "King famous for wisdom?", a: "Solomon", opts: ["Solomon", "David", "Josiah", "Hezekiah"], ref: "1 Kings 3:12", cat: "OT" },
  { q: "Walls fell after 7 days?", a: "Jericho", opts: ["Jericho", "Babylon", "Nineveh", "Sodom"], ref: "Joshua 6:20", cat: "OT" },
  { q: "Queen who saved her people?", a: "Esther", opts: ["Esther", "Ruth", "Rachel", "Miriam"], ref: "Esther 7:3", cat: "OT" },
  { q: "Where was Jesus born?", a: "Bethlehem", opts: ["Bethlehem", "Nazareth", "Jericho", "Ephesus"], ref: "Luke 2:4-7", cat: "NT" },
  { q: "Baptized Jesus in Jordan?", a: "John Baptist", opts: ["John Baptist", "Peter", "Andrew", "James"], ref: "Matthew 3:13", cat: "NT" },
  { q: "Walked on water to Jesus?", a: "Peter", opts: ["Peter", "Thomas", "John", "Philip"], ref: "Matthew 14:29", cat: "NT" },
  { q: "First miracle of Jesus?", a: "Water to wine", opts: ["Water to wine", "Fed 5,000", "Calmed storm", "Healed blind"], ref: "John 2:1-11", cat: "NT" },
  { q: "Betrayed Jesus for 30 silver?", a: "Judas", opts: ["Judas", "Thomas", "Simon", "Bartholomew"], ref: "Matthew 26:15", cat: "NT" },
  { q: "Last book of the Bible?", a: "Revelation", opts: ["Revelation", "Jude", "Acts", "Hebrews"], ref: "New Testament", cat: "NT" },
  { q: "Doubted the resurrection?", a: "Thomas", opts: ["Thomas", "Peter", "Luke", "Mark"], ref: "John 20:25", cat: "NT" },
  { q: "Wrote most NT epistles?", a: "Paul", opts: ["Paul", "Peter", "John", "James"], ref: "Romans-Philemon", cat: "NT" },
  { q: "Tax collector disciple?", a: "Matthew", opts: ["Matthew", "Andrew", "Nathaniel", "Jude"], ref: "Matthew 9:9", cat: "NT" },
  { q: "Climbed a sycamore tree?", a: "Zacchaeus", opts: ["Zacchaeus", "Lazarus", "Nicodemus", "Barnabas"], ref: "Luke 19:4", cat: "NT" },
  { q: "Gospel writer and physician?", a: "Luke", opts: ["Luke", "Mark", "Matthew", "John"], ref: "Colossians 4:14", cat: "NT" },
  { q: "Road to conversion?", a: "Damascus", opts: ["Damascus", "Emmaus", "Jericho", "Galilee"], ref: "Acts 9:3", cat: "NT" },
];

function shuffle(items) {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[swapIndex]] = [copy[swapIndex], copy[index]];
  }
  return copy;
}

function BambooLandscape() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-[#eaf5c8] via-[#d7e9ad] to-[#bddb8c]" />
      <svg
        viewBox="0 0 1080 2340"
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full"
        aria-hidden="true"
      >
        <g opacity="0.82">
          <rect x="62" y="-80" width="34" height="1250" rx="12" fill="#3f8f45" />
          <rect x="75" y="-80" width="8" height="1250" rx="4" fill="#72b65a" />
          <g fill="#76b95d">
            <ellipse cx="50" cy="290" rx="130" ry="24" transform="rotate(-35 50 290)" />
            <ellipse cx="32" cy="420" rx="150" ry="26" transform="rotate(-48 32 420)" />
            <ellipse cx="68" cy="560" rx="145" ry="25" transform="rotate(-24 68 560)" />
            <ellipse cx="88" cy="710" rx="130" ry="22" transform="rotate(-18 88 710)" />
          </g>
          <rect x="990" y="-100" width="42" height="1500" rx="14" fill="#3f8f45" />
          <rect x="1008" y="-100" width="9" height="1500" rx="4" fill="#72b65a" />
          <g fill="#76b95d">
            <ellipse cx="1030" cy="210" rx="160" ry="28" transform="rotate(32 1030 210)" />
            <ellipse cx="1050" cy="350" rx="170" ry="26" transform="rotate(44 1050 350)" />
            <ellipse cx="1010" cy="520" rx="155" ry="24" transform="rotate(25 1010 520)" />
            <ellipse cx="1040" cy="680" rx="150" ry="24" transform="rotate(16 1040 680)" />
          </g>
        </g>
        <g opacity="0.3" fill="#a9c776">
          <path d="M0 1500 C180 1420 340 1580 520 1470 C720 1360 880 1540 1080 1440 L1080 2340 L0 2340Z" />
          <path d="M0 1720 C220 1600 420 1780 650 1660 C820 1580 960 1680 1080 1600 L1080 2340 L0 2340Z" />
        </g>
        <g transform="translate(0 1920)" opacity="0.72">
          <polygon points="34,420 540,70 1046,420" fill="#c9b926" stroke="#a69718" strokeWidth="16" />
          <polygon points="100,420 540,135 980,420" fill="#dfcf38" opacity="0.7" />
        </g>
      </svg>
    </div>
  );
}

export default function RapidRecognitionGame({ onExit }) {
  const { applyActivityStats } = useAuth();
  const playfieldRef = useRef(null);
  const canvasRef = useRef(null);
  const timerRef = useRef(null);
  const rafRef = useRef(null);
  const barsRef = useRef([]);
  const halvesRef = useRef([]);
  const trailRef = useRef([]);
  const slicingRef = useRef(false);
  const audioRef = useRef(null);
  const awardedRef = useRef(false);

  const [screen, setScreen] = useState("start");
  const [category, setCategory] = useState("all");
  const [instructions, setInstructions] = useState(false);
  const [paused, setPaused] = useState(false);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [lives, setLives] = useState(3);
  const [timerPercent, setTimerPercent] = useState(100);
  const [question, setQuestion] = useState(null);
  const [review, setReview] = useState([]);
  const [cue, setCue] = useState(null);
  const [best, setBest] = useState(() => {
    try {
      return Number(localStorage.getItem(BEST_SCORE_KEY) || 0);
    } catch {
      return 0;
    }
  });

  const stateRef = useRef({
    pool: [],
    score: 0,
    combo: 0,
    lives: 3,
    paused: false,
    waiting: false,
    ended: false,
    locked: false,
    currentQuestion: null,
    qStartTime: 0,
    pausedElapsed: 0,
  });

  useEffect(() => {
    getLearningGameStats("rapid-recognition")
      .then((stats) => {
        setCombo(stats.streak);
        stateRef.current.combo = stats.streak;
        setBest((current) => Math.max(current, stats.bestStreak));
      })
      .catch(() => {});
  }, []);

  const playSound = (kind) => {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      if (!audioRef.current) audioRef.current = new AudioContext();
      const context = audioRef.current;
      if (context.state === "suspended") {
        context.resume().catch(() => {});
      }
      const now = context.currentTime;
      if (kind === "slice") {
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        oscillator.type = "triangle";
        oscillator.frequency.setValueAtTime(920, now);
        oscillator.frequency.exponentialRampToValueAtTime(260, now + 0.11);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);
        oscillator.connect(gain);
        gain.connect(context.destination);
        oscillator.start(now);
        oscillator.stop(now + 0.13);
      } else if (kind === "wrong") {
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        oscillator.type = "sawtooth";
        oscillator.frequency.setValueAtTime(190, now);
        oscillator.frequency.linearRampToValueAtTime(95, now + 0.28);
        gain.gain.setValueAtTime(0.22, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
        oscillator.connect(gain);
        gain.connect(context.destination);
        oscillator.start(now);
        oscillator.stop(now + 0.32);
      }
    } catch {
      // Audio is optional.
    }
  };

  const updateHud = () => {
    setScore(stateRef.current.score);
    setCombo(stateRef.current.combo);
    setLives(stateRef.current.lives);
  };

  const clearBars = () => {
    barsRef.current.forEach((bar) => bar.node.remove());
    halvesRef.current.forEach((half) => half.node.remove());
    barsRef.current = [];
    halvesRef.current = [];
  };

  const showCue = (text, color) => {
    setCue({ text, color });
    window.setTimeout(() => setCue(null), 550);
  };

  const spawnQuestion = () => {
    clearBars();
    const state = stateRef.current;
    state.locked = false;
    const candidates = state.pool.filter(
      (item) => !state.currentQuestion || item.q !== state.currentQuestion.q,
    );
    const pool = candidates.length ? candidates : state.pool;
    const nextQuestion = pool[Math.floor(Math.random() * pool.length)];
    state.currentQuestion = nextQuestion;
    setQuestion(nextQuestion);

    const playfield = playfieldRef.current;
    if (!playfield) return;
    const width = playfield.clientWidth || 380;
    const barWidth = 168;
    const left = 14;
    const right = Math.max(left + 10, width - barWidth - 14);
    const slots = shuffle([
      { laneX: left, delay: 0 },
      { laneX: right, delay: 950 },
      { laneX: left, delay: 1900 },
      { laneX: right, delay: 2850 },
    ]);

    barsRef.current = shuffle([...nextQuestion.opts]).map((text, index) => {
      const node = document.createElement("div");
      node.className =
        "absolute z-[6] flex h-[54px] items-center justify-center rounded-[10px] px-3 text-center text-[14px] font-black leading-tight text-white";
      node.style.width = "168px";
      node.style.height = "54px";
      node.style.borderTop = "2px solid #4fd18b";
      node.style.borderBottom = "3px solid #05331d";
      node.style.borderRadius = "10px";
      node.style.background =
        "linear-gradient(180deg,#199457 0%,#0e7443 55%,#0a5c36 100%)";
      node.style.boxShadow = "0 8px 16px rgba(6,48,28,.35)";
      const label = document.createElement("span");
      label.textContent = text;
      label.style.position = "relative";
      label.style.zIndex = "2";
      node.appendChild(label);
      ["left", "right"].forEach((side) => {
        const rail = document.createElement("span");
        rail.style.position = "absolute";
        rail.style.top = "-2px";
        rail.style.bottom = "-3px";
        rail.style.width = "10px";
        rail.style.borderRadius = "4px";
        rail.style.background =
          "linear-gradient(90deg,#063d23,#178a50,#05331d)";
        rail.style[side] = "-4px";
        node.appendChild(rail);
      });
      playfield.appendChild(node);
      const slot = slots[index];
      return {
        node,
        text,
        isCorrect: text === nextQuestion.a,
        x: slot.laneX,
        y: -80,
        w: barWidth,
        h: 54,
        delay: slot.delay,
        hit: false,
      };
    });
    barsRef.current.forEach((bar) => {
      bar.node.style.left = `${bar.x}px`;
    });

    state.qStartTime = performance.now();
    state.pausedElapsed = 0;
    setTimerPercent(100);
  };

  const spawnSplitHalves = (bar) => {
    const playfield = playfieldRef.current;
    if (!playfield) return;
    const split = Math.ceil(bar.text.length / 2);
    const pieces = [
      { text: bar.text.slice(0, split), x: bar.x, vx: -3.6, vRot: -4.5 },
      { text: bar.text.slice(split), x: bar.x + bar.w * 0.5, vx: 3.6, vRot: 4.5 },
    ];
    pieces.forEach((piece) => {
      const node = document.createElement("div");
      node.className =
        "absolute z-[10] flex h-[54px] items-center justify-center rounded-[10px] border-2 border-[#bbf7d0] bg-gradient-to-b from-[#4ade80] via-[#16a34a] to-[#14532d] text-center text-[12px] font-black text-white shadow-lg";
      node.style.width = `${bar.w * 0.5}px`;
      node.textContent = piece.text;
      playfield.appendChild(node);
      halvesRef.current.push({
        node,
        x: piece.x,
        y: bar.y,
        vx: piece.vx,
        vy: -2.2,
        rot: piece.vx < 0 ? -14 : 14,
        vRot: piece.vRot,
        alpha: 1,
      });
    });
  };

  const endGame = async (_reason) => {
    const state = stateRef.current;
    state.ended = true;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (timerRef.current) clearTimeout(timerRef.current);
    clearBars();
    setScreen("result");
    if (state.score > best) {
      setBest(state.score);
      try {
        localStorage.setItem(BEST_SCORE_KEY, String(state.score));
      } catch {
        // Best score is optional.
      }
    }
    if (!awardedRef.current && state.score > 0) {
      awardedRef.current = true;
      try {
        const stats = await awardLearningXp(
          state.score,
          state.combo,
          "rapid-recognition",
        );
        applyActivityStats?.(stats);
      } catch {
        // XP award must not block result UI.
      }
    }
  };

  const handleMistake = (timedOut) => {
    const state = stateRef.current;
    if (timedOut) playSound("wrong");
    state.combo = 0;
    state.lives -= 1;
    updateHud();
    showCue(timedOut ? "TOO SLOW!" : "WRONG!", "#f87171");
    setReview((current) => [
      ...current,
      {
        question: state.currentQuestion?.q,
        answer: state.currentQuestion?.a,
        ref: state.currentQuestion?.ref,
        ok: false,
      },
    ]);
    if (state.lives <= 0) {
      endGame("Out of Hearts!");
    } else {
      state.locked = true;
      timerRef.current = window.setTimeout(() => {
        if (!state.ended && !state.paused && !state.waiting) spawnQuestion();
      }, 520);
    }
  };

  const onSliceBar = (bar) => {
    const state = stateRef.current;
    if (state.locked || state.paused || state.waiting || state.ended || bar.hit) return;
    bar.hit = true;
    if (bar.isCorrect) {
      state.locked = true;
      playSound("slice");
      const elapsed = performance.now() - state.qStartTime;
      const speedBonus = elapsed < QUESTION_DURATION * 0.45 ? 2 : 1;
      const gained = 1 + speedBonus;
      state.score += gained;
      state.combo += 1;
      updateHud();
      setReview((current) => [
        ...current,
        {
          question: state.currentQuestion?.q,
          answer: state.currentQuestion?.a,
          ref: state.currentQuestion?.ref,
          ok: true,
        },
      ]);
      if (state.score > best) {
        setBest(state.score);
        try {
          localStorage.setItem(BEST_SCORE_KEY, String(state.score));
        } catch {
          // Optional.
        }
      }
      spawnSplitHalves(bar);
      bar.node.remove();
      showCue(`SLICED! +${gained}`, "#4ade80");
      timerRef.current = window.setTimeout(() => {
        if (!state.ended && !state.paused && !state.waiting) spawnQuestion();
      }, 340);
    } else {
      playSound("wrong");
      bar.node.classList.add("brightness-75");
      bar.node.style.background =
        "linear-gradient(180deg,#f87171,#dc2626 60%,#7f1d1d)";
      handleMistake(false);
    }
  };

  const checkBladeCollisions = (x, y) => {
    barsRef.current.forEach((bar) => {
      if (bar.hit) return;
      if (
        x >= bar.x - 10 &&
        x <= bar.x + bar.w + 10 &&
        y >= bar.y - 8 &&
        y <= bar.y + bar.h + 8
      ) {
        onSliceBar(bar);
      }
    });
  };

  const drawBladeTrail = () => {
    const canvas = canvasRef.current;
    const playfield = playfieldRef.current;
    if (!canvas || !playfield) return;
    const context = canvas.getContext("2d");
    context.clearRect(0, 0, canvas.width, canvas.height);
    const now = performance.now();
    trailRef.current = trailRef.current.filter((point) => now - point.t < 150);
    if (trailRef.current.length < 2) return;
    trailRef.current.forEach((point, index) => {
      if (index === 0) return;
      const previous = trailRef.current[index - 1];
      const ratio = index / trailRef.current.length;
      context.beginPath();
      context.moveTo(previous.x, previous.y);
      context.lineTo(point.x, point.y);
      context.strokeStyle = `rgba(255,255,255,${ratio * 0.9})`;
      context.lineWidth = ratio * 8;
      context.lineCap = "round";
      context.stroke();
    });
  };

  const gameLoop = (now) => {
    const state = stateRef.current;
    if (state.ended) return;
    drawBladeTrail();

    halvesRef.current.forEach((half, index) => {
      half.x += half.vx;
      half.y += half.vy;
      half.vy += 0.25;
      half.rot += half.vRot;
      half.alpha -= 0.035;
      half.node.style.transform =
        `translate3d(${half.x}px,${half.y}px,0) rotate(${half.rot}deg)`;
      half.node.style.opacity = String(Math.max(0, half.alpha));
      if (half.alpha <= 0) {
        half.node.remove();
        halvesRef.current.splice(index, 1);
      }
    });

    if (!state.paused && !state.waiting && state.currentQuestion) {
      const elapsed = now - state.qStartTime;
      const progress = Math.min(1, elapsed / QUESTION_DURATION);
      const remain = Math.max(0, (1 - progress) * 100);
      setTimerPercent(remain);
      const playfield = playfieldRef.current;
      const fieldHeight = playfield?.clientHeight || 520;
      const endY = fieldHeight - 64;
      barsRef.current.forEach((bar) => {
        if (bar.hit) return;
        const localElapsed = elapsed - bar.delay;
        if (localElapsed < 0) {
          bar.y = -80;
        } else {
          const travel = 2600;
          const t = Math.min(1, localElapsed / travel);
          bar.y = -80 + t * (endY + 80);
        }
        bar.node.style.transform = `translate3d(0,${bar.y}px,0)`;
      });
      if (progress >= 1 && !state.locked) handleMistake(true);
    }
    rafRef.current = requestAnimationFrame(gameLoop);
  };

  const resizeCanvas = () => {
    const canvas = canvasRef.current;
    const playfield = playfieldRef.current;
    if (!canvas || !playfield) return;
    const rect = playfield.getBoundingClientRect();
    canvas.width = Math.max(1, rect.width);
    canvas.height = Math.max(1, rect.height);
  };

  const startGame = (showInstructions = true) => {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) {
        if (!audioRef.current) audioRef.current = new AudioContext();
        audioRef.current.resume?.().catch?.(() => {});
      }
    } catch {
      // Audio unlock is optional.
    }
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    clearBars();
    const state = stateRef.current;
    state.pool =
      category === "all"
        ? [...QUESTIONS]
        : QUESTIONS.filter((item) => item.cat === category);
    state.score = 0;
    state.combo = 0;
    state.lives = 3;
    state.paused = false;
    state.ended = false;
    state.locked = false;
    state.currentQuestion = null;
    state.waiting = showInstructions;
    setPaused(false);
    setLives(3);
    setScore(0);
    setCombo(0);
    setReview([]);
    awardedRef.current = false;
    setInstructions(showInstructions);
    setScreen("game");
    window.requestAnimationFrame(() => {
      resizeCanvas();
      spawnQuestion();
      rafRef.current = requestAnimationFrame(gameLoop);
    });
  };

  const gotIt = () => {
    try {
      audioRef.current?.resume?.().catch?.(() => {});
    } catch {
      // Audio unlock is optional.
    }
    stateRef.current.waiting = false;
    stateRef.current.qStartTime = performance.now();
    setInstructions(false);
  };

  const pauseGame = () => {
    const state = stateRef.current;
    if (state.ended || state.waiting) return;
    state.paused = true;
    state.pausedElapsed = performance.now() - state.qStartTime;
    setPaused(true);
  };

  const resumeGame = () => {
    const state = stateRef.current;
    state.paused = false;
    state.qStartTime = performance.now() - state.pausedElapsed;
    setPaused(false);
  };

  const restartGame = () => startGame(false);

  const exitGame = () => {
    const state = stateRef.current;
    state.ended = true;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    clearBars();
    if (typeof onExit === "function") onExit();
  };

  useEffect(() => {
    window.addEventListener("resize", resizeCanvas);
    return () => window.removeEventListener("resize", resizeCanvas);
  }, []);

  useEffect(() => () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (timerRef.current) clearTimeout(timerRef.current);
    clearBars();
  }, []);

  const handlePointerDown = (event) => {
    const state = stateRef.current;
    if (state.paused || state.waiting || state.ended) return;
    try {
      audioRef.current?.resume?.().catch?.(() => {});
    } catch {
      // Audio unlock is optional.
    }
    slicingRef.current = true;
    const rect = playfieldRef.current.getBoundingClientRect();
    const point = { x: event.clientX - rect.left, y: event.clientY - rect.top, t: performance.now() };
    trailRef.current = [point];
    checkBladeCollisions(point.x, point.y);
  };

  const handlePointerMove = (event) => {
    if (!slicingRef.current) return;
    const state = stateRef.current;
    if (state.paused || state.waiting || state.ended) return;
    const rect = playfieldRef.current.getBoundingClientRect();
    const point = { x: event.clientX - rect.left, y: event.clientY - rect.top, t: performance.now() };
    trailRef.current.push(point);
    checkBladeCollisions(point.x, point.y);
  };

  const timerColor =
    timerPercent < 25
      ? "bg-red-500"
      : timerPercent < 55
        ? "bg-yellow-400"
        : "bg-green-500";

  return (
    <div className="fixed inset-0 z-[70] overflow-hidden bg-[#dcebb4] text-white">
      {screen === "start" && (
        <section className="relative flex min-h-[100dvh] flex-col items-center justify-center px-5 text-center">
          <BambooLandscape />
          <div className="absolute inset-0 overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-b from-[#edf6cf] via-[#d3e7a6] to-[#b2d67f]" />
            <div className="absolute left-0 top-16 h-40 w-[140%] -rotate-12 bg-[linear-gradient(135deg,transparent_30%,#a7c97a_31%,#7fa957_45%,transparent_46%)] opacity-50" />
          </div>
          <button
            type="button"
            onClick={exitGame}
            className="absolute left-4 top-4 z-20 flex h-10 w-10 items-center justify-center rounded-xl bg-white/80 text-slate-700 shadow-sm"
            aria-label="Exit rapid recognition"
          >
            <ArrowLeft size={20} />
          </button>
          <motion.div
            initial={{ y: 18, opacity: 0, scale: 0.96 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            className="relative z-10 w-full max-w-md rounded-[24px] border-2 border-white/15 bg-[#0c2a1b]/90 p-6 backdrop-blur-md"
          >
            <span className="inline-flex rounded-full bg-yellow-400/15 px-3 py-1 text-[11px] font-black uppercase tracking-[1.2px] text-yellow-300">
              Bible Recognition
            </span>
            <h1 className="mt-3 text-3xl font-black">Rapid Recognition</h1>
            <p className="mt-2 text-sm leading-relaxed text-[#cfe5d8]">
              Slice the correct falling answer before it reaches the temple roof.
            </p>
            <div className="mt-5 flex gap-2">
              {[
                ["all", "Mix"],
                ["OT", "Old T."],
                ["NT", "New T."],
              ].map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setCategory(value)}
                  className={`flex-1 rounded-xl border-2 px-2 py-2.5 text-xs font-black ${
                    category === value
                      ? "border-yellow-300 bg-yellow-400 text-[#182012]"
                      : "border-white/20 bg-white/[0.08] text-[#d7e8de]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => startGame(true)}
              className="mt-5 h-14 w-full rounded-full bg-green-500 text-[17px] font-black uppercase text-[#062814] shadow-[0_5px_0_#15803d]"
            >
              Start
            </button>
          </motion.div>
        </section>
      )}

      {screen === "game" && (
        <section className="relative flex min-h-[100dvh] flex-col bg-gradient-to-b from-[#e8f2c6] via-[#d4e8a8] to-[#b8dc8a]">
          <BambooLandscape />
          <div className="relative z-[12] flex items-start justify-between px-4 pt-4">
            <button
              type="button"
              onClick={pauseGame}
              className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#5f7a52]/65 text-base font-black text-white backdrop-blur"
              aria-label="Pause rapid recognition"
            >
              <Pause size={18} fill="currentColor" />
            </button>
            <div className="flex flex-col items-center gap-2">
              <div className="min-w-[96px] rounded-xl bg-[#5f7a52]/72 px-5 py-1.5 text-center backdrop-blur">
                <p className="text-2xl font-black leading-none text-yellow-300">{combo}</p>
                <p className="text-[10px] font-black tracking-[1px]">COMBO</p>
              </div>
              <div className="flex gap-1.5">
                {[0, 1, 2].map((index) => (
                  <Heart
                    key={index}
                    size={20}
                    className={index < lives ? "fill-red-500 text-red-500" : "scale-75 text-slate-500 opacity-25"}
                  />
                ))}
              </div>
            </div>
            <div className="min-w-[64px] rounded-xl bg-[#5f7a52]/65 px-3 py-1.5 text-center backdrop-blur">
              <p className="text-xl font-black leading-none">{best}</p>
              <p className="text-[10px] font-black tracking-[0.8px]">BEST</p>
            </div>
          </div>

          <div
            ref={playfieldRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={() => { slicingRef.current = false; }}
            onPointerLeave={() => { slicingRef.current = false; }}
            className="relative z-[5] flex-1 touch-none overflow-hidden"
          >
            <canvas
              ref={canvasRef}
              className="pointer-events-none absolute inset-0 z-[15] h-full w-full"
            />
          </div>

          <div className="absolute bottom-[112px] left-6 right-6 z-[8] h-1.5 overflow-hidden rounded-full bg-black/15">
            <div
              className={`h-full rounded-full transition-colors ${timerColor}`}
              style={{ width: `${timerPercent}%` }}
            />
          </div>

          <AnimatePresence>
            {cue && (
              <motion.div
                initial={{ y: 0, scale: 0.9, opacity: 1 }}
                animate={{ y: -34, scale: 1.1, opacity: 0 }}
                exit={{ opacity: 0 }}
                className="pointer-events-none absolute bottom-[128px] left-1/2 z-[16] -translate-x-1/2 rounded-full px-4 py-1 text-[18px] font-black text-[#062814]"
                style={{ background: cue.color }}
              >
                {cue.text}
              </motion.div>
            )}
          </AnimatePresence>

          <div className="relative z-[9] h-[112px]">
            <svg
              viewBox="0 0 440 112"
              preserveAspectRatio="none"
              className="absolute inset-0 h-full w-[106%] -left-[3%]"
            >
              <polygon points="10,112 220,10 430,112" fill="#c9b926" stroke="#a69718" strokeWidth="3" />
              <polygon points="34,112 220,24 406,112" fill="#dfcf38" opacity="0.65" />
            </svg>
            <div className="absolute bottom-[14px] left-1/2 w-[84%] -translate-x-1/2 text-center text-[#1a2112]">
              <p className="text-[16px] font-black leading-tight">{question?.q}</p>
              <p className="mt-0.5 text-[11px] font-black text-[#364112]/85">
                {question?.ref}
              </p>
            </div>
          </div>

          {instructions && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="absolute inset-0 z-[25] flex flex-col justify-between bg-[#082b1b]/94 px-[22px] pb-[26px] pt-[28px] text-center"
            >
              <h2 className="text-[22px] font-black">Instructions</h2>
              <div className="flex flex-1 flex-col items-center justify-center gap-6">
                <div className="rounded-md border border-white/25 bg-white/15 px-6 py-3 text-[17px] font-black text-[#e2f1e8]">
                  Moses
                </div>
                <div className="-mt-3 translate-x-12 rounded-md border border-green-300 bg-white/15 px-6 py-3 text-[17px] font-black text-white">
                  {question?.a}
                </div>
                <div className="-mt-5 h-1 w-40 -rotate-[18deg] bg-white/80" />
                <div className="mt-2 rounded-md border-2 border-[#d0b42d] bg-[#c9b926] px-8 py-3 text-sm font-black text-[#182012]">
                  Ark
                </div>
              </div>
              <div>
                <p className="text-[15px] leading-relaxed text-[#e2f1e8]">
                  Slice the correct answer.
                  <br />
                  Score as high as you can with 3 lives!
                </p>
                <button
                  type="button"
                  onClick={gotIt}
                  className="mt-4 h-14 w-full rounded-full bg-[#d1d5db] text-base font-black uppercase tracking-[0.8px] text-[#111827]"
                >
                  Got It
                </button>
              </div>
            </motion.div>
          )}

          <AnimatePresence>
            {paused && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 z-[30] flex flex-col items-center justify-center gap-3 bg-[#081810]/78 px-7 backdrop-blur-[5px]"
              >
                <h2 className="mb-1 text-[26px] font-black">Paused</h2>
                <button
                  type="button"
                  onClick={resumeGame}
                  className="h-14 w-full max-w-sm rounded-full bg-green-500 text-base font-black text-[#062814] shadow-[0_5px_0_#15803d]"
                >
                  Resume
                </button>
                <button
                  type="button"
                  onClick={restartGame}
                  className="h-12 w-full max-w-sm rounded-full border-2 border-white/25 bg-white/[0.08] text-[15px] font-black"
                >
                  Restart
                </button>
                <button
                  type="button"
                  onClick={exitGame}
                  className="h-12 w-full max-w-sm rounded-full border-2 border-white/25 bg-white/[0.08] text-[15px] font-black"
                >
                  Menu
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </section>
      )}

      {screen === "result" && (
        <section className="relative flex min-h-[100dvh] flex-col bg-[#0b2619] px-5 py-8 text-center">
          <div className="flex flex-1 flex-col items-center justify-center">
            <div className="relative flex h-28 w-28 items-center justify-center">
              <div className="absolute inset-0 rounded-full border-[8px] border-yellow-400/30" />
              <Trophy size={70} className="text-yellow-400" />
            </div>
            <p className="mt-2 text-3xl font-black text-white">{score > 0 ? "Job well done!" : "Keep practicing!"}</p>
            <p className="mt-2 max-w-sm text-sm text-white/70">
              Good game! Let's aim to break your personal record next time!
            </p>
          </div>
          <div className="mb-4 flex h-16 items-center justify-between rounded-2xl border-2 border-cyan-400/40 bg-cyan-950/30 px-5 text-cyan-300">
            <span className="flex items-center gap-2 text-sm font-black"><Zap size={18} /> Total XP</span>
            <span className="text-2xl font-black">{score}</span>
          </div>
          <div className="max-h-[38dvh] space-y-2 overflow-y-auto rounded-2xl bg-black/10 p-2">
            {review.slice().reverse().map((item, index) => (
              <div key={`${item.question}-${index}`} className="flex items-center gap-3 rounded-2xl bg-white/[0.08] px-3 py-3 text-left">
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${item.ok ? "bg-green-500" : "bg-red-500"}`}>
                  {item.ok ? <Check size={17} /> : <X size={17} />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-black">{item.question}</p>
                  <p className="mt-1 text-xs text-white/75">{item.answer}</p>
                </div>
                <span className="text-[10px] font-bold text-white/55">{item.ref}</span>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => startGame(false)}
            className="mt-4 h-14 w-full rounded-full bg-green-500 text-[17px] font-black text-[#062814] shadow-[0_5px_0_#15803d]"
          >
            Replay
          </button>
          <button
            type="button"
            onClick={exitGame}
            className="mt-3 h-12 w-full rounded-full border-2 border-white/25 bg-white/[0.08] text-[15px] font-black text-white"
          >
            Later
          </button>
        </section>
      )}
    </div>
  );
}
