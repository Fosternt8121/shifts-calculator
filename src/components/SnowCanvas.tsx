import { useEffect, useRef } from 'react';
import type { Theme } from '../types';
import { prefersReducedMotion } from '../hooks/useHaptic';

interface SnowCanvasProps {
  theme: Theme;
}

type SnowKind = 0 | 1 | 2;

interface Snowflake {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  rot: number;
  vr: number;
  phase: number;
  sway: number;
  alpha: number;
  baseAlpha: number;
  kind: SnowKind;
  color: number;
  /** > 0 — снежинка лежит на поверхности и тает */
  rest: number;
  restMax: number;
}

const PALETTES: Record<Theme, Array<[number, number, number]>> = {
  dark: [
    [255, 255, 255],
    [221, 214, 254],
    [249, 168, 212],
  ],
  light: [
    [109, 40, 217],
    [168, 85, 247],
    [236, 72, 153],
  ],
};

const TAU = Math.PI * 2;

/**
 * Снежинки на canvas поверх интерфейса.
 * Падают, сталкиваются с элементами [data-snow-collider]:
 * отскакивают от верхних граней или ложатся на них и тают.
 */
export function SnowCanvas({ theme }: SnowCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const themeRef = useRef<Theme>(theme);

  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  useEffect(() => {
    const canvasEl = canvasRef.current;
    if (!canvasEl) return;
    const context = canvasEl.getContext('2d');
    if (!context) return;
    // Явные non-null алиасы, чтобы сужение типов работало внутри вложенных функций
    const canvas: HTMLCanvasElement = canvasEl;
    const ctx: CanvasRenderingContext2D = context;

    const reduced = prefersReducedMotion();
    let w = window.innerWidth;
    let h = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let flakes: Snowflake[] = [];
    let colliders: DOMRect[] = [];
    let raf = 0;
    let running = true;
    let last = performance.now();
    let frame = 0;
    let needsCollect = true;
    let lastCollect = 0;

    function resize() {
      w = window.innerWidth;
      h = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const target = reduced
        ? 14
        : Math.max(30, Math.min(88, Math.round((w * h) / 17000)));
      if (flakes.length > target) {
        flakes.length = target;
      }
      while (flakes.length < target) {
        const f = createFlake(true);
        flakes.push(f);
      }
      needsCollect = true;
    }

    function createFlake(initial = false): Snowflake {
      const r = 2 + Math.random() * 4.2;
      const kindRoll = Math.random();
      const f: Snowflake = {
        x: Math.random() * w,
        y: initial ? Math.random() * h : -12 - Math.random() * 40,
        r,
        vx: (Math.random() - 0.5) * 10,
        vy: 22 + r * 7 + Math.random() * 24,
        rot: Math.random() * TAU,
        vr: (Math.random() - 0.5) * 0.9,
        phase: Math.random() * TAU,
        sway: 10 + Math.random() * 22,
        alpha: 0,
        baseAlpha: 0.42 + Math.random() * 0.46,
        kind: r < 2.9 ? 0 : kindRoll < 0.42 ? 0 : kindRoll < 0.72 ? 1 : 2,
        color: Math.floor(Math.random() * 3),
        rest: 0,
        restMax: 0,
      };
      f.alpha = f.baseAlpha;
      return f;
    }

    function resetFlake(f: Snowflake) {
      const r = 2 + Math.random() * 4.2;
      const kindRoll = Math.random();
      f.r = r;
      f.x = Math.random() * w;
      f.y = -12 - Math.random() * 40;
      f.vx = (Math.random() - 0.5) * 10;
      f.vy = 22 + r * 7 + Math.random() * 24;
      f.rot = Math.random() * TAU;
      f.vr = (Math.random() - 0.5) * 0.9;
      f.phase = Math.random() * TAU;
      f.sway = 10 + Math.random() * 22;
      f.baseAlpha = 0.42 + Math.random() * 0.46;
      f.alpha = f.baseAlpha;
      f.kind = r < 2.9 ? 0 : kindRoll < 0.42 ? 0 : kindRoll < 0.72 ? 1 : 2;
      f.color = Math.floor(Math.random() * 3);
      f.rest = 0;
      f.restMax = 0;
    }

    function collectColliders() {
      const next: DOMRect[] = [];
      const nodes = document.querySelectorAll<HTMLElement>('[data-snow-collider]');
      nodes.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (
          rect.width > 8 &&
          rect.height > 8 &&
          rect.bottom > -40 &&
          rect.top < h + 40 &&
          rect.right > -40 &&
          rect.left < w + 40
        ) {
          next.push(rect);
        }
      });
      colliders = next;
      lastCollect = performance.now();
    }

    function update(dt: number, time: number) {
      const wind = Math.sin(time * 0.35) * 14 + Math.sin(time * 0.13 + 1.7) * 9;

      for (const f of flakes) {
        // Снежинка лежит на поверхности и тает
        if (f.rest > 0) {
          f.rest -= dt;
          f.alpha = f.baseAlpha * Math.max(0, f.rest / f.restMax);
          let supported = false;
          for (const c of colliders) {
            if (
              f.x >= c.left - 1 &&
              f.x <= c.right + 1 &&
              Math.abs(f.y + f.r * 0.3 - c.top) < 6
            ) {
              supported = true;
              break;
            }
          }
          if (!supported) {
            f.rest = 0;
            f.alpha = f.baseAlpha;
            f.vy = 12;
            f.vx = (Math.random() - 0.5) * 10;
          } else if (f.rest <= 0) {
            resetFlake(f);
          }
          continue;
        }

        f.phase += dt * 0.6;
        const localWind = Math.sin(f.phase) * f.sway + wind;
        f.x += (f.vx + localWind) * dt;
        f.y += f.vy * dt;
        f.rot += f.vr * dt;

        if (!reduced) {
          for (const c of colliders) {
            if (
              f.x + f.r < c.left ||
              f.x - f.r > c.right ||
              f.y + f.r < c.top ||
              f.y - f.r > c.bottom
            ) {
              continue;
            }

            const nxPoint = Math.max(c.left, Math.min(f.x, c.right));
            const nyPoint = Math.max(c.top, Math.min(f.y, c.bottom));
            let dx = f.x - nxPoint;
            let dy = f.y - nyPoint;
            let dist = Math.hypot(dx, dy);

            if (dist >= f.r) continue;

            if (dist < 0.001) {
              const dl = f.x - c.left;
              const dr = c.right - f.x;
              const dtEdge = f.y - c.top;
              const db = c.bottom - f.y;
              const min = Math.min(dl, dr, dtEdge, db);
              if (min === dtEdge) {
                dx = 0;
                dy = -1;
              } else if (min === db) {
                dx = 0;
                dy = 1;
              } else if (min === dl) {
                dx = -1;
                dy = 0;
              } else {
                dx = 1;
                dy = 0;
              }
              dist = 0;
            }

            const nx = dist > 0 ? dx / dist : dx;
            const ny = dist > 0 ? dy / dist : dy;

            // Выталкиваем снежинку из коллайдера
            const push = f.r - dist;
            f.x += nx * push;
            f.y += ny * push;

            if (ny < -0.45) {
              // Верхняя грань: часть снежинок ложится и тает, остальные отскакивают
              if (f.vy > 14 && Math.random() < 0.52) {
                f.rest = f.restMax = 0.9 + Math.random() * 1.7;
                f.y = c.top - f.r * 0.35;
                f.x = Math.max(c.left + 2, Math.min(c.right - 2, f.x));
                f.vx = 0;
                f.vy = 0;
                f.vr = 0;
                f.alpha = f.baseAlpha;
                break;
              }
              f.y = c.top - f.r - 0.5;
              f.vy = -Math.max(14, Math.abs(f.vy) * 0.34);
              f.vx += (Math.random() - 0.5) * 48 + nx * 18;
              f.vr += (Math.random() - 0.5) * 3;
            } else if (ny > 0.45) {
              f.y = c.bottom + f.r + 0.5;
              f.vy = Math.abs(f.vy) * 0.25;
            } else if (nx > 0) {
              f.x = c.right + f.r + 0.5;
              f.vx = Math.abs(f.vx) * 0.4 + 12;
            } else {
              f.x = c.left - f.r - 0.5;
              f.vx = -Math.abs(f.vx) * 0.4 - 12;
            }
          }
        }

        if (f.y > h + 24 || f.x < -48 || f.x > w + 48) {
          resetFlake(f);
        }
      }
    }

    function draw() {
      ctx.clearRect(0, 0, w, h);
      const palette = PALETTES[themeRef.current];
      const alphaFactor = themeRef.current === 'light' ? 0.62 : 1;

      for (const f of flakes) {
        const [cr, cg, cb] = palette[f.color];
        const a = f.alpha * alphaFactor;
        if (a <= 0.01) continue;

        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(f.rot);
        ctx.globalAlpha = Math.min(1, a);
        const col = `rgb(${cr},${cg},${cb})`;
        ctx.fillStyle = col;
        ctx.strokeStyle = col;

        if (f.kind === 0) {
          ctx.beginPath();
          ctx.arc(0, 0, Math.max(1, f.r * 0.55), 0, TAU);
          ctx.fill();
        } else if (f.kind === 1) {
          const len = f.r * 1.45;
          ctx.lineWidth = Math.max(1.1, f.r * 0.24);
          ctx.lineCap = 'round';
          ctx.beginPath();
          for (let i = 0; i < 3; i += 1) {
            const ang = (i * Math.PI) / 3;
            const dx = Math.cos(ang) * len;
            const dy = Math.sin(ang) * len;
            ctx.moveTo(-dx, -dy);
            ctx.lineTo(dx, dy);
          }
          ctx.stroke();
        } else {
          const len = f.r * 1.65;
          ctx.lineWidth = Math.max(1, f.r * 0.2);
          ctx.lineCap = 'round';
          ctx.beginPath();
          for (let i = 0; i < 6; i += 1) {
            const ang = (i * Math.PI) / 3;
            const cx = Math.cos(ang);
            const sy = Math.sin(ang);
            ctx.moveTo(0, 0);
            ctx.lineTo(cx * len, sy * len);
            const bx = cx * len * 0.56;
            const by = sy * len * 0.56;
            const bl = len * 0.32;
            const a1 = ang + Math.PI / 3.2;
            const a2 = ang - Math.PI / 3.2;
            ctx.moveTo(bx, by);
            ctx.lineTo(bx + Math.cos(a1) * bl, by + Math.sin(a1) * bl);
            ctx.moveTo(bx, by);
            ctx.lineTo(bx + Math.cos(a2) * bl, by + Math.sin(a2) * bl);
          }
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    function loop(now: number) {
      if (!running) return;
      const dt = Math.min(0.04, Math.max(0.001, (now - last) / 1000));
      last = now;
      frame += 1;

      if (needsCollect || (frame % 6 === 0 && now - lastCollect > 90)) {
        collectColliders();
        needsCollect = false;
      }

      update(dt, now / 1000);
      draw();
      raf = requestAnimationFrame(loop);
    }

    function start() {
      if (running) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(loop);
    }

    function stop() {
      running = false;
      cancelAnimationFrame(raf);
    }

    const onVisibility = () => {
      if (document.hidden) stop();
      else start();
    };

    const onResize = () => {
      resize();
    };

    const onScroll = () => {
      needsCollect = true;
    };

    let mutationTimer = 0;
    const observer = new MutationObserver(() => {
      window.clearTimeout(mutationTimer);
      mutationTimer = window.setTimeout(() => {
        needsCollect = true;
      }, 80);
    });

    resize();
    collectColliders();
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'style', 'data-snow-collider'],
    });
    window.addEventListener('resize', onResize);
    window.addEventListener('scroll', onScroll, { passive: true, capture: true });
    document.addEventListener('visibilitychange', onVisibility);

    raf = requestAnimationFrame(loop);

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      window.clearTimeout(mutationTimer);
      observer.disconnect();
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onScroll, { capture: true });
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return <canvas ref={canvasRef} className="snow-canvas" aria-hidden="true" />;
}
