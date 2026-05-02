import { useEffect, useRef } from "react";

interface WormholeProps {
  onComplete: () => void;
}

/**
 * High-performance canvas wormhole.
 * Optimizations vs previous version:
 *  - DPR capped at 1.25 (huge fillrate win on retina)
 *  - Removed per-particle shadowBlur (the big perf killer)
 *  - Glow done via single 'lighter' composite pass
 *  - Star count 90, ring count 22, math tokens 28
 *  - Gradients/background pre-rendered to offscreen canvas
 *  - No per-frame array sort; rings stored in fixed depth order
 */
const Wormhole = ({ onComplete }: WormholeProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const flashRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    let W = 0, H = 0, cx = 0, cy = 0;

    // Offscreen background (drawn once per resize)
    const bgCanvas = document.createElement("canvas");
    const bgCtx = bgCanvas.getContext("2d")!;

    const resize = () => {
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.floor(W * dpr);
      canvas.height = Math.floor(H * dpr);
      canvas.style.width = W + "px";
      canvas.style.height = H + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cx = W / 2;
      cy = H / 2;

      bgCanvas.width = Math.floor(W * dpr);
      bgCanvas.height = Math.floor(H * dpr);
      bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const bg = bgCtx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * 0.7);
      bg.addColorStop(0, "#0a1535");
      bg.addColorStop(0.5, "#04051a");
      bg.addColorStop(1, "#000");
      bgCtx.fillStyle = bg;
      bgCtx.fillRect(0, 0, W, H);
      // vignette baked in
      const vg = bgCtx.createRadialGradient(cx, cy, Math.min(W, H) * 0.2, cx, cy, Math.max(W, H) * 0.75);
      vg.addColorStop(0, "rgba(0,0,0,0)");
      vg.addColorStop(1, "rgba(0,0,0,0.9)");
      bgCtx.fillStyle = vg;
      bgCtx.fillRect(0, 0, W, H);
    };
    resize();
    window.addEventListener("resize", resize);

    const FOCAL = 320;
    const MAX_Z = 1400;
    const SPEED = 9;

    type Ring = { z: number; rot: number; hue: number; twist: number };
    const RING_COUNT = 22;
    const rings: Ring[] = Array.from({ length: RING_COUNT }).map((_, i) => ({
      z: ((i + 0.5) / RING_COUNT) * MAX_Z,
      rot: Math.random() * Math.PI * 2,
      hue: 195 + ((i * 11) % 55),
      twist: (Math.random() - 0.5) * 0.02,
    }));

    type Star = { x: number; y: number; z: number };
    const stars: Star[] = Array.from({ length: 90 }).map(() => ({
      x: (Math.random() - 0.5) * 2000,
      y: (Math.random() - 0.5) * 2000,
      z: Math.random() * MAX_Z,
    }));

    const MATH_TOKENS = [
      "π", "∑", "∞", "√", "∫", "Δ", "θ", "λ", "Ω", "φ",
      "x²", "sin", "E=mc²", "πr²", "42", "7", "3.14", "∂", "≈", "±",
    ];
    type MathParticle = { tok: string; ang: number; rad: number; z: number; hue: number; spin: number };
    const newMath = (z: number): MathParticle => ({
      tok: MATH_TOKENS[(Math.random() * MATH_TOKENS.length) | 0],
      ang: Math.random() * Math.PI * 2,
      rad: 80 + Math.random() * 260,
      z,
      hue: 180 + Math.random() * 80,
      spin: (Math.random() - 0.5) * 0.04,
    });
    const maths: MathParticle[] = Array.from({ length: 28 }).map(() =>
      newMath(Math.random() * MAX_Z)
    );

    const start = performance.now();
    const DURATION = 3200;
    let raf = 0;
    let lastTime = start;

    const draw = (now: number) => {
      const dt = Math.min(50, now - lastTime) / 16.67; // frame-rate independent
      lastTime = now;
      const t = now - start;
      const progress = Math.min(t / DURATION, 1);
      const speed = SPEED * (1 + progress * progress * 4) * dt;

      const shakeAmp = progress * 5;
      const sx = shakeAmp ? (Math.random() - 0.5) * shakeAmp : 0;
      const sy = shakeAmp ? (Math.random() - 0.5) * shakeAmp : 0;

      // Background blit (cheap)
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(bgCanvas, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, sx, sy);

      // Stars
      ctx.fillStyle = "#dfeeff";
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        s.z -= speed * 1.4;
        if (s.z <= 1) s.z += MAX_Z;
        const k = FOCAL / s.z;
        const px = cx + s.x * k;
        const py = cy + s.y * k;
        if (px < -5 || px > W + 5 || py < -5 || py > H + 5) continue;
        const size = (1 - s.z / MAX_Z) * 2.2;
        ctx.globalAlpha = 1 - s.z / MAX_Z;
        ctx.fillRect(px, py, size, size);
      }
      ctx.globalAlpha = 1;

      // Speed streaks (only nearest 30)
      ctx.strokeStyle = "rgba(160,210,255,0.7)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < 30; i++) {
        const s = stars[i];
        const k1 = FOCAL / s.z;
        const k2 = FOCAL / Math.min(MAX_Z, s.z + speed * 5);
        ctx.moveTo(cx + s.x * k1, cy + s.y * k1);
        ctx.lineTo(cx + s.x * k2, cy + s.y * k2);
      }
      ctx.stroke();

      // Tunnel rings — additive glow in single composite pass
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < rings.length; i++) {
        const r = rings[i];
        r.z -= speed;
        r.rot += r.twist + 0.005 * dt;
        if (r.z <= 1) r.z += MAX_Z;
        const k = FOCAL / r.z;
        const radius = 700 * k;
        if (radius < 2 || radius > Math.max(W, H) * 1.6) continue;
        const alpha = Math.min(0.9, (1 - r.z / MAX_Z) * 1.3);
        ctx.strokeStyle = `hsla(${r.hue},95%,62%,${alpha})`;
        ctx.lineWidth = 2 + k * 2.5;
        ctx.beginPath();
        const wob = 1 + Math.sin(now * 0.003 + r.z * 0.01) * 0.04;
        ctx.ellipse(cx, cy, radius, radius * wob, r.rot, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalCompositeOperation = "source-over";

      // Math symbols
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (let i = 0; i < maths.length; i++) {
        const m = maths[i];
        m.z -= speed * 1.1;
        m.ang += m.spin * dt;
        if (m.z <= 1) {
          const nm = newMath(MAX_Z);
          m.tok = nm.tok; m.ang = nm.ang; m.rad = nm.rad; m.z = nm.z; m.hue = nm.hue; m.spin = nm.spin;
          continue;
        }
        const k = FOCAL / m.z;
        const px = cx + Math.cos(m.ang) * m.rad * k;
        const py = cy + Math.sin(m.ang) * m.rad * k;
        const size = Math.min(56, 8 * k + 9);
        if (size < 6) continue;
        const a = Math.min(1, (1 - m.z / MAX_Z) * 1.3);
        ctx.font = `bold ${size}px 'Orbitron',system-ui,sans-serif`;
        ctx.fillStyle = `hsla(${m.hue},90%,72%,${a})`;
        ctx.fillText(m.tok, px, py);
      }

      // Central core
      const coreR = 18 + progress * progress * 600;
      const coreA = 0.35 + progress * 0.65;
      const coreGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, coreR);
      coreGrad.addColorStop(0, `rgba(255,255,255,${coreA})`);
      coreGrad.addColorStop(0.3, `rgba(200,230,255,${coreA * 0.6})`);
      coreGrad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = coreGrad;
      ctx.fillRect(cx - coreR, cy - coreR, coreR * 2, coreR * 2);

      if (progress > 0.85 && flashRef.current) {
        const fp = (progress - 0.85) / 0.15;
        flashRef.current.style.opacity = String(Math.sin(fp * Math.PI));
      }

      if (progress < 1) {
        raf = requestAnimationFrame(draw);
      } else {
        onComplete();
      }
    };

    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [onComplete]);

  return (
    <div className="fixed inset-0 z-[100] overflow-hidden bg-black">
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      <div
        ref={flashRef}
        className="pointer-events-none absolute inset-0 bg-white"
        style={{ opacity: 0 }}
      />
    </div>
  );
};

export default Wormhole;
