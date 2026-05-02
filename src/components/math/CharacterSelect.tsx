import { motion } from "framer-motion";
import { ArrowRight, Sparkles } from "lucide-react";
import { AGENTS, type Agent } from "@/data/agents";

interface Props {
  grade: number;
  onSelect: (agent: Agent) => void;
}

const CharacterSelect = ({ grade, onSelect }: Props) => {
  return (
    <section className="relative z-20 mx-auto max-w-6xl px-6 pt-2 text-center animate-fade-in">
      <p className="font-display text-xs tracking-[0.4em] text-muted-foreground">GRADE {grade} · BRIEFING</p>
      <h1 className="mt-2 font-display text-3xl font-bold tracking-[0.3em] text-foreground text-glow md:text-5xl">
        SELECT YOUR AGENT
      </h1>
      <p className="mx-auto mt-3 max-w-xl font-body text-sm text-muted-foreground">
        Each operative brings a unique edge to the heist. Choose wisely — the vault won't crack itself.
      </p>

      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {AGENTS.map((a, i) => (
          <motion.button
            key={a.id}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08 }}
            whileHover={{ y: -6, scale: 1.02 }}
            onClick={() => onSelect(a)}
            className="group relative overflow-hidden rounded-2xl border-2 bg-card/40 text-left backdrop-blur-md transition-all"
            style={{
              borderColor: `hsl(${a.color} / 0.4)`,
              boxShadow: `0 0 30px hsl(${a.color} / 0.15)`,
            }}
          >
            <div className="relative aspect-[4/5] overflow-hidden">
              <img
                src={a.image}
                alt={`${a.name} the ${a.codename}`}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent" />
              <div
                className="absolute inset-0 opacity-0 transition-opacity group-hover:opacity-100"
                style={{ background: `radial-gradient(circle at 50% 80%, hsl(${a.color} / 0.35), transparent 70%)` }}
              />
              <div className="absolute left-3 top-3 rounded-md border px-2 py-0.5 font-display text-[10px] tracking-[0.3em] backdrop-blur"
                style={{ borderColor: `hsl(${a.color})`, color: `hsl(${a.color})`, background: "rgba(0,0,0,0.4)" }}>
                {a.role}
              </div>
            </div>
            <div className="p-4">
              <div className="font-display text-2xl font-bold text-foreground text-glow">{a.name}</div>
              <div className="font-display text-[10px] tracking-[0.3em]" style={{ color: `hsl(${a.color})` }}>
                {a.codename}
              </div>
              <div className="mt-3 flex items-start gap-2 rounded-lg bg-black/40 p-2 text-left">
                <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: `hsl(${a.color})` }} />
                <span className="font-body text-xs text-muted-foreground">{a.perk}</span>
              </div>
              <div className="mt-3 flex items-center justify-end gap-1 font-display text-[11px] tracking-widest text-foreground opacity-70 transition group-hover:opacity-100">
                DEPLOY <ArrowRight className="h-3 w-3" />
              </div>
            </div>
          </motion.button>
        ))}
      </div>
    </section>
  );
};

export default CharacterSelect;
