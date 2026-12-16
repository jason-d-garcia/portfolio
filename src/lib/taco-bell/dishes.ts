/*
 * From a finished archive to what the page shows: one headline dish and three that differ from it, each with a
 * made-up name, a one-line pitch and its cheapest order. The names come from fixed word lists picked by a hash of
 * the ingredients, so the same dish always gets the same name.
 */
import { INGREDIENTS } from "./data";
import { PASS, hash, type Elite } from "./engine";
import { cheapestOrder, type Order } from "./order";

export type Dish = { id: string; elite: Elite; name: string; tagline: string; order: Order };

const ADJ: Record<string, string[]> = {
  Spicy: ["Firecracker", "Five-Alarm", "Hot Streak", "Blazing"],
  Smoky: ["Smokeshow", "Campfire", "Midnight", "Low & Slow"],
  Creamy: ["Cloud Nine", "Velvet", "Cool Hand", "Dreamy"],
  Cheesy: ["Molten", "Golden Hour", "Big Melt", "Liquid Gold"],
  Mixed: ["Double Dip", "Remix", "Loaded", "Full Send"],
  "No sauce": ["Straight-Up", "No-Frills", "Unplugged", "Classic"],
};
// The first standout topping an item has goes in its name.
const STANDOUT: [string, string][] = [
  ["Flamin' Hot Fritos", "Fritos"],
  ["guacamole", "Guac"],
  ["potato bites", "Papas"],
  ["jalapeños", "Jalapeño"],
  ["fiesta strips", "Fiesta"],
  ["purple cabbage", "Slaw"],
  ["pico de gallo", "Pico"],
  ["black beans", "Black Bean"],
  ["seasoned rice", "Rice"],
  ["refried beans", "Bean"],
];
const PROT_WORD: Record<string, string> = { Beef: "Beef", Chicken: "Chicken", Steak: "Steak", "Crispy chicken": "Crispy Chicken", "No meat": "Veggie" };
const NOUN: Record<string, string[]> = {
  "Crunchy taco": ["Crunch Taco", "Cruncher", "Snap Taco"],
  "Soft taco": ["Soft Taco", "Softie", "Street Taco"],
  "Chalupa shell": ["Chalupa", "Puff Taco", "Chalupa Boat"],
  Flatbread: ["Double Decker", "Crunch Stack", "Two-Shell Taco"],
  Burrito: ["Burrito", "Roll-Up", "Wrap"],
  Tostada: ["Tostada Stack", "Tostada", "Flat Top"],
  Chips: ["Nachos", "Chip Pile", "Nacho Heap"],
  Bowl: ["Bowl", "Fiesta Bowl", "Fork Bowl"],
};
const WRAP: Record<string, string> = {
  "Crunchy taco": "in a crunchy corn shell",
  "Soft taco": "folded into a warm soft tortilla",
  "Chalupa shell": "in a puffy fried chalupa shell",
  Flatbread: "in a crunchy shell hugged by warm flatbread",
  Burrito: "rolled up tight in a big flour tortilla",
  Tostada: "stacked on a crisp tostada",
  Chips: "piled over tortilla chips",
  Bowl: "in a bowl, no shell needed",
};

const list = (a: string[]) => (a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} and ${a[a.length - 1]}`);

export function nameOf(e: Elite): string {
  const h = hash([...e.ing].sort().join("|"));
  const adj = ADJ[e.flavor][h % ADJ[e.flavor].length];
  const standout = STANDOUT.find(([n]) => e.ing.includes(n))?.[1];
  // A meatless item named after its beans or potatoes doesn't need "Veggie" as well.
  const prot = e.prot === "No meat" && standout ? "" : PROT_WORD[e.prot];
  let noun = NOUN[e.casing][(h >>> 8) % NOUN[e.casing].length];
  if (e.casing === "Burrito" && e.ing.includes("tostada shell")) noun = "Crunch Fold";
  if (e.ing.includes("Doritos Locos shell")) noun = "Dusted Taco";
  return [adj, prot, standout, noun].filter(Boolean).join(" ");
}

export function taglineOf(e: Elite): string {
  const fill = e.ing.filter((n) => INGREDIENTS[n].cat !== "vessel");
  // Lead with the meat, then the priciest extras: those are the ones worth bragging about.
  const lead = fill.filter((n) => INGREDIENTS[n].cat === "protein");
  const rest = fill.filter((n) => !lead.includes(n)).sort((a, b) => (INGREDIENTS[b].add ?? 0) - (INGREDIENTS[a].add ?? 0));
  const words = [...lead, ...rest].slice(0, 3).map((n) => INGREDIENTS[n].short);
  const s = `${list(words)}, ${WRAP[e.casing]}.`;
  return s[0].toUpperCase() + s.slice(1);
}

export function toDish(e: Elite): Dish | null {
  const order = cheapestOrder(e.ing);
  return order && { id: [...e.ing].sort().join("|"), elite: e, name: nameOf(e), tagline: taglineOf(e), order };
}

/**
 * The headline dish, then up to three more. The headline is the best-scoring dish that passes and keeps the
 * casing of the item the diner started from (`likeCasing`), or the best overall if none does. Each extra one must
 * differ from every dish already picked: ideally a new casing, and failing that a different protein or flavor.
 */
export function pickDishes(elites: Elite[], budget: number | null, likeCasing: string | null = null, n = 4): Dish[] {
  const pool = elites
    .filter((e) => e.good >= PASS && e.ing.length >= 3)
    .map(toDish)
    .filter((d): d is Dish => d !== null && (budget === null || d.order.total <= budget))
    .sort((a, b) => b.elite.fit - a.elite.fit || a.order.total - b.order.total);
  const first = pool.find((d) => d.elite.casing === likeCasing) ?? pool[0];
  const picked: Dish[] = first ? [first] : [];
  const names = new Set<string>(first ? [first.name] : []);
  const gap = (a: Elite, b: Elite) => Number(a.prot !== b.prot) + Number(a.casing !== b.casing) + Number(a.flavor !== b.flavor);
  // Three passes, each less picky: a casing nobody has yet and one more difference, then any two, then any one.
  const tests: ((p: Dish, d: Dish) => boolean)[] = [
    (p, d) => p.elite.casing !== d.elite.casing && gap(p.elite, d.elite) >= 2,
    (p, d) => gap(p.elite, d.elite) >= 2,
    (p, d) => gap(p.elite, d.elite) >= 1,
  ];
  for (const differs of tests) {
    for (const d of pool) {
      if (picked.length >= n) break;
      if (picked.includes(d) || names.has(d.name)) continue;
      if (picked.every((p) => differs(p, d))) {
        picked.push(d);
        names.add(d.name);
      }
    }
  }
  return picked;
}
