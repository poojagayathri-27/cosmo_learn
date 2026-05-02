// Mock challenge generator for Math Heist.
// Each grade scales difficulty; same gameplay everywhere.
// A "challenge" is a math problem with 4 visual options (numbers).

export type ChallengeKind = "door" | "laser" | "robot" | "core";

export interface HeistChallenge {
  kind: ChallengeKind;
  prompt: string;     // short, embedded in the action ("UNLOCK", "DECRYPT")
  expression: string; // e.g. "12 × 7"
  options: number[];
  answer: number;     // index in options
  timeLimit: number;  // seconds
}

const rand = (a: number, b: number) => Math.floor(Math.random() * (b - a + 1)) + a;

const shuffle = <T,>(arr: T[]) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const buildOptions = (correct: number): { options: number[]; answer: number } => {
  const set = new Set<number>([correct]);
  while (set.size < 4) {
    const delta = Math.max(1, Math.round(Math.abs(correct) * 0.25)) + rand(1, 6);
    const candidate = correct + (Math.random() < 0.5 ? -delta : delta);
    if (candidate >= 0 && candidate !== correct) set.add(candidate);
  }
  const opts = shuffle(Array.from(set));
  return { options: opts, answer: opts.indexOf(correct) };
};

const exprForGrade = (grade: number): { expr: string; value: number } => {
  // scale operands & operations with grade
  if (grade <= 2) {
    const a = rand(1, 9 + grade * 2);
    const b = rand(1, 9 + grade * 2);
    const op = Math.random() < 0.55 ? "+" : "−";
    const value = op === "+" ? a + b : Math.max(a, b) - Math.min(a, b);
    return { expr: `${Math.max(a,b)} ${op} ${Math.min(a,b)}`, value };
  }
  if (grade <= 4) {
    const ops = ["+", "−", "×"];
    const op = ops[rand(0, 2)];
    const a = rand(2, 12 + grade);
    const b = rand(2, 9 + grade);
    let v = 0;
    if (op === "+") v = a + b;
    else if (op === "−") v = Math.abs(a - b);
    else v = a * b;
    return { expr: `${op === "−" ? Math.max(a,b) : a} ${op} ${op === "−" ? Math.min(a,b) : b}`, value: v };
  }
  if (grade <= 6) {
    const ops = ["+", "−", "×", "÷"];
    const op = ops[rand(0, 3)];
    const a = rand(5, 25 + grade * 2);
    const b = rand(2, 12);
    let v = 0;
    let expr = "";
    if (op === "+") { v = a + b; expr = `${a} + ${b}`; }
    else if (op === "−") { v = Math.abs(a - b); expr = `${Math.max(a,b)} − ${Math.min(a,b)}`; }
    else if (op === "×") { v = a * b; expr = `${a} × ${b}`; }
    else { v = a; expr = `${a * b} ÷ ${b}`; }
    return { expr, value: v };
  }
  if (grade <= 8) {
    // squares, multi-step
    const mode = rand(0, 2);
    if (mode === 0) {
      const a = rand(6, 14 + grade);
      return { expr: `${a}²`, value: a * a };
    }
    if (mode === 1) {
      const a = rand(5, 15), b = rand(2, 9), c = rand(2, 9);
      return { expr: `${a} × ${b} + ${c}`, value: a * b + c };
    }
    const a = rand(3, 12), b = rand(2, 9);
    return { expr: `(${a} + ${b}) × ${b}`, value: (a + b) * b };
  }
  // grade 9-10: harder multi-step + simple algebra
  const mode = rand(0, 3);
  if (mode === 0) {
    const x = rand(3, 15);
    const k = rand(2, 9);
    const c = rand(1, 30);
    return { expr: `${k}x + ${c} = ${k * x + c}, x =`, value: x };
  }
  if (mode === 1) {
    const a = rand(7, 20);
    return { expr: `${a}²`, value: a * a };
  }
  if (mode === 2) {
    const a = rand(8, 30), b = rand(3, 12);
    return { expr: `${a} × ${b}`, value: a * b };
  }
  const a = rand(2, 12), b = rand(2, 8), c = rand(2, 9);
  return { expr: `${a}² − ${b} × ${c}`, value: a * a - b * c };
};

const KIND_PROMPTS: Record<ChallengeKind, string[]> = {
  door:  ["UNLOCK", "BREACH", "OVERRIDE"],
  laser: ["DISABLE", "DECRYPT", "BYPASS"],
  robot: ["HACK", "STUN", "SHUTDOWN"],
  core:  ["EXTRACT", "FINAL CRACK", "VAULT KEY"],
};

export const buildChallenge = (grade: number, kind: ChallengeKind): HeistChallenge => {
  const { expr, value } = exprForGrade(grade);
  const { options, answer } = buildOptions(value);
  const baseTime = 12;
  // higher grades, faster timer
  const time = Math.max(5, baseTime - Math.floor(grade / 2) - (kind === "robot" ? 3 : kind === "core" ? 2 : 0));
  const prompts = KIND_PROMPTS[kind];
  return {
    kind,
    prompt: prompts[rand(0, prompts.length - 1)],
    expression: expr,
    options,
    answer,
    timeLimit: time,
  };
};

// Build the full mission: 6 sequential interactive objects, ending with the vault core
export const buildMission = (grade: number) => {
  const sequence: ChallengeKind[] = ["door", "laser", "robot", "door", "laser", "robot", "core"];
  return sequence.map((k) => buildChallenge(grade, k));
};
