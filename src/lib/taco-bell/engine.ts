/*
 * MAP-Elites over Taco Bell ingredient sets, grown from the class project's Python.
 * Wiggins' terms: R is `valid`, T is `mutate` plus the archive, E is `evaluate`.
 * The diner's rules (locked and banned ingredients, diets) live inside R and T, so the search never keeps an item
 * that breaks them. Pure TypeScript with a seeded RNG: the same start, rules and seed give the same run.
 */
import { INGREDIENTS, MENU, MENU_NAMES, NAMES, type Category } from "./data";

// Behaviour descriptors: the three axes of the archive.
export const PROTS = ["Beef", "Chicken", "Steak", "Crispy chicken", "No meat"] as const;
export const CASES = ["Crunchy taco", "Soft taco", "Chalupa shell", "Flatbread", "Burrito", "Tostada", "Chips", "Bowl"] as const;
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

const isVessel = (n: string) => INGREDIENTS[n].cat === "vessel";
const vesselKey = (s: string[]) => s.filter(isVessel).sort().join("+");
/** The shell combinations a real menu item uses. The counter can't swap a shell, so only these can be ordered. */
const SHELL_SETS: string[][] = [...new Map(MENU_NAMES.map((k) => [vesselKey(MENU[k].ing), MENU[k].ing.filter(isVessel)])).values()];
const SHELL_KEYS = new Set(SHELL_SETS.map(vesselKey));

/* ---------- The diner's rules ---------- */

export type Rules = { locked: string[]; banned: string[]; glutenFree: boolean; dairyFree: boolean; vegetarian: boolean };
export const NO_RULES: Rules = { locked: [], banned: [], glutenFree: false, dairyFree: false, vegetarian: false };

/** Why an ingredient is off the table under these rules, or null if it is allowed. */
export function blockedBy(n: string, r: Rules): "banned" | "gluten" | "dairy" | "meat" | null {
  const g = INGREDIENTS[n];
  if (r.glutenFree && g.gluten) return "gluten";
  if (r.dairyFree && g.dairy) return "dairy";
  if (r.vegetarian && g.meat) return "meat";
  return r.banned.includes(n) ? "banned" : null;
}

/** The shell combinations still open: none blocked, and every locked shell present. */
export function openShellSets(r: Rules): string[][] {
  const lockedShells = r.locked.filter(isVessel);
  return SHELL_SETS.filter((set) => set.every((v) => !blockedBy(v, r)) && lockedShells.every((v) => set.includes(v)));
}

/** Null when the rules can be met, otherwise a sentence saying what clashes. */
export function conflict(r: Rules): string | null {
  const bad = r.locked.find((n) => blockedBy(n, r));
  if (bad) return `${INGREDIENTS[bad].short} is locked in, but your other choices rule it out.`;
  if (r.locked.filter((n) => n in PROT).length > 1) return "Pick one meat to lock in. Two is a lot, even here.";
  if (openShellSets(r).length === 0) return "No shell on the menu fits those choices. Unlock or un-ban a shell.";
  return null;
}

/**
 * Cycle one ingredient: free, then locked, then banned, then free again. Locking a meat lets go of any other
 * locked meat, and locking a shell lets go of locked shells that no menu item pairs with it.
 */
export function cycle(r: Rules, n: string): Rules {
  const locked = r.locked.filter((x) => x !== n);
  const banned = r.banned.filter((x) => x !== n);
  if (r.banned.includes(n)) return { ...r, locked, banned };
  if (r.locked.includes(n)) return { ...r, locked, banned: [...banned, n] };
  let next = [...locked, n];
  if (n in PROT) next = next.filter((x) => x === n || !(x in PROT));
  if (isVessel(n)) next = next.filter((x) => x === n || !isVessel(x) || SHELL_SETS.some((set) => set.includes(n) && set.includes(x)));
  return { ...r, locked: next, banned };
}

/** Turn a diet on or off. Turning one on lets go of locks it rules out. */
export function setDiet(r: Rules, diet: "glutenFree" | "dairyFree" | "vegetarian", on: boolean): Rules {
  const next = { ...r, [diet]: on };
  return { ...next, locked: next.locked.filter((n) => !blockedBy(n, next)) };
}

/** An upper bound on the cells the rules leave reachable, for the "x of y" count. */
export function reachableCells(r: Rules): Set<string> {
  const lockedProt = r.locked.find((n) => n in PROT);
  const prots = lockedProt ? [PROT[lockedProt]] : [...Object.keys(PROT).filter((n) => !blockedBy(n, r)).map((n) => PROT[n]), "No meat"];
  const cases = new Set(openShellSets(r).map((set) => CASE.find(([v]) => set.includes(v))?.[1] ?? "Bowl"));
  const lockedFl = new Set(r.locked.filter((n) => n in FL).map((n) => FL[n]));
  const openFl = new Set(Object.keys(FL).filter((n) => !blockedBy(n, r)).map((n) => FL[n]));
  let flavs: string[];
  if (lockedFl.size > 1) flavs = ["Mixed"];
  else if (lockedFl.size === 1) flavs = [[...lockedFl][0], ...(openFl.size > 1 ? ["Mixed"] : [])];
  else flavs = [...openFl, ...(openFl.size > 1 ? ["Mixed"] : []), "No sauce"];
  const out = new Set<string>();
  for (const p of prots) for (const c of cases) for (const f of flavs) out.add(`${p}|${c}|${f}`);
  return out;
}

/* ---------- Scoring ---------- */

const pairKey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);
const PAIRS = new Set<string>();
for (const m of Object.values(MENU)) for (let i = 0; i < m.ing.length; i++) for (let j = i + 1; j < m.ing.length; j++) PAIRS.add(pairKey(m.ing[i], m.ing[j]));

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

/** Cosine similarity to the closest real menu item. Only used for the novelty score. */
export function nearestSim(s: string[]): number {
  let sim = 0;
  for (const k of MENU_NAMES) {
    const m = MENU[k].ing;
    let shared = 0;
    for (const x of s) if (m.includes(x)) shared++;
    sim = Math.max(sim, shared / Math.sqrt(s.length * m.length));
  }
  return sim;
}

/** R: known ingredients, no duplicates, a shell combination you can order, nothing blocked, every lock present. */
export function valid(s: string[], r: Rules = NO_RULES): boolean {
  return (
    s.length > 0 &&
    s.every((n) => n in INGREDIENTS && !blockedBy(n, r)) &&
    new Set(s).size === s.length &&
    SHELL_KEYS.has(vesselKey(s)) &&
    r.locked.every((n) => s.includes(n))
  );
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
export function penalties(s: string[]): number {
  const count = (c: Category) => s.reduce((n, x) => n + (INGREDIENTS[x].cat === c ? 1 : 0), 0);
  const sauces = count("sauce") + count("cheese_sauce");
  const cheeses = count("cheese") + count("cheese_sauce");
  const prot = count("protein");
  let pen = 0;
  if (sauces > 2) pen += 0.25 * (sauces - 2);
  if (cheeses > 1) pen += 0.25 * (cheeses - 1);
  if (prot > 1) pen += 0.3 * (prot - 1);
  if (s.length > 10) pen += 0.1 * (s.length - 10);
  const fill = prot + (s.includes("refried beans") ? 1 : 0) + (s.includes("black beans") ? 1 : 0) + (s.includes("potato bites") ? 1 : 0);
  if (fill === 0) pen += 0.4;
  if (s.length < 3) pen += 0.2;
  return pen;
}

export type Elite = {
  key: string;
  ing: string[];
  prot: string;
  casing: string;
  flavor: string;
  good: number;
  novelty: number;
  /** 0 to 1: how full it is. Five fillings or more counts as fully loaded. */
  loaded: number;
  fit: number;
  /** How many one-ingredient changes separate it from the starting item. */
  depth: number;
};

/**
 * E: rules x coherence gives "good". An item must pass on good before anything else counts; past that, half the
 * score is still good, and the rest rewards being unlike the real menu and being properly filled.
 */
export function evaluate(s: string[], depth: number): Elite | null {
  const d = describe(s);
  if (!d) return null;
  const good = Math.max(0, 1 - penalties(s)) * (0.4 + 0.6 * coherence(s));
  const novelty = 1 - nearestSim(s);
  const loaded = Math.min(1, s.filter((n) => !isVessel(n)).length / 5);
  const fit = good >= PASS ? 0.5 * good + 0.3 * novelty + 0.2 * loaded : 0.25 * good;
  return { key: `${d.prot}|${d.casing}|${d.flavor}`, ing: s, ...d, good, novelty, loaded, fit, depth };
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

export function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

export type Run = {
  rules: Rules;
  iter: number;
  grid: Map<string, Elite>;
  order: string[];
  rng: () => number;
  /** What T may draw from. */
  shells: string[][];
  fillings: string[];
};

const pick = <T,>(a: T[], rng: () => number) => a[Math.floor(rng() * a.length)];

/** T: change the shell for another one you can order, or swap, add or remove one filling. Locks are never removed. */
export function mutate(s: string[], run: Run): string[] {
  const { rng, rules } = run;
  if (rng() < 0.12 && run.shells.length > 1) return [...pick(run.shells, rng), ...s.filter((n) => !isVessel(n))];
  const out = [...s];
  const loose = out.filter((n) => !isVessel(n) && !rules.locked.includes(n));
  const fresh = run.fillings.filter((n) => !out.includes(n));
  const op = pick(["swap", "add", "remove"], rng);
  if (op !== "add" && loose.length === 0) return out;
  if (op === "remove") {
    out.splice(out.indexOf(pick(loose, rng)), 1);
    return out;
  }
  if (fresh.length === 0) return out;
  if (op === "swap") out[out.indexOf(pick(loose, rng))] = pick(fresh, rng);
  else out.push(pick(fresh, rng));
  return out;
}

/**
 * A new archive seeded with the chosen menu item, bent to fit the rules: blocked ingredients come out, locked ones
 * go in (a locked meat replaces the item's own), and a shell that is no longer allowed is replaced.
 * Call `conflict(rules)` first; this throws if the rules can't be met.
 */
export function createRun(start: string, rules: Rules, seed: number): Run {
  const shells = openShellSets(rules);
  if (conflict(rules) || shells.length === 0) throw new Error("rules can't be met");
  const rng = makeRng(seed);
  const lockedMeat = rules.locked.some((n) => n in PROT);
  let s = MENU[start].ing.filter((n) => !blockedBy(n, rules) && !(lockedMeat && n in PROT));
  for (const n of rules.locked) if (!s.includes(n)) s.push(n);
  if (!shells.some((set) => vesselKey(set) === vesselKey(s))) {
    const keep = shells.find((set) => set.some((v) => MENU[start].ing.includes(v))) ?? pick(shells, rng);
    s = [...keep, ...s.filter((n) => !isVessel(n))];
  }
  const run: Run = { rules, iter: 0, grid: new Map(), order: [], rng, shells, fillings: NAMES.filter((n) => !isVessel(n) && !blockedBy(n, rules)) };
  // No menu item has two meats and a locked meat replaced the item's own, so the start always has a cell.
  const root = evaluate(s, 0)!;
  run.grid.set(root.key, root);
  run.order.push(root.key);
  return run;
}

/** Run n iterations: pick a random elite, mutate it, and keep the child if it beats its cell. Returns new cells. */
export function advance(run: Run, n: number): string[] {
  const fresh: string[] = [];
  for (let i = 0; i < n; i++) {
    run.iter++;
    const parent = run.grid.get(run.order[Math.floor(run.rng() * run.order.length)])!;
    const ing = mutate(parent.ing, run);
    if (!valid(ing, run.rules)) continue;
    const child = evaluate(ing, parent.depth + 1);
    if (!child) continue;
    const held = run.grid.get(child.key);
    if (!held) {
      run.order.push(child.key);
      fresh.push(child.key);
    }
    if (!held || child.fit > held.fit) run.grid.set(child.key, child);
  }
  return fresh;
}
