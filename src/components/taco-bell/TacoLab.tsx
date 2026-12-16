"use client";

import { useEffect, useRef, useState } from "react";
import { MENU, MENU_NAMES, PRICES_AS_OF } from "@/lib/taco-bell/data";
import { pickDishes, type Dish } from "@/lib/taco-bell/dishes";
import { NO_RULES, PASS, advance, conflict, createRun, describe, reachableCells, type Elite, type Run } from "@/lib/taco-bell/engine";
import { Board } from "./Board";
import { Controls, type Setup } from "./Controls";
import { FoodArt } from "./FoodArt";
import { AltCard, Hero } from "./Results";
import "./taco.css";

const ITERS = 12000;
const COOK_MS = 4200;
const LINES = ["Warming up the griddle…", "Folding tortillas…", "Taste-testing sauces…", "Arguing about cheese…", "Stacking up the winners…"];

type Cooking = { cells: Map<string, Elite>; iter: number; open: Set<string>; /** 0 to 1: how far through the run. */ p: number };
type Served = Cooking & { dishes: Dish[]; start: string; keepers: number; budget: number | null };

export function TacoLab() {
  const [setup, setSetup] = useState<Setup>({ start: "", rules: NO_RULES, budget: null });
  const [cooking, setCooking] = useState<Cooking | null>(null);
  const [served, setServed] = useState<Served | null>(null);
  const [hero, setHero] = useState(0);
  const [replay, setReplay] = useState(0);
  const frame = useRef(0);
  const stage = useRef<HTMLElement>(null);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const clash = conflict(setup.rules);

  const cook = () => {
    if (clash) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = setup.start || MENU_NAMES[Math.floor(Math.random() * MENU_NAMES.length)];
    const run: Run = createRun(start, setup.rules, (Math.random() * 2 ** 31) | 0);
    const open = reachableCells(setup.rules);
    const { budget } = setup;
    const total = calm ? 400 : COOK_MS;
    const began = performance.now();
    setServed(null);
    setHero(0);
    setCooking({ cells: new Map(run.grid), iter: 0, open, p: 0 });
    stage.current?.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "nearest" });

    // The search itself takes a fraction of a second, so it is paced: a slice of iterations per frame, few at
    // first (when new combinations turn up constantly) and more later, which keeps the board filling steadily.
    // The bar shows how far through the run it is; the count under it is the real number of iterations.
    const tick = (now: number) => {
      const p = Math.min(1, (now - began) / total);
      advance(run, Math.round(ITERS * p ** 4.5) - run.iter);
      const state = { cells: new Map(run.grid), iter: run.iter, open, p };
      if (p < 1) {
        setCooking(state);
        frame.current = requestAnimationFrame(tick);
        return;
      }
      const elites = [...run.grid.values()];
      setCooking(null);
      setServed({ ...state, start, budget, keepers: elites.filter((e) => e.good >= PASS).length, dishes: pickDishes(elites, budget, describe(MENU[start].ing)?.casing ?? null) });
    };
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(tick);
  };

  const main = served?.dishes[hero];
  const others = served ? served.dishes.filter((_, i) => i !== hero) : [];
  const pct = cooking ? cooking.p : 0;

  return (
    <div className="tb">
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,25rem)_minmax(0,1fr)] xl:gap-8">
        <section className="tb-card p-4 sm:p-6" aria-label="Your rules">
          <Controls setup={setup} onChange={setSetup} disabled={!!cooking} />
          {clash && <p role="alert" className="mt-5 rounded-xl border-2 border-[var(--tb-hot)] p-3 font-sans text-sm font-semibold">{clash}</p>}
          <button type="button" onClick={cook} disabled={!!cooking || !!clash} className="tb-btn mt-6 w-full px-6 py-3.5 text-xl">
            {cooking ? "Cooking…" : served ? "Cook another" : "Cook it up"}
          </button>
        </section>

        <section ref={stage} className="min-w-0 scroll-mt-4 space-y-6" aria-live="polite">
          <div className="tb-card p-4 sm:p-6">
            {cooking ? (
              <div>
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <h2 className="tb-h text-2xl sm:text-3xl">{LINES[Math.min(LINES.length - 1, Math.floor(pct * LINES.length))]}</h2>
                  <p className="font-mono text-sm tabular-nums">
                    <b className="text-base">{cooking.cells.size}</b>/{cooking.open.size} combos discovered
                  </p>
                </div>
                <div className="tb-bar mt-3" role="progressbar" aria-label="Search progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct * 100)}>
                  <i style={{ width: `${pct * 100}%` }} />
                </div>
                <p className="mb-5 mt-1.5 font-mono text-xs tabular-nums text-muted">{cooking.iter.toLocaleString("en-US")} of {ITERS.toLocaleString("en-US")} ideas tried</p>
                <Board cells={cooking.cells} open={cooking.open} />
              </div>
            ) : main && served ? (
              <div key={`${main.id}${replay}`}>
                <Hero dish={main} tweaks={main.elite.depth} from={served.start} />
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t-2 border-dashed border-rule pt-4">
                  <p className="font-sans text-xs text-muted">
                    Tried {served.iter.toLocaleString("en-US")} ideas, filled {served.cells.size} of {served.open.size} slots, kept {served.keepers} worth eating.
                  </p>
                  <button type="button" className="tb-btn tb-btn-quiet px-4 py-1.5 text-sm" onClick={() => setReplay((n) => n + 1)}>
                    Replay the build
                  </button>
                </div>
              </div>
            ) : served ? (
              <div className="py-10 text-center">
                <h2 className="tb-h text-3xl">The kitchen came up empty.</h2>
                <p className="mx-auto mt-3 max-w-[40ch] text-muted">
                  Nothing good fit {served.budget ? `under $${served.budget} with those rules` : "those rules"}. Loosen something and cook again.
                </p>
              </div>
            ) : (
              <div className="grid items-center gap-5 sm:grid-cols-2">
                <div className="tb-stage">
                  <FoodArt ing={MENU[setup.start || "Crunchy Taco Supreme"].ing} className="block h-auto w-full" />
                </div>
                <div>
                  <p className="tb-label text-accent-text">Nothing cooking yet</p>
                  <h2 className="tb-h mt-1.5 text-3xl">Set your rules, then hit the big button.</h2>
                  <p className="mt-3 text-muted">You get one brand-new item, three backups, and the cheapest way to order each one off the real menu.</p>
                </div>
              </div>
            )}
          </div>

          {others.length > 0 && served && (
            <div className="tb-rise" style={{ animationDelay: "350ms" }}>
              <h2 className="tb-h mb-3 text-2xl">Or try one of these</h2>
              <div className="grid gap-4 sm:grid-cols-3">
                {others.map((d) => (
                  <AltCard
                    key={d.id}
                    dish={d}
                    onPick={() => {
                      setHero(served.dishes.indexOf(d));
                      stage.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
                    }}
                  />
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      <p className="mt-10 max-w-[75ch] font-sans text-xs text-muted">
        Fan-made class project, not affiliated with or endorsed by Taco Bell. Prices are approximate as of {PRICES_AS_OF} and vary by location. Diet filters go by typical ingredients, not a certified allergen list.
      </p>

      <details className="mt-4 max-w-[75ch] font-sans text-sm">
        <summary className="cursor-pointer font-semibold">How it works</summary>
        <div className="mt-3 space-y-3 text-muted">
          <p>
            The kitchen is a search called MAP-Elites. It keeps a board with one slot for every mix of protein, casing and flavor, and each slot holds the best item found so far for that mix. It picks an item off the board, changes one thing (swaps, adds or removes an ingredient, or changes the shell), and keeps the result if it beats what was in its slot. It does that {ITERS.toLocaleString("en-US")} times.
          </p>
          <p>
            Your locks, bans and diets are part of the search&apos;s rules, so it never keeps an item that breaks them. An item scores well when it follows a few hand-written menu rules, when its ingredients appear together on real menu items, when it differs from the real menu, and when it is properly filled. Nobody has cooked or tasted any of these.
          </p>
          <p>
            The ticket is a price-weighted edit distance. For every real menu item with the same shell, it adds up the item&apos;s price plus the cost of each change (removing is free, adding costs the add-on price, swapping one meat or cheese for another costs the difference) and shows the cheapest. Add-on prices come from tacobell.com and menu prices from published price lists; swap prices and a few add-ons are my estimates.
          </p>
          <p>The project started in a computational creativity class, built on Wiggins&apos; Creative Systems Framework: rules for what counts as an item, a way to move between items, and a way to judge them.</p>
          {served && (
            <div className="rounded-xl border border-rule p-3 text-ink">
              <Board cells={served.cells} open={served.open} />
            </div>
          )}
        </div>
      </details>
    </div>
  );
}
