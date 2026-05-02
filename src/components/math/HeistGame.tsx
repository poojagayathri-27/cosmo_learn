import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Coins, Zap, Gem, Timer, ShieldAlert, DoorClosed, Bot, KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { buildMission, type HeistChallenge, type ChallengeKind } from "@/data/heistChallenges";
import { Agent } from "@/data/agents";
import vaultBg from "@/assets/vault-bg.jpg";

interface HeistGameProps {
  grade: number;
  agent: Agent;
  onFinish: (result: { coins: number; energy: number; crystals: number; cleared: boolean }) => void;
  onExit: () => void;
}

type Feedback = { id: number; ok: boolean; x: number; y: number };

const KIND_META: Record<ChallengeKind, { icon: typeof DoorClosed; label: string; color: string }> = {
  door:  { icon: DoorClosed,  label: "VAULT DOOR",   color: "199 89% 60%" },
  laser: { icon: ShieldAlert, label: "LASER GRID",   color: "0 90% 60%" },
  robot: { icon: Bot,         label: "AI SENTINEL",  color: "20 95% 60%" },
  core:  { icon: KeyRound,    label: "VAULT CORE",   color: "45 95% 60%" },
};

const HeistGame = ({ grade, agent, onFinish, onExit }: HeistGameProps) => {
  const mission = useMemo(() => buildMission(grade), [grade]);
  const [step, setStep] = useState(0);
  const [coins, setCoins] = useState(0);
  const [energy, setEnergy] = useState(100);
  const [crystals, setCrystals] = useState(0);
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [currentChallenge, setCurrentChallenge] = useState<HeistChallenge | null>(null);
  const [timeLeft, setTimeLeft] = useState(0);
  const [shake, setShake] = useState(false);
  const [flash, setFlash] = useState<"success" | "fail" | null>(null);
  const [completed, setCompleted] = useState<boolean[]>(() => mission.map(() => false));
  const fbId = useRef(0);

  // Timer
  useEffect(() => {
    if (!currentChallenge) return;
    if (timeLeft <= 0) {
      handleAnswer(-1, { x: 50, y: 50 });
      return;
    }
    const id = setTimeout(() => setTimeLeft((t) => t - 0.1), 100);
    return () => clearTimeout(id);
  }, [timeLeft, currentChallenge]);

  const cleared = completed.every(Boolean);

  useEffect(() => {
    if (cleared) {
      const timeout = setTimeout(() => onFinish({ coins, energy, crystals, cleared: true }), 1600);
      return () => clearTimeout(timeout);
    }
  }, [cleared, coins, energy, crystals, onFinish]);

  useEffect(() => {
    if (energy <= 0) {
      const timeout = setTimeout(() => onFinish({ coins, energy: 0, crystals, cleared: false }), 1200);
      return () => clearTimeout(timeout);
    }
  }, [energy, coins, crystals, onFinish]);

  const startChallenge = (idx: number) => {
    if (completed[idx] || currentChallenge) return;
    setStep(idx);
    const ch = mission[idx];
    setCurrentChallenge(ch);
    setTimeLeft(ch.timeLimit);
  };

  const popFeedback = (ok: boolean, x: number, y: number) => {
    const id = ++fbId.current;
    setFeedbacks((f) => [...f, { id, ok, x, y }]);
    setTimeout(() => setFeedbacks((f) => f.filter((x) => x.id !== id)), 900);
  };

  const handleAnswer = (idx: number, pos: { x: number; y: number }) => {
    if (!currentChallenge) return;
    const ok = idx === currentChallenge.answer;
    popFeedback(ok, pos.x, pos.y);
    if (ok) {
      setFlash("success");
      const reward = currentChallenge.kind === "core" ? 50 : currentChallenge.kind === "robot" ? 20 : 10;
      setCoins((c) => c + reward);
      if (currentChallenge.kind === "robot" || currentChallenge.kind === "core") {
        setCrystals((c) => c + (agent.id === "echo" ? 2 : 1));
      }
      setCompleted((arr) => arr.map((v, i) => (i === step ? true : v)));
    } else {
      setFlash("fail");
      setShake(true);
      setEnergy((e) => Math.max(0, e - 20));
      setTimeout(() => setShake(false), 400);
    }
    setTimeout(() => {
      setFlash(null);
      setCurrentChallenge(null);
    }, 500);
  };

  const progress = (completed.filter(Boolean).length / mission.length) * 100;

  return (
    <div
      className={`relative h-full w-full overflow-hidden bg-black ${shake ? "animate-[wh-shake_0.4s_ease-in-out]" : ""}`}
      style={{
        backgroundImage: `url(${vaultBg})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      {/* Atmospheric overlays */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/60 via-black/20 to-black/80" />
      <div className="pointer-events-none absolute inset-0 [background:radial-gradient(circle_at_center,transparent_30%,rgba(0,0,0,0.85)_100%)]" />

      {/* Animated scanlines */}
      <div className="pointer-events-none absolute inset-0 opacity-20 mix-blend-overlay [background:repeating-linear-gradient(0deg,transparent_0,transparent_3px,rgba(255,255,255,0.05)_3px,rgba(255,255,255,0.05)_4px)]" />

      {/* Top HUD */}
      <div className="absolute left-0 right-0 top-0 z-30 flex items-center justify-between px-6 py-4">
        <div className="flex items-center gap-3 rounded-xl border border-primary/40 bg-black/60 px-4 py-2 backdrop-blur-md">
          <img src={agent.image} alt={agent.name} className="h-10 w-10 rounded-md object-cover" />
          <div className="leading-tight">
            <div className="font-display text-xs tracking-[0.3em] text-primary">{agent.name}</div>
            <div className="font-body text-[10px] text-muted-foreground">GRADE {grade} · {agent.role}</div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <HudStat icon={Coins}   value={coins}    color="45 95% 60%"  label="COINS" />
          <HudStat icon={Zap}     value={energy}   color="199 89% 60%" label="ENERGY" suffix="%" />
          <HudStat icon={Gem}     value={crystals} color="280 80% 65%" label="CRYSTALS" />
        </div>

        <Button variant="ghost" size="sm" onClick={onExit} className="font-display text-xs tracking-widest">
          ABORT
        </Button>
      </div>

      {/* Mission progress */}
      <div className="absolute left-1/2 top-20 z-30 w-[min(640px,80vw)] -translate-x-1/2">
        <div className="mb-1 flex items-center justify-between font-display text-[10px] tracking-[0.3em] text-primary">
          <span>MISSION PROGRESS</span>
          <span>{Math.round(progress)}%</span>
        </div>
        <Progress value={progress} className="h-2 bg-black/70" />
      </div>

      {/* Vault scene with interactive elements */}
      <div className="relative z-10 flex h-full items-center justify-center pt-32">
        <div className="relative h-[60vh] w-[90vw] max-w-[1100px]">
          {mission.map((ch, i) => {
            const meta = KIND_META[ch.kind];
            const Icon = meta.icon;
            const isCore = ch.kind === "core";
            // Layout: 6 stations in a curved arc, core in center-front
            const positions = [
              { left: "8%",  top: "55%" },
              { left: "22%", top: "30%" },
              { left: "38%", top: "60%" },
              { left: "55%", top: "30%" },
              { left: "70%", top: "60%" },
              { left: "85%", top: "35%" },
              { left: "50%", top: "78%" }, // core
            ];
            const pos = positions[i] || { left: "50%", top: "50%" };
            const done = completed[i];
            return (
              <motion.button
                key={i}
                initial={{ opacity: 0, scale: 0.5 }}
                animate={{ opacity: done ? 0.35 : 1, scale: 1 }}
                transition={{ delay: i * 0.08, type: "spring" }}
                whileHover={!done ? { scale: 1.12 } : {}}
                onClick={(e) => {
                  const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
                  startChallenge(i);
                  popFeedback(false, r.left + r.width / 2, r.top + r.height / 2);
                  setFeedbacks((f) => f.filter((x) => x.id !== fbId.current));
                }}
                disabled={done}
                className="absolute -translate-x-1/2 -translate-y-1/2"
                style={{ left: pos.left, top: pos.top }}
              >
                <div
                  className={`relative flex items-center justify-center rounded-2xl border-2 backdrop-blur-md transition-all ${
                    isCore ? "h-28 w-28" : "h-20 w-20"
                  } ${done ? "border-emerald-400/50 bg-emerald-500/10" : "border-white/30 bg-black/50"}`}
                  style={{
                    boxShadow: done
                      ? `0 0 30px hsl(145 80% 55% / 0.5)`
                      : `0 0 25px hsl(${meta.color} / 0.6), inset 0 0 25px hsl(${meta.color} / 0.25)`,
                  }}
                >
                  {/* Pulsing ring */}
                  {!done && (
                    <span
                      className="absolute inset-0 animate-ping rounded-2xl border-2"
                      style={{ borderColor: `hsl(${meta.color} / 0.5)`, animationDuration: "2.4s" }}
                    />
                  )}
                  <Icon
                    className={isCore ? "h-12 w-12" : "h-9 w-9"}
                    style={{ color: done ? "hsl(145 80% 70%)" : `hsl(${meta.color})` }}
                  />
                </div>
                <div
                  className="mt-2 text-center font-display text-[9px] tracking-[0.25em]"
                  style={{ color: done ? "hsl(145 80% 70%)" : `hsl(${meta.color})` }}
                >
                  {done ? "CLEARED" : meta.label}
                </div>
              </motion.button>
            );
          })}

          {/* Energy lines connecting stations */}
          <svg className="pointer-events-none absolute inset-0 h-full w-full" preserveAspectRatio="none">
            <defs>
              <linearGradient id="enLine" x1="0" x2="1">
                <stop offset="0%"   stopColor="hsl(199 89% 60% / 0.3)" />
                <stop offset="100%" stopColor="hsl(45 95% 60% / 0.3)" />
              </linearGradient>
            </defs>
            <path
              d="M 8 55 Q 22 30 38 60 T 70 60 T 85 35 L 50 78"
              fill="none"
              stroke="url(#enLine)"
              strokeWidth="0.4"
              strokeDasharray="2 2"
              vectorEffect="non-scaling-stroke"
              transform="scale(11.1, 6)"
            />
          </svg>
        </div>
      </div>

      {/* Floating particles */}
      {Array.from({ length: 18 }).map((_, i) => (
        <span
          key={i}
          className="pointer-events-none absolute h-1 w-1 rounded-full bg-primary/60"
          style={{
            left: `${(i * 53) % 100}%`,
            top: `${(i * 37) % 100}%`,
            animation: `twinkle ${2 + (i % 4)}s ease-in-out ${i * 0.2}s infinite`,
            boxShadow: "0 0 8px hsl(var(--primary))",
          }}
        />
      ))}

      {/* Challenge modal */}
      <AnimatePresence>
        {currentChallenge && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-40 flex items-center justify-center bg-black/75 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.7, y: 30 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.85, opacity: 0 }}
              transition={{ type: "spring", damping: 18 }}
              className="relative w-[min(560px,92vw)] overflow-hidden rounded-2xl border-2 p-6"
              style={{
                borderColor: `hsl(${KIND_META[currentChallenge.kind].color})`,
                background: "linear-gradient(180deg, rgba(10,15,40,0.95), rgba(2,4,15,0.98))",
                boxShadow: `0 0 60px hsl(${KIND_META[currentChallenge.kind].color} / 0.6)`,
              }}
            >
              {/* Header */}
              <div className="flex items-center justify-between font-display text-xs tracking-[0.3em]">
                <span style={{ color: `hsl(${KIND_META[currentChallenge.kind].color})` }}>
                  {currentChallenge.prompt} · {KIND_META[currentChallenge.kind].label}
                </span>
                <span className="flex items-center gap-1 text-foreground">
                  <Timer className="h-3 w-3" />
                  {timeLeft.toFixed(1)}s
                </span>
              </div>

              {/* Time bar */}
              <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-black/60">
                <div
                  className="h-full transition-all"
                  style={{
                    width: `${(timeLeft / currentChallenge.timeLimit) * 100}%`,
                    background: `hsl(${KIND_META[currentChallenge.kind].color})`,
                    boxShadow: `0 0 12px hsl(${KIND_META[currentChallenge.kind].color})`,
                  }}
                />
              </div>

              {/* Expression */}
              <div className="my-8 text-center">
                <div className="font-display text-4xl font-bold text-foreground text-glow md:text-6xl">
                  {currentChallenge.expression}
                </div>
              </div>

              {/* Options */}
              <div className="grid grid-cols-2 gap-3">
                {currentChallenge.options.map((opt, idx) => (
                  <motion.button
                    key={idx}
                    whileHover={{ scale: 1.04 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={(e) => {
                      const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
                      handleAnswer(idx, { x: r.left + r.width / 2, y: r.top + r.height / 2 });
                    }}
                    className="rounded-xl border-2 border-primary/40 bg-primary/5 py-5 font-display text-2xl font-bold text-foreground transition-colors hover:border-primary hover:bg-primary/15"
                  >
                    {opt}
                  </motion.button>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Success / fail flashes */}
      <AnimatePresence>
        {flash === "success" && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.45 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45 }}
            className="pointer-events-none absolute inset-0 z-50 bg-emerald-400 mix-blend-screen"
          />
        )}
        {flash === "fail" && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.5 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
            className="pointer-events-none absolute inset-0 z-50 bg-red-600 mix-blend-screen"
          />
        )}
      </AnimatePresence>

      {/* Floating +/- icon feedbacks */}
      <AnimatePresence>
        {feedbacks.map((f) => (
          <motion.div
            key={f.id}
            initial={{ opacity: 0, y: 0, scale: 0.5 }}
            animate={{ opacity: 1, y: -50, scale: 1 }}
            exit={{ opacity: 0, y: -90 }}
            transition={{ duration: 0.8 }}
            className="pointer-events-none fixed z-[60] -translate-x-1/2 font-display text-3xl font-bold"
            style={{ left: f.x, top: f.y, color: f.ok ? "hsl(145 80% 60%)" : "hsl(0 90% 60%)" }}
          >
            {f.ok ? "✓" : "✗"}
          </motion.div>
        ))}
      </AnimatePresence>

      {/* Mission cleared overlay */}
      <AnimatePresence>
        {cleared && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="absolute inset-0 z-[70] flex items-center justify-center bg-black/80 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.5 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring" }}
              className="text-center"
            >
              <div className="font-display text-xs tracking-[0.5em] text-emerald-400">VAULT BREACHED</div>
              <div className="mt-3 font-display text-5xl font-bold text-foreground text-glow md:text-7xl">
                MISSION COMPLETE
              </div>
            </motion.div>
          </motion.div>
        )}
        {energy <= 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="absolute inset-0 z-[70] flex items-center justify-center bg-red-950/85 backdrop-blur-md"
          >
            <div className="text-center">
              <div className="font-display text-xs tracking-[0.5em] text-red-400">SYSTEMS OFFLINE</div>
              <div className="mt-3 font-display text-5xl font-bold text-foreground md:text-7xl" style={{ textShadow: "0 0 20px hsl(0 90% 60%)" }}>
                MISSION FAILED
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const HudStat = ({
  icon: Icon, value, color, label, suffix,
}: { icon: typeof Coins; value: number; color: string; label: string; suffix?: string }) => (
  <div
    className="flex items-center gap-2 rounded-xl border bg-black/60 px-3 py-2 backdrop-blur-md"
    style={{ borderColor: `hsl(${color} / 0.45)`, boxShadow: `0 0 14px hsl(${color} / 0.25)` }}
  >
    <Icon className="h-4 w-4" style={{ color: `hsl(${color})` }} />
    <div className="leading-tight">
      <div className="font-display text-sm font-bold text-foreground">
        {value}{suffix}
      </div>
      <div className="font-display text-[8px] tracking-[0.3em] text-muted-foreground">{label}</div>
    </div>
  </div>
);

export default HeistGame;
