import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { ArrowLeft, RotateCcw, Trophy } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import Wormhole from "@/components/math/Wormhole";
import CharacterSelect from "@/components/math/CharacterSelect";
import HeistGame from "@/components/math/HeistGame";
import { type Agent } from "@/data/agents";
import spaceBg from "@/assets/space-bg.jpg";
import earthImg from "@/assets/earth.png";

type Phase = "wormhole" | "grade" | "agent" | "play" | "reward";

interface Reward {
  coins: number;
  energy: number;
  crystals: number;
  cleared: boolean;
}

const MathPlanet = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const startWithWormhole = (location.state as { wormhole?: boolean } | null)?.wormhole ?? true;

  const [phase, setPhase] = useState<Phase>(startWithWormhole ? "wormhole" : "grade");
  const [grade, setGrade] = useState<number | null>(null);
  const [agent, setAgent] = useState<Agent | null>(null);
  const [reward, setReward] = useState<Reward | null>(null);

  const [progress, setProgress] = useState<Record<number, boolean>>(() => {
    try { return JSON.parse(localStorage.getItem("mathHeistCleared") || "{}"); } catch { return {}; }
  });

  useEffect(() => {
    localStorage.setItem("mathHeistCleared", JSON.stringify(progress));
  }, [progress]);

  const handleFinish = (r: Reward) => {
    setReward(r);
    if (r.cleared && grade) setProgress((p) => ({ ...p, [grade]: true }));
    setPhase("reward");
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-background">
      {phase !== "play" && (
        <>
          <img
            src={spaceBg}
            alt="Math planet surface from orbit"
            className="absolute inset-0 h-full w-full object-cover opacity-60"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-background/70 via-background/40 to-background/90" />
        </>
      )}

      {phase === "wormhole" && <Wormhole onComplete={() => setPhase("grade")} />}

      {phase !== "wormhole" && phase !== "play" && (
        <header className="relative z-30 flex items-center justify-between px-8 py-6 md:px-14">
          <Button
            variant="ghost"
            onClick={() => {
              if (phase === "reward") setPhase("agent");
              else if (phase === "agent") setPhase("grade");
              else navigate("/");
            }}
            className="text-foreground"
          >
            <ArrowLeft className="h-4 w-4" /> Back
          </Button>
          <div className="flex items-center gap-3">
            <img src={earthImg} alt="" className="h-8 w-8 planet-glow" />
            <span className="font-display text-sm tracking-[0.3em] text-foreground text-glow">
              MATH HEIST · ORBITAL VAULT
            </span>
          </div>
        </header>
      )}

      {phase === "grade" && (
        <section className="relative z-20 mx-auto max-w-5xl px-6 pt-2 text-center animate-fade-in">
          <h1 className="font-display text-3xl font-bold tracking-[0.3em] text-foreground text-glow md:text-5xl">
            CHOOSE YOUR GRADE
          </h1>
          <p className="mt-3 font-body text-sm text-muted-foreground">
            Your grade tunes the vault's challenge complexity
          </p>

          <div className="mt-10 grid grid-cols-2 gap-5 sm:grid-cols-5">
            {Array.from({ length: 10 }).map((_, i) => {
              const g = i + 1;
              const cleared = progress[g];
              return (
                <button
                  key={g}
                  onClick={() => { setGrade(g); setPhase("agent"); }}
                  className="group relative flex aspect-square flex-col items-center justify-center rounded-2xl border border-primary/30 bg-card/40 backdrop-blur-md transition-all hover:scale-105 hover:border-primary hover:bg-primary/10 hover:shadow-[0_0_30px_hsl(var(--primary)/0.5)]"
                >
                  <span className="font-display text-[10px] tracking-[0.3em] text-muted-foreground">GRADE</span>
                  <span className="font-display text-4xl font-bold text-foreground text-glow">{g}</span>
                  {cleared && (
                    <span className="mt-2 inline-flex items-center gap-1 rounded-full border border-emerald-400/60 px-2 py-0.5 font-display text-[8px] tracking-widest text-emerald-300">
                      <Trophy className="h-2.5 w-2.5" /> CLEARED
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {phase === "agent" && grade && (
        <CharacterSelect grade={grade} onSelect={(a) => { setAgent(a); setPhase("play"); }} />
      )}

      {phase === "play" && grade && agent && (
        <section className="absolute inset-0 z-20">
          <HeistGame
            grade={grade}
            agent={agent}
            onFinish={handleFinish}
            onExit={() => setPhase("agent")}
          />
        </section>
      )}

      {phase === "reward" && reward && grade && agent && (
        <section className="relative z-20 mx-auto max-w-3xl px-6 pt-4 text-center animate-fade-in">
          <motion.div
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring" }}
            className="rounded-2xl border-2 border-primary/40 bg-card/50 p-10 backdrop-blur-md"
            style={{ boxShadow: "0 0 60px hsl(var(--primary) / 0.3)" }}
          >
            <Trophy className={`mx-auto h-14 w-14 ${reward.cleared ? "text-yellow-400" : "text-muted-foreground"}`} />
            <h2 className="mt-4 font-display text-3xl font-bold tracking-[0.3em] text-foreground text-glow md:text-5xl">
              {reward.cleared ? "VAULT CRACKED" : "MISSION ABORTED"}
            </h2>
            <p className="mt-2 font-body text-sm text-muted-foreground">
              Agent {agent.name} · Grade {grade}
            </p>

            <div className="mt-8 grid grid-cols-3 gap-4">
              <Stat label="COINS"    value={reward.coins}    color="45 95% 60%" />
              <Stat label="ENERGY"   value={reward.energy}   color="199 89% 60%" suffix="%" />
              <Stat label="CRYSTALS" value={reward.crystals} color="280 80% 65%" />
            </div>

            <div className="mt-8 flex justify-center gap-3">
              <Button onClick={() => setPhase("play")} className="font-display tracking-widest">
                <RotateCcw className="h-4 w-4" /> REPLAY
              </Button>
              <Button variant="outline" onClick={() => setPhase("agent")} className="font-display tracking-widest">
                CHANGE AGENT
              </Button>
              <Button variant="ghost" onClick={() => setPhase("grade")} className="font-display tracking-widest">
                NEW GRADE
              </Button>
            </div>
          </motion.div>
        </section>
      )}
    </div>
  );
};

const Stat = ({ label, value, color, suffix }: { label: string; value: number; color: string; suffix?: string }) => (
  <div
    className="rounded-xl border bg-black/40 p-4"
    style={{ borderColor: `hsl(${color} / 0.4)`, boxShadow: `0 0 20px hsl(${color} / 0.15)` }}
  >
    <div className="font-display text-3xl font-bold text-foreground" style={{ color: `hsl(${color})` }}>
      {value}{suffix}
    </div>
    <div className="mt-1 font-display text-[10px] tracking-[0.3em] text-muted-foreground">{label}</div>
  </div>
);

export default MathPlanet;
