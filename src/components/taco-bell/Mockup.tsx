import { useId } from "react";
import { makeRng } from "@/lib/taco-bell/engine";

// Food colours for the drawing. They stay the same in both themes, on a panel that changes with the theme.
const FILL: Record<string, string> = {
  "seasoned beef": "#7a4a2a",
  "grilled chicken": "#e9c48a",
  steak: "#8c3b2b",
  "crispy chicken strip": "#d99a3a",
  lettuce: "#6cbf3a",
  "diced tomatoes": "#e0402e",
  "cheddar cheese": "#f4a300",
  "three-cheese blend": "#ffd34d",
  "seasoned rice": "#f2d49b",
  "black beans": "#2b2230",
  "refried beans": "#8a5a3c",
  "diced onions": "#f5f0e6",
  jalapeños: "#3f8f2f",
  guacamole: "#8cc152",
  "pico de gallo": "#e65a3c",
  "purple cabbage": "#8e44ad",
  "potato bites": "#e0b050",
  "fiesta strips": "#ff7a2e",
  "Flamin' Hot Fritos": "#d1281f",
};
const SAUCE: Record<string, string> = {
  "creamy chipotle sauce": "#e8833a",
  "reduced-fat sour cream": "#fbfbf5",
  "spicy ranch": "#f0a35e",
  "avocado ranch": "#b6d77a",
  "creamy jalapeño sauce": "#d8e6a8",
  "red sauce": "#b3261e",
  "nacho cheese sauce": "#ffbf1f",
  "queso blanco": "#f7f3e3",
};
const SHELL: Record<string, string> = { "Crunchy taco": "#f2c14e", "Chalupa shell": "#e0a94a", "Soft taco": "#f6e7c8", Flatbread: "#efd9a8" };
const EDGE = "rgba(0,0,0,0.27)";
const SOFT = "rgba(0,0,0,0.2)";

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** A small drawing of an item: the casing sets the shape, fillings are coloured blobs, sauces are drizzled lines. */
export function Mockup({ ing, casing, className }: { ing: string[]; casing: string; className?: string }) {
  const clip = useId();
  const rng = makeRng(hash(ing.join("|")));
  const u = (a: number, b: number) => Math.round(a + rng() * (b - a));
  const fill = ing.filter((i) => i in FILL);
  const sauces = ing.filter((i) => i in SAUCE);

  const blobs = (x: [number, number], y: [number, number], n: number) =>
    Array.from({ length: n }, (_, k) => (
      <ellipse key={`b${x[0]}-${k}`} cx={u(...x)} cy={u(...y)} rx={u(6, 12)} ry={u(4, 8)} fill={fill.length ? FILL[fill[k % fill.length]] : "#cccccc"} stroke={SOFT} />
    ));
  const drizzle = (y0: number, x0 = 50, x1 = 190) =>
    sauces.map((s, j) => {
      const pts: string[] = [];
      for (let x = x0; x <= x1; x += 14) pts.push(`${x},${y0 + j * 6 + (Math.floor(x / 14) % 2 ? 8 : 0)}`);
      return <polyline key={s} points={pts.join(" ")} fill="none" stroke={SAUCE[s]} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />;
    });

  let body: React.ReactNode;
  if (casing in SHELL) {
    const shell = casing === "Crunchy taco" && ing.includes("Doritos Locos shell") ? "#ff7b1c" : SHELL[casing];
    body = (
      <>
        {blobs([48, 192], [52, 82], 26)}
        {drizzle(52)}
        <path d="M30 70 Q120 175 210 70 L200 78 Q120 160 40 78Z" fill="rgba(0,0,0,0.07)" />
        <path d="M28 66 Q120 180 212 66 Q190 80 120 84 Q50 80 28 66Z" fill={shell} stroke={EDGE} strokeWidth={2} />
        {casing === "Chalupa shell" && <path d="M40 80 Q120 150 200 80" fill="none" stroke="#c98a2a" strokeWidth={3} strokeDasharray="3 6" />}
        {casing === "Flatbread" && (
          <g fill="#c9a060">
            {Array.from({ length: 10 }, (_, k) => <circle key={k} cx={u(60, 180)} cy={u(92, 120)} r={3} />)}
          </g>
        )}
      </>
    );
  } else if (casing === "Burrito") {
    body = (
      <>
        <rect x={30} y={48} width={170} height={80} rx={40} fill="#f6e7c8" stroke={EDGE} strokeWidth={2} />
        <path d="M60 52 Q80 88 60 124" fill="none" stroke="rgba(0,0,0,0.13)" strokeWidth={3} />
        <ellipse cx={196} cy={88} rx={26} ry={40} fill="#f3dfb8" stroke={EDGE} strokeWidth={2} />
        <clipPath id={clip}>
          <ellipse cx={196} cy={88} rx={20} ry={33} />
        </clipPath>
        <g clipPath={`url(#${clip})`}>
          {blobs([176, 216], [55, 121], 30)}
          {sauces.flatMap((s) => Array.from({ length: 4 }, (_, k) => <circle key={`${s}${k}`} cx={u(178, 214)} cy={u(58, 118)} r={5} fill={SAUCE[s]} />))}
        </g>
      </>
    );
  } else if (casing === "Tostada") {
    body = (
      <>
        <ellipse cx={120} cy={104} rx={100} ry={30} fill="#e8b552" stroke={EDGE} strokeWidth={2} />
        {blobs([40, 200], [82, 112], 34)}
        {drizzle(86, 40, 200)}
      </>
    );
  } else if (casing === "Chips") {
    body = (
      <>
        {Array.from({ length: 16 }, (_, k) => {
          const x = u(30, 190);
          const y = u(80, 125);
          return <polygon key={k} points={`${x},${y} ${x + 34},${y + u(-8, 8)} ${x + u(8, 26)},${y - 26}`} fill="#f0c04a" stroke="#c78f20" />;
        })}
        {blobs([50, 190], [70, 100], 24)}
        {drizzle(72, 46, 194)}
      </>
    );
  } else {
    body = (
      <>
        {blobs([50, 190], [56, 84], 30)}
        {drizzle(58)}
        <path d="M28 70 Q120 70 212 70 Q200 140 120 142 Q40 140 28 70Z" fill="#702082" stroke={EDGE} strokeWidth={2} />
        <path d="M28 70 Q120 82 212 70" fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth={3} />
      </>
    );
  }

  return (
    <svg viewBox="0 0 240 160" role="img" aria-label={`Drawing of a ${casing.toLowerCase()} with ${ing.length} ingredients`} className={className}>
      <ellipse cx={120} cy={146} rx={96} ry={9} fill="rgba(0,0,0,0.13)" />
      {body}
    </svg>
  );
}
