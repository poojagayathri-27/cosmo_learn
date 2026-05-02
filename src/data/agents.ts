import cipher from "@/assets/agent-cipher.jpg";
import nova from "@/assets/agent-nova.jpg";
import rook from "@/assets/agent-rook.jpg";
import echo from "@/assets/agent-echo.jpg";

export interface Agent {
  id: string;
  name: string;
  codename: string;
  role: string;
  perk: string;
  color: string; // hsl
  image: string;
}

export const AGENTS: Agent[] = [
  { id: "cipher", name: "CIPHER",  codename: "The Hacker",     role: "Code Breaker",        perk: "+3s on door locks",        color: "199 89% 60%", image: cipher },
  { id: "nova",   name: "NOVA",    codename: "The Blade",      role: "Stealth Operative",   perk: "Lasers cool down faster",  color: "300 80% 65%", image: nova },
  { id: "rook",   name: "ROOK",    codename: "The Demolisher", role: "Heavy Specialist",    perk: "Robots stunned 1 extra hit",color: "20 95% 60%",  image: rook },
  { id: "echo",   name: "ECHO",    codename: "The Ghost",      role: "Recon Scout",         perk: "+10% crystal rewards",     color: "145 80% 55%", image: echo },
];
