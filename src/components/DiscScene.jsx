import { useCallback, useEffect, useRef, useState } from "react";
import { LOGO_PATHS } from "./Logo";
import { clamp01, flight, packPoints } from "../lib/discs";
import { formatExact } from "../lib/format";
import { prefersReducedMotion } from "../lib/scroll";
import { useFrameLoop } from "../lib/useFrameLoop";

/*
 * «Один диск — один сертификат». Сцена закреплена, пока страницу листают:
 * 0 — диски висят в темноте, 1 — платиновые складываются в своё число,
 * 2 — золотые в своё, 3 — все вместе в знак лейбла, рядом остальные цифры.
 */
const FLIGHTS = [[0.05, 0.24], [0.36, 0.56], [0.68, 0.88]]; // отрезки прокрутки, когда диски в полёте
const PHASE_AT = [0.16, 0.47, 0.8]; // с какого места меняется подпись
const SPRITE = 96;
const FOLLOW = 0.009; // как быстро сцена догоняет прокрутку (доля за мс)
const POINTER_RADIUS = 130;
const MAX_DPR = 2;
const WIDE = 900;
const TAU = Math.PI * 2;

const METALS = {
  platinum: { stops: ["#f7f8fb", "#8f949e", "#e9ebf0", "#6f747d", "#ffffff", "#989da7", "#f7f8fb"], label: "#17171a", dot: "#f4f4f2" },
  gold: { stops: ["#fff6a0", "#b58a00", "#f5e52a", "#8a6500", "#fffbd0", "#c79c08", "#fff6a0"], label: "#000", dot: "#f5e52a" }
};

/** Диск рисуем один раз, дальше только поворачиваем готовую картинку */
function discSprite({ stops, label, dot }) {
  const c = document.createElement("canvas");
  c.width = c.height = SPRITE;
  const g = c.getContext("2d");
  const r = SPRITE / 2;
  const metal = g.createConicGradient ? g.createConicGradient(0, r, r) : g.createLinearGradient(0, 0, SPRITE, SPRITE);
  stops.forEach((color, i) => metal.addColorStop(i / (stops.length - 1), color));
  const disc = (radius, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(r, r, radius, 0, TAU); g.fill(); };
  disc(r - 1, metal);
  g.strokeStyle = "rgba(0, 0, 0, 0.16)";
  g.lineWidth = 1;
  for (let k = r * 0.46; k < r * 0.94; k += 5) { g.beginPath(); g.arc(r, r, k, 0, TAU); g.stroke(); }
  disc(r * 0.36, label);
  disc(r * 0.07, dot);
  return c;
}

/** Фигура как функция «точка внутри?»: рисуем её на скрытом холсте и смотрим прозрачность */
function shapeMask(width, height, paint) {
  const c = document.createElement("canvas");
  c.width = Math.ceil(width);
  c.height = Math.ceil(height);
  const g = c.getContext("2d", { willReadFrequently: true });
  paint(g);
  const { data } = g.getImageData(0, 0, c.width, c.height);
  return (x, y) => data[(Math.floor(y) * c.width + Math.floor(x)) * 4 + 3] > 128;
}

const FONT = '800 100px "Onest Variable", "Helvetica Neue", Arial, sans-serif';

function textPoints(text, width, height, count) {
  const probe = document.createElement("canvas").getContext("2d");
  probe.font = FONT;
  const m = probe.measureText(text);
  const inkHeight = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  const inkWidth = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
  const k = Math.min(width / inkWidth, height / inkHeight);
  const w = inkWidth * k;
  const h = inkHeight * k;
  const { points, step } = packPoints(shapeMask(w, h, (g) => {
    g.scale(k, k);
    g.font = FONT;
    g.fillText(text, m.actualBoundingBoxLeft, m.actualBoundingBoxAscent);
  }), w, h, count);
  return { points: points.map(([x, y]) => [x - w / 2, y - h / 2]), step };
}

function logoPoints(width, height, count) {
  const k = Math.min(width / 52, height / 40);
  const w = 52 * k;
  const h = 40 * k;
  const { points, step } = packPoints(shapeMask(w, h, (g) => {
    g.scale(k, k);
    LOGO_PATHS.forEach((d) => g.fill(new Path2D(d)));
  }), w, h, count);
  return { points: points.map(([x, y]) => [x - w / 2, y - h / 2]), step };
}

/** Повторяемая «случайность»: раскладка не меняется при повороте телефона */
const noise = (i, salt) => { const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453; return x - Math.floor(x); };

/** Все положения каждого диска для текущего размера экрана: [x, y, радиус, непрозрачность] */
function layoutDiscs(W, H, platinum, gold) {
  const total = platinum + gold;
  const wide = W >= WIDE;
  const size = clamp01(0.45 + W / 2600); // на телефоне диски мельче, иначе закрывают весь экран
  const boxW = wide ? Math.min(W * 0.62, 1100) : W * 0.9;
  const boxH = H * (wide ? 0.5 : 0.3);
  const cx = W / 2;
  const cy = H * (wide ? 0.44 : 0.42);
  const p = textPoints(String(platinum), boxW, boxH, platinum);
  const g = textPoints(String(gold), boxW, boxH, gold);
  const logo = logoPoints(wide ? W * 0.4 : W * 0.8, H * (wide ? 0.6 : 0.32), total);
  const [lx, ly] = wide ? [W * 0.29, H * 0.52] : [W / 2, H * 0.3];

  return Array.from({ length: total }, (_, i) => {
    const isPlatinum = i < platinum;
    const depth = noise(i, 1);
    const far = (salt) => [noise(i, salt) * W * 1.1 - W * 0.05, noise(i, salt + 1) * H * 1.1 - H * 0.05, (3 + depth * 7) * size, 0.1 + depth * 0.22];
    const start = [noise(i, 2) * W * 1.1 - W * 0.05, noise(i, 3) * H * 1.1 - H * 0.05, (5 + depth ** 3 * 34) * size, 0.25 + depth * 0.75];
    const at = ({ points, step }, k, x, y) => [x + points[k][0], y + points[k][1], step * 0.47, 1];
    // Порядок в знаке перемешан, чтобы платина и золото легли вперемежку. 389 взаимно просто с числом дисков
    return {
      isPlatinum,
      delay: noise(i, 4),
      spin: noise(i, 5) < 0.5 ? 1 : 2,
      bend: (noise(i, 6) - 0.5) * Math.min(W, 900) * 0.35,
      stops: [
        start,
        isPlatinum ? at(p, i, cx, cy) : far(7),
        isPlatinum ? far(9) : at(g, i - platinum, cx, cy),
        at(logo, (i * 389) % total, lx, ly)
      ],
      dx: 0, dy: 0
    };
  });
}

const statOf = (stats, word) => stats.find((s) => s.label.includes(word));

export default function DiscScene({ since, intro, stats }) {
  const platinum = statOf(stats, "платин");
  const gold = statOf(stats, "золот");
  const rest = stats.filter((s) => s !== platinum && s !== gold);

  const root = useRef(null);
  const canvas = useRef(null);
  const scene = useRef(null);
  const [phase, setPhase] = useState(0);
  const still = prefersReducedMotion();

  const render = useCallback((dt, now) => {
    const s = scene.current;
    if (!s) return;
    const { ctx, dpr, W, H, discs, sprites, pointer } = s;
    const box = root.current.getBoundingClientRect();
    const target = s.still ? 1 : clamp01(-box.top / Math.max(1, box.height - H));
    s.progress = s.still ? 1 : s.progress + (target - s.progress) * Math.min(1, dt * FOLLOW);
    const { progress } = s;

    const next = PHASE_AT.filter((x) => progress >= x).length;
    if (next !== s.phase) { s.phase = next; setPhase(next); }

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W * dpr, H * dpr);
    const lift = s.still ? 0 : Math.min(1, dt * 0.012);

    for (let i = 0; i < discs.length; i++) {
      const d = discs[i];
      // Текущий перелёт — последний начавшийся; остальные либо закончены, либо впереди
      let leg = 0;
      while (leg < 2 && progress >= FLIGHTS[leg + 1][0]) leg++;
      const t = flight(progress, FLIGHTS[leg], d.delay);
      const [ax, ay, ar, ao] = d.stops[leg];
      const [bx, by, br, bo] = d.stops[leg + 1];
      const arc = Math.sin(t * Math.PI);
      const idle = 1 - (leg === 0 ? t : 1);
      let x = ax + (bx - ax) * t + arc * d.bend + Math.sin(now * 0.0004 + i) * 10 * idle;
      let y = ay + (by - ay) * t - arc * Math.abs(d.bend) * 0.5 + Math.cos(now * 0.0005 + i * 2) * 10 * idle;
      const r = (ar + (br - ar) * t) * (1 + arc * 0.7);
      const alpha = ao + (bo - ao) * t;

      // Курсор расталкивает диски, потом они возвращаются на место
      let pushX = 0, pushY = 0;
      if (pointer.on) {
        const px = x - pointer.x, py = y - pointer.y;
        const dist = Math.hypot(px, py);
        if (dist < POINTER_RADIUS && dist > 0.01) {
          const force = (1 - dist / POINTER_RADIUS) ** 2 * 70;
          pushX = (px / dist) * force;
          pushY = (py / dist) * force;
        }
      }
      d.dx += (pushX - d.dx) * lift;
      d.dy += (pushY - d.dy) * lift;
      x += d.dx;
      y += d.dy;

      // В полёте диск кувыркается, а блик на металле всегда смотрит на источник света — курсор
      const flip = Math.max(0.12, Math.abs(Math.cos(t * Math.PI * d.spin)));
      const glint = Math.atan2(pointer.y - y, pointer.x - x);
      const cos = Math.cos(glint), sin = Math.sin(glint);
      const k = dpr * (r * 2) / SPRITE;
      ctx.globalAlpha = alpha;
      ctx.setTransform(cos * k * flip, sin * k, -sin * k * flip, cos * k, x * dpr, y * dpr);
      ctx.drawImage(d.isPlatinum ? sprites.platinum : sprites.gold, -SPRITE / 2, -SPRITE / 2);
    }
    ctx.globalAlpha = 1;
  }, []);

  useEffect(() => {
    const el = canvas.current;
    const ctx = el.getContext("2d");
    if (!ctx) return undefined;
    const sprites = { platinum: discSprite(METALS.platinum), gold: discSprite(METALS.gold) };
    let width = 0, height = 0;

    const resize = (force = false) => {
      const W = el.clientWidth, H = el.clientHeight;
      if (!W || !H || (!force && W === width && H === height)) return;
      width = W; height = H;
      const dpr = Math.min(devicePixelRatio || 1, MAX_DPR);
      el.width = Math.round(W * dpr);
      el.height = Math.round(H * dpr);
      const prev = scene.current;
      scene.current = {
        ctx, dpr, W, H, sprites, still,
        discs: layoutDiscs(W, H, platinum.value, gold.value),
        progress: prev?.progress ?? 0, phase: prev?.phase ?? 0,
        pointer: { x: W * 0.7, y: H * 0.1, on: false }
      };
      if (still) render(0, 0);
    };
    resize();
    const ro = new ResizeObserver(() => resize());
    ro.observe(el);
    // Цифры строятся по форме букв: ждём настоящий шрифт
    let alive = true;
    document.fonts?.load(FONT, "0123456789").then(() => alive && resize(true), () => {});
    return () => { alive = false; ro.disconnect(); scene.current = null; };
  }, [platinum.value, gold.value, still, render]);

  useFrameLoop(root, render, !still);

  const onMove = (e) => {
    if (!scene.current) return;
    const b = canvas.current.getBoundingClientRect();
    scene.current.pointer = { x: e.clientX - b.left, y: e.clientY - b.top, on: true };
  };
  const onLeave = () => { if (scene.current) scene.current.pointer.on = false; };

  const step = (n) => `discs__step discs__step--${n} ${phase === n || still ? "is-on" : ""}`;
  return (
    <section className={`discs ${still ? "discs--still" : ""}`} ref={root} aria-labelledby="h-label">
      <div className="discs__stage" data-phase={still ? undefined : phase} onPointerMove={onMove} onPointerLeave={onLeave} onPointerUp={(e) => e.pointerType !== "mouse" && onLeave()} onPointerCancel={onLeave}>
        <canvas className="discs__canvas" ref={canvas} aria-hidden="true" />
        <div className={step(0)}>
          <h2 className="h-xl" id="h-label">С {since} года</h2>
          <p>{intro}</p>
        </div>
        {[platinum, gold].map((s, i) => (
          <p key={s.label} className={step(i + 1)}>
            <b>{formatExact(s.value)}{s.suffix}</b>
            <span>{s.label}. Один диск — один сертификат</span>
          </p>
        ))}
        <ul className={step(3)}>
          {rest.map((s) => <li key={s.label}><b>{formatExact(s.value)}{s.suffix}</b><span>{s.label}</span></li>)}
        </ul>
      </div>
    </section>
  );
}
