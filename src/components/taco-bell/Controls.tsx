import { INGREDIENTS, MENU, MENU_NAMES, NAMES, type Category } from "@/lib/taco-bell/data";
import { blockedBy, cycle, setDiet, type Rules } from "@/lib/taco-bell/engine";
import { money } from "@/lib/taco-bell/order";

export type Setup = { start: string; rules: Rules; budget: number | null };

const GROUPS: [string, Category[]][] = [
  ["Protein", ["protein"]],
  ["Shell", ["vessel"]],
  ["Cheese and sauce", ["cheese", "cheese_sauce", "sauce"]],
  ["Toppings", ["top"]],
];
const DIETS: ["glutenFree" | "dairyFree" | "vegetarian", string][] = [
  ["vegetarian", "Vegetarian"],
  ["dairyFree", "Dairy-free"],
  ["glutenFree", "Gluten-free"],
];
const WHY = { gluten: "has gluten", dairy: "has dairy", meat: "is meat" };
const BUDGETS = [4, 6, 8, 10];

/** The left-hand card: where to start, diets, and a chip per ingredient that cycles free, must-have, never. */
export function Controls({ setup, onChange, disabled }: { setup: Setup; onChange: (update: (s: Setup) => Setup) => void; disabled: boolean }) {
  const { rules } = setup;
  // Updates go through the latest state, so two quick taps can't overwrite each other.
  const editRules = (edit: (r: Rules) => Rules) => onChange((s) => ({ ...s, rules: edit(s.rules) }));
  return (
    <fieldset disabled={disabled} className="min-w-0 space-y-6">
      <legend className="sr-only">Your rules</legend>
      <div className="grid gap-4 sm:grid-cols-[1fr_9.5rem]">
        <label className="block">
          <span className="tb-label">Start from a favorite</span>
          <select className="tb-field mt-1.5" value={setup.start} onChange={(e) => onChange((s) => ({ ...s, start: e.target.value }))}>
            <option value="">Surprise me</option>
            {MENU_NAMES.map((m) => (
              <option key={m} value={m}>{m} · {money(MENU[m].price)}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="tb-label">Budget</span>
          <select className="tb-field mt-1.5" value={setup.budget ?? ""} onChange={(e) => onChange((s) => ({ ...s, budget: e.target.value ? Number(e.target.value) : null }))}>
            <option value="">No limit</option>
            {BUDGETS.map((b) => (
              <option key={b} value={b}>Under ${b}</option>
            ))}
          </select>
        </label>
      </div>

      <div>
        <p className="tb-label">Diet</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {DIETS.map(([key, label]) => (
            <button key={key} type="button" className="tb-switch" aria-pressed={rules[key]} onClick={() => editRules((r) => setDiet(r, key, !r[key]))}>
              <i aria-hidden />
              {label}
            </button>
          ))}
        </div>
        {rules.glutenFree && (
          <p className="mt-2 font-sans text-xs text-muted">Gluten-free here means no flour tortillas, flatbread, chalupa shells or breaded items. Nothing is certified, and cross-contact in a real kitchen is possible.</p>
        )}
      </div>

      <div>
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <p className="tb-label">Ingredients</p>
          <p className="font-sans text-xs text-muted">
            Tap once for <b className="text-ink">must have</b>, twice for <b className="text-ink">never</b>.
          </p>
        </div>
        <div className="mt-3 space-y-3.5">
          {GROUPS.map(([title, cats]) => (
            <div key={title}>
              <p className="mb-1.5 font-sans text-xs font-semibold text-muted">{title}</p>
              <div className="flex flex-wrap gap-1.5">
                {NAMES.filter((n) => cats.includes(INGREDIENTS[n].cat)).map((n) => {
                  const diet = blockedBy(n, { ...rules, banned: [] });
                  const state = rules.locked.includes(n) ? "locked" : rules.banned.includes(n) ? "banned" : "free";
                  const short = INGREDIENTS[n].short;
                  const says = diet ? `${short}: off, ${WHY[diet as keyof typeof WHY]}` : state === "locked" ? `${short}: must have` : state === "banned" ? `${short}: never` : `${short}: no preference`;
                  return (
                    <button key={n} type="button" className="tb-chip" data-state={diet ? "diet" : state} disabled={!!diet} aria-label={says} title={says} onClick={() => editRules((r) => cycle(r, n))}>
                      {state === "locked" && !diet && <span aria-hidden>✓</span>}
                      {state === "banned" && !diet && <span aria-hidden className="no-underline">✕</span>}
                      {short}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </fieldset>
  );
}
