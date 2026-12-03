import { useId, type CSSProperties, type ReactNode } from "react";
import { INGREDIENTS } from "@/lib/taco-bell/data";
import { hash, makeRng } from "@/lib/taco-bell/engine";

/*
 * An illustrated drawing of an item, built from its ingredients. The shell decides the scene (taco, tostada,
 * nachos, bowl, burrito, crunch fold); each filling has its own texture and lands in the scene's "spots".
 * With `animate`, the shell pops in, fillings fall in layer by layer, sauces draw themselves, and burritos fold.
 * Food colours are the same in both themes; the panel behind the drawing is what changes.
 */

type Rng = () => number;
type Pt = { x: number; y: number };
type Scene = {
  spots: (layer: number, layers: number, count: number, rng: Rng) => Pt[];
  drizzle: (k: number, rng: Rng) => string;
  scale: number;
};

const f = (n: number) => Math.round(n * 10) / 10;
const span = (rng: Rng, a: number, b: number) => a + rng() * (b - a);
const pickOf = <T,>(rng: Rng, a: T[]) => a[Math.floor(rng() * a.length)];

/* ---------- Filling textures, each drawn around (0,0) ---------- */

type Tex = { n: number; draw: (rng: Rng) => ReactNode };
const strand = (rng: Rng, colors: string[], w: number) => {
  const len = span(rng, 5, 8);
  return (
    <path
      d={`M${f(-len)},0 q${f(len / 2)},${f(span(rng, -6, -3))} ${f(len)},0 t${f(len)},0`}
      transform={`rotate(${f(span(rng, -70, 70))})`}
      fill="none"
      stroke={pickOf(rng, colors)}
      strokeWidth={w}
      strokeLinecap="round"
    />
  );
};
const cube = (rng: Rng, size: number, fill: string, light: string, edge: string) => (
  <g transform={`rotate(${f(span(rng, -40, 40))})`}>
    <rect x={-size / 2} y={-size / 2} width={size} height={size} rx={size * 0.22} fill={fill} stroke={edge} strokeWidth="0.7" />
    <rect x={-size / 2 + 0.8} y={-size / 2 + 0.8} width={size - 1.6} height={size * 0.34} rx={size * 0.15} fill={light} opacity="0.85" />
  </g>
);
const dollop = (rng: Rng, fill: string, shade: string, light: string, flecks?: string) => (
  <g>
    <ellipse cx="1" cy="6" rx="13" ry="4" fill="#000" opacity="0.14" />
    <path d="M-13,3 C-15,-6 -7,-11 -2,-9 C1,-15 11,-12 10,-5 C16,-3 15,6 8,6 C3,9 -9,9 -13,3 Z" fill={fill} stroke={shade} strokeWidth="0.8" />
    <path d="M-8,-3 C-6,-7 -1,-7 1,-5" fill="none" stroke={light} strokeWidth="2" strokeLinecap="round" />
    <path d="M3,-8 C6,-9 8,-7 8,-5" fill="none" stroke={light} strokeWidth="1.4" strokeLinecap="round" opacity="0.8" />
    {flecks && [0, 1, 2, 3, 4].map((i) => <circle key={i} cx={f(span(rng, -9, 9))} cy={f(span(rng, -5, 4))} r={f(span(rng, 0.7, 1.4))} fill={flecks} />)}
  </g>
);
const meat = (rng: Rng, w: number, h: number, fill: string, edge: string, light: string, char: string) => (
  <g transform={`rotate(${f(span(rng, -35, 35))})`}>
    <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={h * 0.38} fill={fill} stroke={edge} strokeWidth="0.9" />
    <rect x={-w / 2 + 1.5} y={-h / 2 + 1.2} width={w - 3} height={h * 0.3} rx={h * 0.15} fill={light} opacity="0.55" />
    <path d={`M${f(-w * 0.25)},${f(-h * 0.3)} l2.5,${f(h * 0.6)} M${f(w * 0.12)},${f(-h * 0.3)} l2.5,${f(h * 0.6)}`} stroke={char} strokeWidth="1.3" strokeLinecap="round" opacity="0.75" />
  </g>
);

const TEX: Record<string, Tex> = {
  "refried beans": {
    n: 9,
    draw: (rng) => (
      <g>
        <ellipse rx={f(span(rng, 10, 13))} ry={f(span(rng, 6, 8))} fill="#8a5636" stroke="#6d4028" strokeWidth="0.8" />
        <ellipse cx={f(span(rng, -5, 2))} cy="-2.5" rx="5" ry="2" fill="#a9744e" opacity="0.8" />
        <circle cx={f(span(rng, -6, 6))} cy={f(span(rng, -2, 3))} r="1.1" fill="#5a3320" />
        <circle cx={f(span(rng, -6, 6))} cy={f(span(rng, -2, 3))} r="0.9" fill="#5a3320" />
      </g>
    ),
  },
  "seasoned rice": {
    n: 12,
    draw: (rng) => (
      <g>
        {[0, 1, 2, 3, 4].map((i) => (
          <ellipse
            key={i}
            cx={f(span(rng, -6, 6))}
            cy={f(span(rng, -4, 4))}
            rx="3.3"
            ry="1.5"
            transform={`rotate(${f(span(rng, 0, 180))})`}
            fill={pickOf(rng, ["#f6dfa6", "#f1cb80", "#f9e9c2"])}
            stroke="#c4974a"
            strokeWidth="0.4"
          />
        ))}
      </g>
    ),
  },
  "seasoned beef": {
    n: 13,
    draw: (rng) => (
      <g>
        {[0, 1, 2, 3].map((i) => (
          <circle key={i} cx={f(span(rng, -5, 5))} cy={f(span(rng, -4, 4))} r={f(span(rng, 2.6, 4.4))} fill={pickOf(rng, ["#6b3b1f", "#7d4826", "#8c552f", "#5c3019"])} stroke="#4a2613" strokeWidth="0.5" />
        ))}
        <circle cx={f(span(rng, -3, 3))} cy="-2.5" r="1.1" fill="#c08a58" opacity="0.7" />
      </g>
    ),
  },
  "grilled chicken": { n: 9, draw: (rng) => meat(rng, 17, 10, "#efd6a4", "#c49d5f", "#fff3d6", "#8a5626") },
  steak: { n: 9, draw: (rng) => meat(rng, 16, 10.5, "#7c3a26", "#51221a", "#b06a4a", "#2e130d") },
  "crispy chicken strip": {
    n: 4,
    draw: (rng) => (
      <g transform={`rotate(${f(span(rng, -30, 30))})`}>
        <path d="M-19,-2 C-18,-9 -8,-8 -3,-7 C4,-10 14,-9 18,-4 C22,2 16,8 8,7 C1,9 -7,9 -13,7 C-19,6 -21,2 -19,-2 Z" fill="#dc9230" stroke="#a66118" strokeWidth="1" />
        <path d="M-13,-4 C-8,-6 -2,-5 3,-6 C8,-7 12,-6 15,-3" fill="none" stroke="#f6c672" strokeWidth="2" strokeLinecap="round" opacity="0.8" />
        {[0, 1, 2, 3, 4, 5, 6].map((i) => <circle key={i} cx={f(span(rng, -15, 15))} cy={f(span(rng, -3, 5))} r={f(span(rng, 0.8, 1.6))} fill={i % 2 ? "#b06c1a" : "#f3bd62"} />)}
      </g>
    ),
  },
  "black beans": {
    n: 11,
    draw: (rng) => (
      <g>
        {[0, 1].map((i) => (
          <g key={i} transform={`translate(${f(span(rng, -5, 5))} ${f(span(rng, -3, 3))}) rotate(${f(span(rng, 0, 180))})`}>
            <ellipse rx="4.8" ry="3.3" fill="#2b1f30" stroke="#120c16" strokeWidth="0.5" />
            <ellipse cx="-1.2" cy="-1.1" rx="1.8" ry="0.8" fill="#8273a0" opacity="0.8" />
          </g>
        ))}
      </g>
    ),
  },
  "potato bites": {
    n: 8,
    draw: (rng) => (
      <g transform={`rotate(${f(span(rng, -30, 30))})`}>
        <rect x="-6.5" y="-6" width="13" height="12" rx="3.5" fill="#e4a838" stroke="#b0741b" strokeWidth="0.9" />
        <rect x="-5" y="-4.8" width="10" height="3.6" rx="1.8" fill="#f8d880" opacity="0.8" />
        <circle cx={f(span(rng, -3, 3))} cy="2" r="0.9" fill="#9a5c14" />
        <circle cx={f(span(rng, -3, 3))} cy="3.5" r="0.7" fill="#c23a12" />
      </g>
    ),
  },
  "cheddar cheese": { n: 12, draw: (rng) => <g>{strand(rng, ["#f59a0c", "#ffb42c", "#ee8208"], 2.3)}{strand(rng, ["#f59a0c", "#ffb42c"], 2.3)}</g> },
  "three-cheese blend": { n: 12, draw: (rng) => <g>{strand(rng, ["#f59a0c", "#ffe08a", "#fff4d8"], 2.3)}{strand(rng, ["#ffe08a", "#fff4d8", "#ffb42c"], 2.3)}</g> },
  lettuce: { n: 13, draw: (rng) => <g>{strand(rng, ["#7cc242", "#58a52c"], 2.6)}{strand(rng, ["#a8de6c", "#7cc242"], 2.4)}{strand(rng, ["#58a52c", "#c5ec93"], 2)}</g> },
  "purple cabbage": { n: 11, draw: (rng) => <g>{strand(rng, ["#8d39a8", "#6b2385"], 2.6)}{strand(rng, ["#b76dcf", "#8d39a8"], 2.4)}{strand(rng, ["#e9d3f0", "#b76dcf"], 1.6)}</g> },
  "diced tomatoes": { n: 9, draw: (rng) => cube(rng, 7.5, "#e03a29", "#f6806e", "#a82218") },
  "diced onions": { n: 10, draw: (rng) => <g>{cube(rng, 4.6, "#fbf7ee", "#ffffff", "#cdbfd6")}<g transform="translate(5 3)">{cube(rng, 4, "#f3ecf5", "#ffffff", "#cdbfd6")}</g></g> },
  "pico de gallo": {
    n: 9,
    draw: (rng) => (
      <g>
        {cube(rng, 6.5, "#e03a29", "#f6806e", "#a82218")}
        <g transform="translate(6 2)">{cube(rng, 4.2, "#fbf7ee", "#ffffff", "#cdbfd6")}</g>
        <rect x="-7" y="2" width="4" height="2.4" rx="1" fill="#4f9a2a" transform={`rotate(${f(span(rng, 0, 90))})`} />
        <rect x="2" y="-6" width="3.4" height="2" rx="1" fill="#6fba3a" />
      </g>
    ),
  },
  jalapeños: {
    n: 6,
    draw: (rng) => (
      <g transform={`rotate(${f(span(rng, 0, 90))}) scale(1 ${f(span(rng, 0.7, 1))})`}>
        <circle r="6" fill="#58a02b" stroke="#2f6e1a" strokeWidth="1.6" />
        <circle r="3.3" fill="#c3e296" />
        {[0, 1, 2].map((i) => <circle key={i} cx={f(Math.cos(i * 2.1) * 1.7)} cy={f(Math.sin(i * 2.1) * 1.7)} r="0.8" fill="#f6f1c6" />)}
      </g>
    ),
  },
  "fiesta strips": {
    n: 9,
    draw: (rng) => (
      <g transform={`rotate(${f(span(rng, -80, 80))})`}>
        <rect x="-8" y="-1.8" width="16" height="3.6" rx="1.6" fill={pickOf(rng, ["#d6332a", "#ef7a2a", "#c3261f"])} stroke="#8f1c15" strokeWidth="0.5" />
        <rect x="-6" y="-1.2" width="9" height="1" rx="0.5" fill="#ffc9a0" opacity="0.7" />
      </g>
    ),
  },
  "Flamin' Hot Fritos": {
    n: 9,
    draw: (rng) => (
      <g transform={`rotate(${f(span(rng, -90, 90))})`}>
        <path d="M-7,2 q7,-9 14,-1" fill="none" stroke="#8f1710" strokeWidth="6" strokeLinecap="round" />
        <path d="M-7,2 q7,-9 14,-1" fill="none" stroke="#d12a1c" strokeWidth="4.4" strokeLinecap="round" />
        <path d="M-5,0 q5,-6 9,-2" fill="none" stroke="#ff7a4a" strokeWidth="1.2" strokeLinecap="round" />
      </g>
    ),
  },
  guacamole: { n: 3, draw: (rng) => dollop(rng, "#86b53c", "#5f8c26", "#c2e27c", "#4d7a1c") },
  "reduced-fat sour cream": { n: 3, draw: (rng) => dollop(rng, "#fdfdf8", "#d8d4c4", "#ffffff") },
};

// Sauces are drawn as a line: [main colour, highlight, width]. Cheese sauces are thick and drip.
const DRIZZLE: Record<string, [string, string, number]> = {
  "nacho cheese sauce": ["#ffb41a", "#ffe07a", 8],
  "queso blanco": ["#f8f1dc", "#ffffff", 8],
  "red sauce": ["#a8231a", "#e0584a", 4.5],
  "creamy jalapeño sauce": ["#dfe8a8", "#f6fad8", 4],
  "creamy chipotle sauce": ["#e98a3c", "#f9c08a", 4],
  "avocado ranch": ["#b4d877", "#def2b4", 4],
  "spicy ranch": ["#f2a65e", "#fbd3a6", 4],
};

// Bottom of the pile to the top.
const STACK = [
  "refried beans", "seasoned rice", "seasoned beef", "grilled chicken", "steak", "crispy chicken strip", "black beans", "potato bites",
  "cheddar cheese", "three-cheese blend", "lettuce", "purple cabbage", "diced tomatoes", "pico de gallo", "diced onions", "jalapeños",
  "fiesta strips", "Flamin' Hot Fritos", "guacamole", "reduced-fat sour cream",
];

/* ---------- Scenes ---------- */

/** Fillings poking out of a taco: spread along the shell's open edge, each layer a little further out. */
function arcScene(cx: number, cy: number, rx: number, ry: number): Scene {
  const at = (deg: number, out: number): Pt => {
    const t = (deg * Math.PI) / 180;
    return { x: cx + (rx + out) * Math.cos(t), y: cy - (ry + out) * Math.sin(t) };
  };
  return {
    scale: 1,
    spots: (layer, layers, count, rng) => {
      const depth = Math.min(36, 16 + layers * 3.5);
      const base = -3 + (depth * (layer + 0.5)) / layers;
      return Array.from({ length: count }, (_, i) => {
        const deg = 163 - (146 * (i + 0.5 + span(rng, -0.35, 0.35))) / count;
        // The pile is tallest in the middle of the opening.
        return at(deg, base * (0.55 + 0.45 * Math.sin((deg * Math.PI) / 180)) + span(rng, -3, 3));
      });
    },
    drizzle: (k, rng) => {
      const pts = Array.from({ length: 15 }, (_, i) => at(150 - i * 8.6 + span(rng, -1.5, 1.5), (i % 2 ? 10 : 27) + k * 3));
      return smooth(pts);
    },
  };
}

/** Fillings piled on something flat: each layer sits a little higher and a little narrower. */
function moundScene(cx: number, cy: number, rx: number, ry: number, lift: number, scale = 1): Scene {
  return {
    scale,
    spots: (layer, layers, count, rng) => {
      const shrink = 1 - (0.42 * layer) / Math.max(1, layers);
      const up = Math.min(lift * layer, 34);
      return Array.from({ length: count }, (_, i) => {
        // Even spread across the width, random depth, sorted so nearer pieces overlap further ones.
        const u = ((i + 0.5 + span(rng, -0.4, 0.4)) / count) * 2 - 1;
        const v = span(rng, -1, 1) * Math.sqrt(Math.max(0, 1 - u * u));
        return { x: cx + u * rx * shrink, y: cy - up + v * ry * shrink };
      }).sort((a, b) => a.y - b.y);
    },
    drizzle: (k, rng) => {
      const w = rx * 0.72;
      const pts = Array.from({ length: 13 }, (_, i) => ({
        x: cx - w + (2 * w * i) / 12 + span(rng, -3, 3),
        y: cy - Math.min(lift * 5, 30) * (1 - Math.abs(i - 6) / 9) + (i % 2 ? ry * 0.75 : -ry * 0.75) + k * 3,
      }));
      return smooth(pts);
    },
  };
}

/** A smooth line through points: quadratic curves between midpoints. */
function smooth(p: Pt[]): string {
  let d = `M${f(p[0].x)},${f(p[0].y)}`;
  for (let i = 1; i < p.length - 1; i++) d += ` Q${f(p[i].x)},${f(p[i].y)} ${f((p[i].x + p[i + 1].x) / 2)},${f((p[i].y + p[i + 1].y) / 2)}`;
  const last = p[p.length - 1];
  return `${d} L${f(last.x)},${f(last.y)}`;
}

/* ---------- Shells ---------- */

type Look = { hi: string; lo: string; edge: string; specks: [string, string]; nSpecks: number; spots?: string; bubbles?: boolean };
const LOOKS: Record<string, Look> = {
  crunchy: { hi: "#fbd568", lo: "#e39a20", edge: "#b8741a", specks: ["#c27e16", "#fff0a8"], nSpecks: 70 },
  doritos: { hi: "#ff9d2e", lo: "#de5a17", edge: "#a83c0e", specks: ["#b8300e", "#ffd070"], nSpecks: 150 },
  soft: { hi: "#fff6e0", lo: "#ecd5a6", edge: "#c9aa72", specks: ["#e6cf9e", "#ffffff"], nSpecks: 24, spots: "#b98342" },
  chalupa: { hi: "#f9c766", lo: "#d98622", edge: "#a5611a", specks: ["#c27616", "#ffe6a0"], nSpecks: 40, bubbles: true },
  flatbread: { hi: "#fbeccb", lo: "#e2c184", edge: "#bb9658", specks: ["#d9bc84", "#ffffff"], nSpecks: 30, spots: "#8a5a2a" },
};

function domePath(cx: number, cy: number, rx: number, ry: number): string {
  return `M${cx - rx},${cy} A${rx},${ry} 0 0 1 ${cx + rx},${cy} Q${cx + rx - 1},${cy + 13} ${cx + rx - 18},${cy + 14} L${cx - rx + 18},${cy + 14} Q${cx - rx + 1},${cy + 13} ${cx - rx},${cy} Z`;
}

/** One half of a folded shell: a dome with a gradient, a rim highlight and a baked-in texture. */
function Dome({ id, look, cx, cy, rx, ry, seed, dim }: { id: string; look: Look; cx: number; cy: number; rx: number; ry: number; seed: string; dim?: boolean }) {
  const rng = makeRng(hash(seed));
  const d = domePath(cx, cy, rx, ry);
  return (
    <g>
      <defs>
        <radialGradient id={`${id}g`} cx="0.32" cy="0.25" r="0.95">
          <stop offset="0" stopColor={look.hi} />
          <stop offset="1" stopColor={look.lo} />
        </radialGradient>
        <clipPath id={`${id}c`}><path d={d} /></clipPath>
      </defs>
      <path d={d} fill={`url(#${id}g)`} stroke={look.edge} strokeWidth="1.6" strokeLinejoin="round" />
      {dim && <path d={d} fill="#3a1d05" opacity="0.28" />}
      {!dim && (
        <g clipPath={`url(#${id}c)`}>
          {Array.from({ length: look.nSpecks }, (_, i) => (
            <circle key={i} cx={f(span(rng, cx - rx, cx + rx))} cy={f(span(rng, cy - ry, cy + 12))} r={f(span(rng, 0.6, 1.5))} fill={look.specks[i % 2]} opacity={i % 2 ? 0.7 : 0.55} />
          ))}
          {look.spots && Array.from({ length: 9 }, (_, i) => (
            <ellipse key={i} cx={f(span(rng, cx - rx * 0.8, cx + rx * 0.8))} cy={f(span(rng, cy - ry * 0.75, cy + 4))} rx={f(span(rng, 4, 11))} ry={f(span(rng, 3, 6))} transform={`rotate(${f(span(rng, -30, 30))} ${cx} ${cy})`} fill={look.spots} opacity={f(span(rng, 0.25, 0.5))} />
          ))}
          {look.bubbles && Array.from({ length: 12 }, (_, i) => {
            const x = span(rng, cx - rx * 0.8, cx + rx * 0.8);
            const y = span(rng, cy - ry * 0.7, cy + 2);
            const r = span(rng, 4, 9);
            return (
              <g key={i}>
                <circle cx={f(x)} cy={f(y)} r={f(r)} fill="#f6c868" stroke="#b56c1a" strokeWidth="0.8" opacity="0.9" />
                <path d={`M${f(x - r * 0.5)},${f(y - r * 0.3)} q${f(r * 0.4)},${f(-r * 0.5)} ${f(r * 0.9)},${f(-r * 0.2)}`} fill="none" stroke="#fff3c4" strokeWidth="1.3" strokeLinecap="round" />
              </g>
            );
          })}
          {/* Shade towards the fold, light along the open rim. */}
          <path d={`M${cx - rx},${cy + 2} L${cx + rx},${cy + 2} L${cx + rx},${cy + 16} L${cx - rx},${cy + 16} Z`} fill="#000" opacity="0.1" />
          <path d={`M${cx - rx + 9},${cy - 6} A${rx - 8},${ry - 8} 0 0 1 ${cx + rx * 0.35},${cy - ry + 12}`} fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.38" />
        </g>
      )}
    </g>
  );
}

function Chip({ x, y, rot, size, seed }: { x: number; y: number; rot: number; size: number; seed: number }) {
  const rng = makeRng(seed);
  const d = `M0,${-size} L${size * 0.92},${size * 0.62} Q0,${size * 0.82} ${-size * 0.92},${size * 0.62} Z`;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <path d={d} fill="#f2b93c" stroke="#bf7d1a" strokeWidth="1.4" strokeLinejoin="round" />
      <path d={`M${-size * 0.3},${-size * 0.35} L0,${-size * 0.82} L${size * 0.2},${-size * 0.45}`} fill="none" stroke="#ffe59a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" opacity="0.8" />
      {[0, 1, 2, 3, 4, 5].map((i) => <circle key={i} cx={f(span(rng, -size * 0.4, size * 0.4))} cy={f(span(rng, -size * 0.2, size * 0.5))} r={f(span(rng, 0.7, 1.4))} fill={i % 2 ? "#b97414" : "#ffe9a6"} opacity="0.8" />)}
    </g>
  );
}

const Tortilla = ({ id, cx, cy, rx, ry, seed }: { id: string; cx: number; cy: number; rx: number; ry: number; seed: string }) => {
  const rng = makeRng(hash(seed));
  return (
    <g>
      <defs>
        <radialGradient id={`${id}t`} cx="0.4" cy="0.35" r="0.8">
          <stop offset="0" stopColor="#fff7e2" />
          <stop offset="1" stopColor="#ecd4a2" />
        </radialGradient>
        <clipPath id={`${id}tc`}><ellipse cx={cx} cy={cy} rx={rx} ry={ry} /></clipPath>
      </defs>
      <ellipse cx={cx} cy={cy + 4} rx={rx} ry={ry} fill="#c9a86e" />
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={`url(#${id}t)`} stroke="#c9aa72" strokeWidth="1.4" />
      <g clipPath={`url(#${id}tc)`}>
        {Array.from({ length: 16 }, (_, i) => (
          <ellipse key={i} cx={f(span(rng, cx - rx, cx + rx))} cy={f(span(rng, cy - ry, cy + ry))} rx={f(span(rng, 4, 12))} ry={f(span(rng, 2, 5))} fill="#b98342" opacity={f(span(rng, 0.2, 0.45))} />
        ))}
      </g>
    </g>
  );
};

/* ---------- The drawing ---------- */

const delay = (s: number): CSSProperties => ({ animationDelay: `${Math.round(s * 1000)}ms` });

export function FoodArt({ ing, animate = false, className }: { ing: string[]; animate?: boolean; className?: string }) {
  const id = useId().replace(/:/g, "");
  const has = (n: string) => ing.includes(n);
  const solids = STACK.filter(has);
  const sauces = Object.keys(DRIZZLE).filter(has);
  const kind = has("gordita flatbread")
    ? "flatbread"
    : has("chalupa shell")
      ? "chalupa"
      : has("soft flour tortilla")
        ? "soft"
        : has("large flour tortilla")
          ? has("tostada shell") ? "fold" : "burrito"
          : has("crunchy taco shell")
            ? "crunchy"
            : has("Doritos Locos shell")
              ? "doritos"
              : has("tostada shell")
                ? "tostada"
                : has("tortilla chips")
                  ? "chips"
                  : "bowl";
  const isTaco = kind in LOOKS;
  const a = animate ? " tb-anim" : "";
  const STEP = 0.36;
  const T0 = 0.45;
  const tEnd = T0 + (solids.length + sauces.length) * STEP + 0.35;

  /** Every filling and sauce, placed by the scene. `t0` is when the first one lands. */
  const fillings = (scene: Scene, seed: string, timed: boolean, withSauce = true) => (
    <g>
      {solids.map((n, layer) => {
        const tex = TEX[n];
        const rng = makeRng(hash(`${n}|${seed}`));
        const isDollop = n === "guacamole" || n === "reduced-fat sour cream";
        const pts = isDollop
          ? scene.spots(solids.length - 1, solids.length, 5, rng).filter((_, i) => i % 2 === (n === "guacamole" ? 0 : 1) || i === 2).slice(0, 3)
          : scene.spots(layer, solids.length, tex.n, rng);
        return (
          <g key={n}>
            {pts.map((p, i) => (
              <g key={i} transform={`translate(${f(p.x)} ${f(p.y)}) scale(${scene.scale})`}>
                <g className={timed ? `tb-drop${a}` : undefined} style={timed && animate ? delay(T0 + layer * STEP + i * 0.022) : undefined}>
                  {tex.draw(rng)}
                </g>
              </g>
            ))}
          </g>
        );
      })}
      {(withSauce ? sauces : []).map((n, k) => {
        const [main, light, w] = DRIZZLE[n];
        const rng = makeRng(hash(`${n}|${seed}`));
        const d = scene.drizzle(k, rng);
        const t = T0 + (solids.length + k) * STEP;
        const draw = timed ? `tb-draw${a}` : undefined;
        const st = timed && animate ? delay(t) : undefined;
        const sw = w * scene.scale;
        return (
          <g key={n} fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d={d} pathLength={1} className={draw} style={st} stroke="#000" strokeOpacity="0.16" strokeWidth={sw + 1.6} transform="translate(0 1.2)" />
            <path d={d} pathLength={1} className={draw} style={st} stroke={main} strokeWidth={sw} />
            <path d={d} pathLength={1} className={draw} style={st} stroke={light} strokeWidth={sw * 0.28} transform="translate(-0.6 -1)" opacity="0.9" />
          </g>
        );
      })}
    </g>
  );

  const pop = (t: number) => ({ className: `tb-pop${a}`, style: animate ? delay(t) : undefined });
  const shadow = (cx: number, cy: number, rx: number) => <ellipse cx={cx} cy={cy} rx={rx} ry={rx * 0.085} fill="#000" opacity="0.2" />;
  let body: ReactNode;

  if (isTaco) {
    const look = LOOKS[kind];
    const ry = kind === "soft" || kind === "flatbread" ? 94 : kind === "chalupa" ? 90 : 100;
    const rx = kind === "chalupa" ? 112 : 106;
    const scene = arcScene(165, 172, rx - 6, ry - 6);
    body = (
      <g transform="rotate(-5 160 150)">
        {shadow(160, 197, 112)}
        <g {...pop(0)}>
          <Dome id={`${id}b`} look={kind === "flatbread" ? LOOKS.crunchy : look} cx={171} cy={166} rx={rx} ry={ry} seed={`${kind}-back`} dim />
        </g>
        {fillings(scene, kind, true)}
        <g {...pop(0.12)}>
          {kind === "flatbread" && (
            <g>
              <Dome id={`${id}m`} look={LOOKS.crunchy} cx={160} cy={180} rx={rx + 3} ry={ry + 6} seed="inner" />
              <path d={smooth(Array.from({ length: 19 }, (_, i) => {
                const t = ((172 - i * 9.1) * Math.PI) / 180;
                return { x: 160 + (rx + 1) * Math.cos(t), y: 181 - (ry + (i % 2 ? 4 : 1)) * Math.sin(t) };
              }))} fill="none" stroke="#ffb42c" strokeWidth="4" strokeLinecap="round" />
            </g>
          )}
          <Dome id={`${id}f`} look={look} cx={160} cy={182} rx={rx} ry={ry} seed={`${kind}-front`} />
        </g>
      </g>
    );
  } else if (kind === "tostada") {
    const rng = makeRng(7);
    body = (
      <g>
        {shadow(160, 204, 128)}
        <g {...pop(0)}>
          <ellipse cx="160" cy="190" rx="128" ry="32" fill="#b8741a" />
          <ellipse cx="160" cy="183" rx="128" ry="32" fill={`url(#${id}tg)`} stroke="#b8741a" strokeWidth="1.5" />
          <defs>
            <radialGradient id={`${id}tg`} cx="0.4" cy="0.3" r="0.8">
              <stop offset="0" stopColor="#fbd568" />
              <stop offset="1" stopColor="#e39a20" />
            </radialGradient>
            <clipPath id={`${id}tc`}><ellipse cx="160" cy="183" rx="126" ry="30" /></clipPath>
          </defs>
          <g clipPath={`url(#${id}tc)`}>
            {Array.from({ length: 80 }, (_, i) => <circle key={i} cx={f(span(rng, 34, 286))} cy={f(span(rng, 153, 213))} r={f(span(rng, 0.6, 1.5))} fill={i % 2 ? "#fff0a8" : "#c27e16"} opacity="0.65" />)}
            {Array.from({ length: 7 }, (_, i) => <ellipse key={i} cx={f(span(rng, 50, 270))} cy={f(span(rng, 162, 204))} rx={f(span(rng, 5, 9))} ry={f(span(rng, 2, 3.5))} fill="#f8cf6a" stroke="#c58a22" strokeWidth="0.7" />)}
          </g>
          <path d="M40,176 A126,30 0 0 1 150,153" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" opacity="0.4" />
        </g>
        {fillings(moundScene(160, 174, 92, 17, 5.5), kind, true)}
      </g>
    );
  } else if (kind === "chips") {
    const chips: [number, number, number, number][] = [
      [70, 138, -38, 26], [104, 116, -16, 28], [146, 104, 6, 29], [190, 108, 24, 28], [232, 126, 44, 27], [258, 150, 62, 24],
      [58, 160, -58, 24], [92, 152, -22, 27], [132, 142, 12, 28], [176, 140, -8, 28], [216, 150, 30, 27], [156, 158, 3, 26],
    ];
    body = (
      <g>
        {shadow(160, 218, 108)}
        <g {...pop(0)}>
          <path d="M40,160 L280,160 L262,172 L58,172 Z" fill="#d6c3a0" />
        </g>
        {chips.map(([x, y, rot, size], i) => (
          <g key={i} className={`tb-drop${a}`} style={animate ? delay(0.15 + i * 0.03) : undefined}>
            <Chip x={x} y={y} rot={rot} size={size} seed={i + 3} />
          </g>
        ))}
        {fillings(moundScene(160, 148, 80, 17, 5), kind, true)}
        <g {...pop(0.05)}>
          <defs>
            <linearGradient id={`${id}tr`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#fff6e2" />
              <stop offset="1" stopColor="#e6d3b0" />
            </linearGradient>
            <clipPath id={`${id}trc`}><path d="M36,164 L284,164 L256,216 Q254,220 248,220 L72,220 Q66,220 64,216 Z" /></clipPath>
          </defs>
          <path d="M36,164 L284,164 L256,216 Q254,220 248,220 L72,220 Q66,220 64,216 Z" fill={`url(#${id}tr)`} stroke="#c2ab82" strokeWidth="1.4" strokeLinejoin="round" />
          <g clipPath={`url(#${id}trc)`}>
            {Array.from({ length: 13 }, (_, i) => <path key={i} d={`M${30 + i * 22},160 l-14,64`} stroke="#ff5a36" strokeWidth="7" opacity="0.85" />)}
            <rect x="30" y="164" width="260" height="7" fill="#fff" opacity="0.5" />
          </g>
        </g>
      </g>
    );
  } else if (kind === "bowl") {
    body = (
      <g>
        {shadow(160, 222, 96)}
        <defs>
          <linearGradient id={`${id}bw`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#2cc0a6" />
            <stop offset="1" stopColor="#0f7566" />
          </linearGradient>
        </defs>
        <g {...pop(0)}>
          <ellipse cx="160" cy="142" rx="120" ry="31" fill="#0c5a4e" stroke="#0a4a40" strokeWidth="1.5" />
          <ellipse cx="160" cy="146" rx="108" ry="24" fill="#083d35" />
        </g>
        {fillings(moundScene(160, 140, 92, 17, 5.5), kind, true)}
        <g {...pop(0.08)}>
          <path d="M40,142 A120,31 0 0 0 280,142 Q274,200 214,218 L106,218 Q46,200 40,142 Z" fill={`url(#${id}bw)`} stroke="#0a4a40" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M40,142 A120,31 0 0 0 280,142" fill="none" stroke="#7fe6d2" strokeWidth="3" opacity="0.7" />
          <path d="M58,170 Q70,200 108,210" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity="0.28" />
          <path d="M96,190 L228,190" stroke="#ffc93c" strokeWidth="5" strokeLinecap="round" opacity="0.9" />
        </g>
      </g>
    );
  } else {
    // Burrito or crunch fold. Animated: an open tortilla gets filled, then gives way to the wrapped item.
    const open = animate && (
      <g className="tb-foldout tb-anim" style={delay(tEnd)}>
        <g {...pop(0)}>
          {shadow(160, 212, 132)}
          <Tortilla id={`${id}o`} cx={160} cy={150} rx={142} ry={62} seed="open" />
          {kind === "fold" && (
            <g>
              <ellipse cx="160" cy="151" rx="78" ry="30" fill="#b8741a" />
              <ellipse cx="160" cy="147" rx="78" ry="30" fill="#f1b63a" stroke="#b8741a" strokeWidth="1.2" />
            </g>
          )}
        </g>
        {fillings(moundScene(160, 144, kind === "fold" ? 60 : 84, kind === "fold" ? 14 : 17, 4), kind, true)}
      </g>
    );
    const rng = makeRng(hash(kind));
    const done =
      kind === "burrito" ? (
        <g transform="rotate(-7 160 150)">
          {shadow(160, 206, 118)}
          <defs>
            <linearGradient id={`${id}br`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#fff8e6" />
              <stop offset="0.55" stopColor="#f3dfb4" />
              <stop offset="1" stopColor="#d9b97e" />
            </linearGradient>
            <clipPath id={`${id}brc`}><rect x="40" y="108" width="236" height="88" rx="42" /></clipPath>
            <clipPath id={`${id}fc`}><ellipse cx="256" cy="152" rx="19" ry="35" /></clipPath>
            <pattern id={`${id}pp`} width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
              <rect width="16" height="16" fill="#fff6e2" />
              <rect width="7" height="16" fill="#ff5a36" />
            </pattern>
          </defs>
          <rect x="40" y="108" width="236" height="88" rx="42" fill={`url(#${id}br)`} stroke="#c9aa72" strokeWidth="1.5" />
          <g clipPath={`url(#${id}brc)`}>
            {Array.from({ length: 16 }, (_, i) => (
              <ellipse key={i} cx={f(span(rng, 130, 240))} cy={f(span(rng, 112, 190))} rx={f(span(rng, 5, 13))} ry={f(span(rng, 2.5, 5))} fill="#b07a3a" opacity={f(span(rng, 0.22, 0.5))} />
            ))}
            <path d="M150,108 Q196,146 168,198" fill="none" stroke="#c9aa72" strokeWidth="2" />
            <path d="M154,108 Q200,146 172,198" fill="none" stroke="#fff" strokeWidth="2" opacity="0.5" />
            <path d="M60,116 Q160,104 250,116" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity="0.5" />
            {/* A striped paper sleeve over the near end. */}
            <path d="M30,100 L128,100 L136,112 L126,124 L138,138 L127,152 L139,166 L128,180 L136,200 L30,204 Z" fill={`url(#${id}pp)`} stroke="#d9c7a2" strokeWidth="1" />
            <path d="M30,170 L140,170 L140,204 L30,204 Z" fill="#000" opacity="0.1" />
          </g>
          {/* The open end, showing what's inside. */}
          <ellipse cx="256" cy="152" rx="24" ry="41" fill="#f1dcae" stroke="#c9aa72" strokeWidth="1.5" />
          <ellipse cx="256" cy="152" rx="19" ry="35" fill="#6d4a2e" />
          <g clipPath={`url(#${id}fc)`}>
            {fillings(moundScene(256, 152, 14, 28, 0, 0.62), "face", false, false)}
            {sauces.map((n, k) => <circle key={n} cx={252 + k * 7} cy={140 + k * 13} r="5" fill={DRIZZLE[n][0]} stroke="#000" strokeOpacity="0.15" />)}
          </g>
          <ellipse cx="256" cy="152" rx="19" ry="35" fill="none" stroke="#000" strokeWidth="2" opacity="0.18" />
        </g>
      ) : (
        <g>
          {shadow(160, 214, 116)}
          <defs>
            <radialGradient id={`${id}cw`} cx="0.5" cy="0.9" r="0.9">
              <stop offset="0" stopColor="#c98a3a" />
              <stop offset="0.5" stopColor="#e8bd78" />
              <stop offset="1" stopColor="#fbeccb" />
            </radialGradient>
            <clipPath id={`${id}cc`}><path d="M40,166 L280,166 Q284,188 268,204 Q262,210 250,210 L70,210 Q58,210 52,204 Q36,188 40,166 Z" /></clipPath>
            <clipPath id={`${id}ch`}><path d="M40,166 Q36,160 40,152 L78,98 Q88,84 104,84 L216,84 Q232,84 242,98 L280,152 Q284,160 280,166 Z" /></clipPath>
          </defs>
          {/* Half a crunch fold, cut side facing you: the griddled top, then the layers. */}
          <path d="M40,166 Q36,160 40,152 L78,98 Q88,84 104,84 L216,84 Q232,84 242,98 L280,152 Q284,160 280,166 Z" fill={`url(#${id}cw)`} stroke="#bb9658" strokeWidth="1.6" strokeLinejoin="round" />
          <g clipPath={`url(#${id}ch)`}>
            <path d="M160,166 L98,84 M160,166 L222,84 M160,166 L62,134 M160,166 L258,134 M160,166 L160,84" stroke="#b98a48" strokeWidth="1.6" opacity="0.7" />
            <path d="M163,166 L101,84 M163,166 L225,84 M163,166 L163,84" stroke="#fff" strokeWidth="1.4" opacity="0.4" />
            {Array.from({ length: 14 }, (_, i) => (
              <ellipse key={i} cx={f(span(rng, 80, 240))} cy={f(span(rng, 100, 160))} rx={f(span(rng, 5, 12))} ry={f(span(rng, 2.5, 5))} fill="#8a5a2a" opacity={f(span(rng, 0.18, 0.42))} />
            ))}
          </g>
          <path d="M40,166 L280,166 Q284,188 268,204 Q262,210 250,210 L70,210 Q58,210 52,204 Q36,188 40,166 Z" fill="#f1dcae" stroke="#bb9658" strokeWidth="1.6" strokeLinejoin="round" />
          <g clipPath={`url(#${id}cc)`}>
            <rect x="52" y="173" width="216" height="30" rx="12" fill="#6d4a2e" />
            {fillings(moundScene(160, 192, 96, 8, 0, 0.72), "face", false)}
            <rect x="56" y="175" width="208" height="6" rx="3" fill="#f1b63a" stroke="#b8741a" strokeWidth="0.8" />
          </g>
        </g>
      );
    body = (
      <g>
        {open}
        <g className={animate ? "tb-foldin tb-anim" : undefined} style={animate ? delay(tEnd + 0.15) : undefined}>{done}</g>
      </g>
    );
  }

  const label = `Illustration: ${ing.map((n) => INGREDIENTS[n].short).join(", ")}`;
  return (
    <svg viewBox="0 0 320 240" className={className} role="img" aria-label={label}>
      {body}
    </svg>
  );
}
