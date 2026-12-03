/*
 * The cheapest way to order an invented item: a price-weighted edit distance from every real menu item.
 * Start from a base item with the same shell (the counter can't change a shell), then edit its fillings:
 *   remove  free
 *   add     the ingredient's add price
 *   swap    one-for-one inside a swap group (meats and beans; shredded cheeses), for the difference in add price,
 *           never less than zero
 * Total = base price + edits. The base with the lowest total wins; ties go to the fewest edits.
 */
import { INGREDIENTS, MENU, MENU_NAMES, SWAP_GROUPS } from "./data";

export type Mod = { kind: "add" | "remove" | "swap"; ing: string; from?: string; cost: number };
export type Order = { base: string; basePrice: number; mods: Mod[]; total: number };

const isVessel = (n: string) => INGREDIENTS[n].cat === "vessel";
const shellKey = (s: string[]) => s.filter(isVessel).sort().join("+");
const addPrice = (n: string) => INGREDIENTS[n].add ?? 0;
const cents = (n: number) => Math.round(n * 100);

/** The edits that turn one base item's fillings into the target's, at the lowest cost. */
export function editsFrom(base: string[], target: string[]): Mod[] {
  const adds = new Set(target.filter((n) => !isVessel(n) && !base.includes(n)));
  const removes = new Set(base.filter((n) => !isVessel(n) && !target.includes(n)));
  const mods: Mod[] = [];
  // A swap is charged the full add price of the new ingredient (no published sub prices exist, so this is the
  // safe upper bound: never cheaper than what a store would ring up). Pairing only changes how the ticket reads.
  for (const group of SWAP_GROUPS) {
    const a = group.filter((n) => adds.has(n)).sort((x, y) => addPrice(y) - addPrice(x));
    const r = group.filter((n) => removes.has(n)).sort((x, y) => addPrice(y) - addPrice(x));
    for (let i = 0; i < Math.min(a.length, r.length); i++) {
      mods.push({ kind: "swap", ing: a[i], from: r[i], cost: cents(addPrice(a[i])) / 100 });
      adds.delete(a[i]);
      removes.delete(r[i]);
    }
  }
  for (const n of adds) mods.push({ kind: "add", ing: n, cost: addPrice(n) });
  for (const n of removes) mods.push({ kind: "remove", ing: n, cost: 0 });
  const rank = { swap: 0, add: 1, remove: 2 };
  return mods.sort((x, y) => rank[x.kind] - rank[y.kind] || y.cost - x.cost);
}

/** The cheapest base item and edits for a target. Null only if no menu item has the target's shell. */
export function cheapestOrder(target: string[]): Order | null {
  let best: Order | null = null;
  const key = shellKey(target);
  for (const base of MENU_NAMES) {
    const m = MENU[base];
    if (shellKey(m.ing) !== key) continue;
    const mods = editsFrom(m.ing, target);
    const total = (cents(m.price) + mods.reduce((t, x) => t + cents(x.cost), 0)) / 100;
    if (!best || total < best.total || (total === best.total && mods.length < best.mods.length)) best = { base, basePrice: m.price, mods, total };
  }
  return best;
}

export const money = (n: number) => `$${n.toFixed(2)}`;

export function modText(m: Mod): string {
  const s = (n: string) => INGREDIENTS[n].short;
  if (m.kind === "remove") return `no ${s(m.ing)}`;
  if (m.kind === "swap") return `sub ${s(m.ing)} for ${s(m.from!)}`;
  return `add ${s(m.ing)}`;
}

/** One line, the way you'd say it at the counter. */
export function orderLine(o: Order): string {
  const mods = o.mods.map((m) => (m.cost > 0 ? `${modText(m)} (+${money(m.cost)})` : modText(m)));
  return `Order: ${o.base} (${money(o.basePrice)})${mods.length ? ` → ${mods.join(", ")}` : ""} = ${money(o.total)}`;
}
