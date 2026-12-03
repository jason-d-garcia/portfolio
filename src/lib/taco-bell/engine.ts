/*
 * MAP-Elites over Taco Bell ingredient sets, ported from the class project's Python (the v2 archive).
 * Wiggins' terms: R is `valid`, T is `mutate` plus the archive, E is `evaluate`.
 * Pure TypeScript with a seeded RNG, so a run is the same every time for the same start and seed.
 */
export type Category = "vessel" | "protein" | "cheese" | "cheese_sauce" | "sauce" | "top";

// v2 ingredient list: the packet sauces are gone and sour cream counts as a sauce.
export const ING: Record<string, Category> = {
  "crunchy taco shell": "vessel",
  "soft flour tortilla": "vessel",
  "chalupa shell": "vessel",
  "gordita flatbread": "vessel",
  "tostada shell": "vessel",
  "Doritos Locos shell": "vessel",
  "large flour tortilla": "vessel",
  "tortilla chips": "vessel",
  "seasoned beef": "protein",
  "grilled chicken": "protein",
  steak: "protein",
  "crispy chicken strip": "protein",
  "cheddar cheese": "cheese",
  "three-cheese blend": "cheese",
  "nacho cheese sauce": "cheese_sauce",
  "queso blanco": "cheese_sauce",
  "red sauce": "sauce",
  "creamy jalapeño sauce": "sauce",
  "creamy chipotle sauce": "sauce",
  "avocado ranch": "sauce",
  "spicy ranch": "sauce",
  lettuce: "top",
  "diced tomatoes": "top",
  "diced onions": "top",
  jalapeños: "top",
  guacamole: "top",
  "reduced-fat sour cream": "sauce",
  "seasoned rice": "top",
  "fiesta strips": "top",
  "potato bites": "top",
  "black beans": "top",
  "refried beans": "top",
  "purple cabbage": "top",
  "pico de gallo": "top",
  "Flamin' Hot Fritos": "top",
};
export const NAMES = Object.keys(ING);

export const MENU: Record<string, string[]> = {
  "Crunchy Taco": ["crunchy taco shell", "seasoned beef", "lettuce", "cheddar cheese"],
  "Soft Taco": ["soft flour tortilla", "seasoned beef", "lettuce", "cheddar cheese"],
  "Chalupa Supreme": ["chalupa shell", "seasoned beef", "reduced-fat sour cream", "lettuce", "three-cheese blend", "diced tomatoes"],
  "Bean Burrito": ["large flour tortilla", "refried beans", "cheddar cheese", "red sauce", "diced onions"],
  "Chicken Quesadilla": ["large flour tortilla", "grilled chicken", "three-cheese blend", "creamy jalapeño sauce"],
  "Doritos Locos Taco": ["Doritos Locos shell", "seasoned beef", "lettuce", "cheddar cheese"],
  "Gordita Crunch": ["gordita flatbread", "crunchy taco shell", "seasoned beef", "spicy ranch", "lettuce", "cheddar cheese", "three-cheese blend"],
  "Mexican Pizza": ["tostada shell", "refried beans", "seasoned beef", "red sauce", "three-cheese blend", "diced tomatoes"],
  "Nachos BellGrande": ["tortilla chips", "nacho cheese sauce", "seasoned beef", "refried beans", "diced tomatoes", "reduced-fat sour cream"],
  "Cheesy Gordita Crunch": ["gordita flatbread", "crunchy taco shell", "seasoned beef", "spicy ranch", "lettuce", "cheddar cheese", "three-cheese blend"],
  "Cheesy Bean & Rice Burrito": ["large flour tortilla", "refried beans", "seasoned rice", "nacho cheese sauce", "creamy jalapeño sauce"],
  "Beefy 5-Layer Burrito": ["large flour tortilla", "seasoned beef", "refried beans", "nacho cheese sauce", "cheddar cheese", "reduced-fat sour cream"],
  "Black Bean Crunchwrap": ["large flour tortilla", "tostada shell", "black beans", "nacho cheese sauce", "reduced-fat sour cream", "lettuce", "diced tomatoes"],
  "Crunchwrap Supreme": ["large flour tortilla", "tostada shell", "seasoned beef", "nacho cheese sauce", "reduced-fat sour cream", "lettuce", "diced tomatoes"],
  "Cantina Chicken Bowl": ["grilled chicken", "seasoned rice", "black beans", "guacamole", "pico de gallo", "purple cabbage", "avocado ranch", "lettuce"],
  "Steak Quesadilla": ["large flour tortilla", "steak", "three-cheese blend", "creamy jalapeño sauce"],
  "Spicy Potato Soft Taco": ["soft flour tortilla", "potato bites", "creamy chipotle sauce", "lettuce", "cheddar cheese"],
  "Cheesy Fiesta Potatoes": ["potato bites", "nacho cheese sauce", "reduced-fat sour cream"],
  "Chicken Chipotle Melt": ["soft flour tortilla", "grilled chicken", "creamy chipotle sauce", "three-cheese blend"],
  "Grilled Cheese Burrito": ["large flour tortilla", "seasoned beef", "seasoned rice", "fiesta strips", "nacho cheese sauce", "reduced-fat sour cream", "creamy chipotle sauce", "three-cheese blend"],
  "Nacho Fries-style Chips & Cheese": ["tortilla chips", "nacho cheese sauce"],
  "Chalupa (Chicken)": ["chalupa shell", "grilled chicken", "reduced-fat sour cream", "lettuce", "three-cheese blend", "diced tomatoes"],
};
export const MENU_NAMES = Object.keys(MENU);

// Behaviour descriptors: the three axes of the archive.
export const PROTS = ["Beef", "Chicken", "Steak", "Crispy chicken", "No meat"] as const;
export const CASES = ["Flatbread", "Chalupa shell", "Soft taco", "Burrito", "Crunchy taco", "Tostada", "Chips", "Bowl"] as const;
export const FLAVS = ["Spicy", "Smoky", "Creamy", "Cheesy", "Mixed", "No sauce"] as const;
export const TOTAL_CELLS = PROTS.length * CASES.length * FLAVS.length;
export const PASS = 0.75;

const PROT: Record<string, string> = { "seasoned beef": "Beef", "grilled chicken": "Chicken", steak: "Steak", "crispy chicken strip": "Crispy chicken" };
// Order matters: with two casings, the first one listed here is the outer one.
const CASE: [string, string][] = [
  ["gordita flatbread", "Flatbread"],
  ["chalupa shell", "Chalupa shell"],
  ["soft flour tortilla", "Soft taco"],
  ["large flour tortilla", "Burrito"],
  ["crunchy taco shell", "Crunchy taco"],
  ["Doritos Locos shell", "Crunchy taco"],
  ["tostada shell", "Tostada"],
  ["tortilla chips", "Chips"],
];
const FL: Record<string, string> = {
  "spicy ranch": "Spicy",
  "creamy jalapeño sauce": "Spicy",
  "creamy chipotle sauce": "Smoky",
  "red sauce": "Smoky",
  "reduced-fat sour cream": "Creamy",
  "avocado ranch": "Creamy",
  "nacho cheese sauce": "Cheesy",
  "queso blanco": "Cheesy",
};

const pairKey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);
const PAIRS = new Set<string>();
for (const v of Object.values(MENU)) for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) PAIRS.add(pairKey(v[i], v[j]));

/** Share of ingredient pairs that appear together in some real menu item. */
export function coherence(s: string[]): number {
  let n = 0;
  let hit = 0;
  for (let i = 0; i < s.length; i++)
    for (let j = i + 1; j < s.length; j++) {
      n++;
      if (PAIRS.has(pairKey(s[i], s[j]))) hit++;
    }
  return n ? hit / n : 1;
}

/** Cosine similarity between two ingredient sets, and the closest real menu item. */
export function nearest(s: string[]): { name: string; sim: number } {
  let name = MENU_NAMES[0];
  let sim = -1;
  for (const k of MENU_NAMES) {
    const m = MENU[k];
    let shared = 0;
    for (const x of s) if (m.includes(x)) shared++;
    const c = shared / Math.sqrt(s.length * m.length);
    if (c > sim) {
      sim = c;
      name = k;
    }
  }
  return { name, sim };
}

/** R: only known ingredients, at least one, no duplicates. */
export function valid(s: string[]): boolean {
  return s.length > 0 && s.every((n) => n in ING) && new Set(s).size === s.length;
}

export function describe(s: string[]): { prot: string; casing: string; flavor: string } | null {
  const p = s.filter((x) => x in PROT);
  if (p.length > 1) return null;
  const casing = CASE.find(([ing]) => s.includes(ing))?.[1] ?? "Bowl";
  const f = new Set(s.filter((x) => x in FL).map((x) => FL[x]));
  const flavor = f.size === 0 ? "No sauce" : f.size === 1 ? [...f][0] : "Mixed";
  return { prot: p.length ? PROT[p[0]] : "No meat", casing, flavor };
}

/** The hand-written rules: each broken rule takes a fixed amount off a score that starts at 1. */
export function penalties(s: string[], bowl: boolean): [string, number][] {
  const count = (c: Category) => s.reduce((n, x) => n + (ING[x] === c ? 1 : 0), 0);
  const sauces = count("sauce") + count("cheese_sauce");
  const cheeses = count("cheese") + count("cheese_sauce");
  const prot = count("protein");
  const ves = count("vessel");
  const pens: [string, number][] = [];
  if (sauces > 2) pens.push(["more than 2 sauces", 0.25 * (sauces - 2)]);
  if (cheeses > 1) pens.push(["mixed cheeses", 0.25 * (cheeses - 1)]);
  if (prot > 1) pens.push(["multiple proteins", 0.3 * (prot - 1)]);
  if (s.length > 10) pens.push(["more than 10 ingredients", 0.1 * (s.length - 10)]);
  // A bowl is its own cell in the archive, so it isn't punished for having no casing.
  if (ves === 0 && !bowl) pens.push(["no shell, tortilla or chips", 0.4]);
  if (ves > 2) pens.push(["3 or more casings", 0.3 * (ves - 2)]);
  const fill = prot + (s.includes("refried beans") ? 1 : 0) + (s.includes("black beans") ? 1 : 0) + (s.includes("potato bites") ? 1 : 0);
  if (fill === 0) pens.push(["no filling (protein, beans or potato)", 0.4]);
  if (s.length < 3) pens.push(["fewer than 3 ingredients", 0.2]);
  return pens;
}

/** One step back towards the starting item: what changed, and what it changed from. */
export type Step = { delta: string; parent: Step | null; depth: number };

export type Elite = {
  key: string;
  ing: string[];
  prot: string;
  casing: string;
  flavor: string;
  good: number;
  novelty: number;
  coh: number;
  fit: number;
  nearest: string;
  sim: number;
  pens: string[];
  step: Step;
  foundAt: number;
};

/** E: rules x coherence gives "good"; an item must pass on good before novelty counts. */
export function evaluate(s: string[], step: Step, foundAt: number): Elite | null {
  const d = describe(s);
  if (!d) return null;
  const pens = penalties(s, d.casing === "Bowl");
  const coh = coherence(s);
  const good = Math.max(0, 1 - pens.reduce((t, p) => t + p[1], 0)) * (0.4 + 0.6 * coh);
  const nb = nearest(s);
  const novelty = 1 - nb.sim;
  const fit = good >= PASS ? 0.5 * good + 0.5 * novelty : 0.25 * good;
  return { key: `${d.prot}|${d.casing}|${d.flavor}`, ing: s, ...d, good, novelty, coh, fit, nearest: nb.name, sim: nb.sim, pens: pens.map((p) => p[0]), step, foundAt };
}

/** mulberry32: a small seeded generator, enough for a reproducible demo. */
export function makeRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** T: swap one ingredient, add one, or remove one. */
export function mutate(s: string[], rng: () => number): { ing: string[]; delta: string } {
  const pick = <T,>(a: T[]) => a[Math.floor(rng() * a.length)];
  const out = [...s];
  const op = pick(["swap", "add", "remove"]);
  if (op === "remove" && out.length > 1) {
    const r = pick(out);
    out.splice(out.indexOf(r), 1);
    return { ing: out, delta: `−${r}` };
  }
  const fresh = pick(NAMES.filter((n) => !out.includes(n)));
  if (op === "swap") {
    const i = Math.floor(rng() * out.length);
    const delta = `${out[i]}→${fresh}`;
    out[i] = fresh;
    return { ing: out, delta };
  }
  out.push(fresh);
  return { ing: out, delta: `+${fresh}` };
}

export type Run = { start: string; seed: number; iter: number; grid: Map<string, Elite>; order: string[]; rng: () => number };

/** A new archive holding only the chosen menu item. */
export function createRun(start: string, seed: number): Run {
  const root = evaluate([...MENU[start]], { delta: start, parent: null, depth: 0 }, 0)!;
  return { start, seed, iter: 0, grid: new Map([[root.key, root]]), order: [root.key], rng: makeRng(seed) };
}

/** Run n iterations: pick a random elite, mutate it, and keep the child if it beats its cell. */
export function advance(run: Run, n: number): void {
  for (let i = 0; i < n; i++) {
    run.iter++;
    const parent = run.grid.get(run.order[Math.floor(run.rng() * run.order.length)])!;
    const { ing, delta } = mutate(parent.ing, run.rng);
    if (!valid(ing)) continue;
    const child = evaluate(ing, { delta, parent: parent.step, depth: parent.step.depth + 1 }, run.iter);
    if (!child) continue;
    const held = run.grid.get(child.key);
    if (!held) run.order.push(child.key);
    if (!held || child.fit > held.fit) run.grid.set(child.key, child);
  }
}

export function lineage(e: Elite): string[] {
  const out: string[] = [];
  for (let s: Step | null = e.step; s; s = s.parent) out.push(s.delta);
  return out.reverse();
}

export const qdScore = (elites: Elite[]) => elites.reduce((t, e) => t + e.fit, 0);

/** The most novel items that still pass, leaving out one- and two-ingredient oddities. */
export function topNovel(elites: Elite[], n = 3): Elite[] {
  return elites
    .filter((e) => e.good >= PASS && e.ing.length >= 3)
    .sort((a, b) => b.novelty - a.novelty || b.fit - a.fit)
    .slice(0, n);
}
