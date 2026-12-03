"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Elite, Run } from "@/lib/taco-bell/engine";
import { CASES, FLAVS, MENU, MENU_NAMES, PASS, PROTS, TOTAL_CELLS, advance, createRun, lineage, qdScore, topNovel } from "@/lib/taco-bell/engine";
import { Mockup } from "./Mockup";

const btn = "rounded bg-bg px-3 py-1.5 font-sans text-sm hover:bg-ink hover:text-bg disabled:opacity-40 disabled:hover:bg-bg disabled:hover:text-ink";
const primary = "rounded bg-accent px-3 py-1.5 font-sans text-sm text-accent-ink transition-transform hover:-translate-y-0.5 disabled:opacity-40";
const input = "w-full rounded border border-muted/40 bg-bg px-2 py-1.5 font-sans text-sm";
const chip = "rounded-full border border-rule bg-bg px-2 py-0.5 font-sans text-xs";

const DEFAULT_START = "Crunchy Taco";
const DEFAULT_SEED = 11;
const PROT_SHORT: Record<string, string> = { "Crispy chicken": "Crispy", "No meat": "None" };
const FRAMES = 300; // a full run takes about this many animation frames, whatever the iteration count

type Snap = { iter: number; elites: Elite[] };
const snapOf = (r: Run): Snap => ({ iter: r.iter, elites: [...r.grid.values()] });
const f2 = (n: number) => n.toFixed(2);

function Chips({ items }: { items: string[] }) {
  return (
    <ul className="flex flex-wrap gap-1">
      {items.map((i) => <li key={i} className={chip}>{i}</li>)}
    </ul>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="meta">{label}</dt>
      <dd className="font-mono text-lg tabular-nums">{value}</dd>
    </div>
  );
}

export function Evolver() {
  const [start, setStart] = useState(DEFAULT_START);
  const [seedText, setSeedText] = useState(String(DEFAULT_SEED));
  const [iters, setIters] = useState(10000);
  const [first] = useState(() => createRun(DEFAULT_START, DEFAULT_SEED));
  const run = useRef<Run>(first);
  const [snap, setSnap] = useState<Snap>(() => snapOf(first));
  const [running, setRunning] = useState(false);
  const [flavor, setFlavor] = useState<string>(first.grid.values().next().value!.flavor);
  const [selected, setSelected] = useState<string | null>(first.order[0]);

  const seed = Number.parseInt(seedText, 10) || 0;
  const done = snap.iter >= iters;

  // Start over from one menu item. The archive then holds only that item, and the view moves to its cell.
  const reset = (nextStart = start, nextSeed = seed) => {
    const r = createRun(nextStart, nextSeed);
    run.current = r;
    const root = r.grid.get(r.order[0])!;
    setRunning(false);
    setSnap(snapOf(r));
    setFlavor(root.flavor);
    setSelected(root.key);
    return r;
  };

  useEffect(() => {
    if (!running) return;
    let frame = 0;
    const tick = () => {
      const r = run.current;
      advance(r, Math.min(Math.ceil(iters / FRAMES), iters - r.iter));
      setSnap(snapOf(r));
      if (r.iter >= iters) setRunning(false);
      else frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [running, iters]);

  const byKey = useMemo(() => new Map(snap.elites.map((e) => [e.key, e])), [snap]);
  const novel = useMemo(() => topNovel(snap.elites), [snap]);
  const perFlavor = useMemo(() => {
    const n: Record<string, number> = {};
    for (const e of snap.elites) n[e.flavor] = (n[e.flavor] ?? 0) + 1;
    return n;
  }, [snap]);
  const passing = snap.elites.filter((e) => e.good >= PASS).length;
  const elite = selected ? byKey.get(selected) : undefined;
  const steps = elite ? lineage(elite) : [];

  const open = (e: Elite) => {
    setFlavor(e.flavor);
    setSelected(e.key);
  };

  return (
    <div className="font-sans">
      <div className="grid gap-4 lg:grid-cols-12">
        <section aria-label="Run settings" className="rounded-md bg-surface p-4 lg:col-span-4">
          <label className="block">
            <span className="meta">Start from</span>
            <select
              value={start}
              onChange={(e) => {
                setStart(e.target.value);
                reset(e.target.value, seed);
              }}
              className={`${input} mt-1`}
            >
              {MENU_NAMES.map((m) => <option key={m}>{m}</option>)}
            </select>
          </label>
          <div className="mt-2">
            <Chips items={MENU[start]} />
          </div>

          <label className="mt-4 block">
            <span className="meta flex justify-between">
              <span>Iterations</span>
              <span className="tabular-nums">{iters.toLocaleString("en-US")}</span>
            </span>
            <input type="range" min={2000} max={20000} step={1000} value={iters} onChange={(e) => setIters(Number(e.target.value))} className="mt-2 w-full accent-accent" />
          </label>

          <div className="mt-3 flex items-end gap-2">
            <label className="block flex-1">
              <span className="meta">Seed</span>
              <input
                inputMode="numeric"
                value={seedText}
                onChange={(e) => {
                  const v = e.target.value.replace(/\D/g, "").slice(0, 9);
                  setSeedText(v);
                  reset(start, Number.parseInt(v, 10) || 0);
                }}
                className={`${input} mt-1 font-mono`}
              />
            </label>
            <button
              type="button"
              className={btn}
              onClick={() => {
                const s = Math.floor(Math.random() * 100000);
                setSeedText(String(s));
                reset(start, s);
              }}
            >
              New seed
            </button>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {running ? (
              <button type="button" className={primary} onClick={() => setRunning(false)}>Pause</button>
            ) : (
              <button
                type="button"
                className={primary}
                onClick={() => {
                  if (done) reset();
                  setRunning(true);
                }}
              >
                {done ? "Run again" : snap.iter > 0 ? "Resume" : "Run"}
              </button>
            )}
            <button type="button" className={btn} disabled={snap.iter === 0} onClick={() => reset()}>Reset</button>
          </div>
          <p className="mt-3 text-xs text-muted">The same start and seed give the same run every time.</p>
        </section>

        <section aria-label="Archive" className="rounded-md bg-surface p-4 lg:col-span-8">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
            <Stat label="Cells filled" value={`${snap.elites.length} / ${TOTAL_CELLS}`} />
            <Stat label="Passing" value={String(passing)} />
            <Stat label="QD score" value={qdScore(snap.elites).toFixed(1)} />
            <Stat label="Iteration" value={`${snap.iter.toLocaleString("en-US")}`} />
          </dl>
          <div
            role="progressbar"
            aria-label="Run progress"
            aria-valuemin={0}
            aria-valuemax={iters}
            aria-valuenow={Math.min(snap.iter, iters)}
            className="mt-3 h-1 overflow-hidden rounded-full bg-bg"
          >
            <div className="h-full bg-accent" style={{ width: `${Math.min(100, (snap.iter / iters) * 100)}%` }} />
          </div>

          <div role="group" aria-label="Flavor" className="mt-4 flex flex-wrap gap-1.5">
            {FLAVS.map((f) => (
              <button
                key={f}
                type="button"
                aria-pressed={flavor === f}
                onClick={() => setFlavor(f)}
                className={`rounded px-2 py-1 text-xs ${flavor === f ? "bg-ink text-bg" : "bg-bg hover:bg-ink hover:text-bg"}`}
              >
                {f} <span className="tabular-nums opacity-70">{perFlavor[f] ?? 0}</span>
              </button>
            ))}
          </div>

          <table className="mt-3 w-full table-fixed border-separate border-spacing-1 text-xs">
            <caption className="sr-only">Best item found for each protein and casing with {flavor.toLowerCase()} flavor. Each number is a fitness.</caption>
            <thead>
              <tr>
                <th className="w-[4.75rem] sm:w-28" />
                {PROTS.map((p) => (
                  <th key={p} scope="col" className="pb-1 text-center text-[0.6875rem] font-normal text-muted sm:text-xs">
                    <span className="sm:hidden">{PROT_SHORT[p] ?? p}</span>
                    <span className="max-sm:hidden">{p}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {CASES.map((c) => (
                <tr key={c}>
                  <th scope="row" className="pr-1 text-left text-[0.6875rem] font-normal leading-tight text-muted sm:text-xs">{c}</th>
                  {PROTS.map((p) => {
                    const key = `${p}|${c}|${flavor}`;
                    const e = byKey.get(key);
                    if (!e) return <td key={p} className="h-9 rounded border border-dashed border-rule" />;
                    const on = selected === key;
                    const pass = e.good >= PASS;
                    return (
                      <td key={p} className="p-0">
                        <button
                          type="button"
                          onClick={() => setSelected(key)}
                          aria-pressed={on}
                          aria-label={`${p}, ${c}, ${flavor}: fitness ${f2(e.fit)}${pass ? "" : ", does not pass"}`}
                          className={`block h-9 w-full rounded font-mono tabular-nums ${pass ? "" : "text-muted"} ${on ? "outline outline-2 outline-offset-1 outline-ink" : "hover:outline hover:outline-1 hover:outline-muted"}`}
                          style={{ background: `color-mix(in srgb, var(--accent) ${Math.round(6 + e.fit * 55)}%, var(--bg))` }}
                        >
                          {f2(e.fit).replace(/^0/, "")}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-xs text-muted">
            Each cell holds the best item found for one protein, casing and flavor. The number is its fitness; a darker cell is fitter, and grey numbers did not pass. Select a cell to open it.
          </p>
        </section>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-12">
        <section aria-label="Selected item" aria-live="off" className="rounded-md bg-surface p-4 lg:col-span-7">
          {elite ? (
            <div className="grid gap-4 sm:grid-cols-[13rem_1fr]">
              <Mockup ing={elite.ing} casing={elite.casing} className="h-auto w-full rounded bg-bg" />
              <div className="min-w-0">
                <p className="meta">{elite.step.depth === 0 ? "Starting item" : `Found at iteration ${elite.foundAt.toLocaleString("en-US")}`}</p>
                <h2 className="mt-1 text-2xl leading-tight tracking-[-0.02em]">
                  {elite.prot} · {elite.casing} · {elite.flavor}
                </h2>
                <div className="mt-3">
                  <Chips items={elite.ing} />
                </div>
                <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <Stat label="Fitness" value={f2(elite.fit)} />
                  <Stat label="Good" value={f2(elite.good)} />
                  <Stat label="Novelty" value={f2(elite.novelty)} />
                  <Stat label="Coherence" value={f2(elite.coh)} />
                </dl>
                {elite.good < PASS && (
                  <p className="mt-3 text-sm">
                    Does not pass: good is under {PASS}, so novelty earns nothing.{elite.pens.length > 0 && ` Rules broken: ${elite.pens.join("; ")}.`}
                  </p>
                )}
              </div>
              <div className="min-w-0 sm:col-span-2">
                <p className="meta">Closest real item</p>
                <p className="mt-1 text-sm">
                  {elite.nearest} <span className="text-muted">({f2(elite.sim)} similar)</span>
                </p>
                <p className="text-sm text-muted">{MENU[elite.nearest].join(", ")}</p>
                <p className="meta mt-4">
                  Lineage from {start} · {steps.length - 1} {steps.length === 2 ? "change" : "changes"}
                </p>
                {steps.length > 1 ? (
                  <ol className="mt-1 flex max-h-40 flex-wrap gap-1 overflow-y-auto">
                    {steps.slice(1).map((s, i) => (
                      <li key={i} className={`${chip} font-mono`}>
                        <span className="text-muted">{i + 1}.</span> {s}
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="mt-1 text-sm text-muted">This is the item you started from. Press Run to evolve it.</p>
                )}
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted">Select a filled cell to see the item it holds.</p>
          )}
        </section>

        <section aria-label="Most novel items" className="rounded-md bg-surface p-4 lg:col-span-5">
          <h2 className="meta">Top 3 most novel that still pass</h2>
          {novel.length === 0 || snap.iter === 0 ? (
            <p className="mt-3 text-sm text-muted">Nothing yet. Press Run.</p>
          ) : (
            <ol className="mt-3 space-y-2">
              {novel.map((e) => (
                <li key={e.key}>
                  <button type="button" onClick={() => open(e)} className="flex w-full items-center gap-3 rounded bg-bg p-2 text-left hover:outline hover:outline-1 hover:outline-muted">
                    <Mockup ing={e.ing} casing={e.casing} className="h-auto w-20 shrink-0" />
                    <span className="min-w-0">
                      <span className="block text-sm">{e.prot} · {e.casing} · {e.flavor}</span>
                      <span className="block text-xs text-muted">{e.ing.join(", ")}</span>
                      <span className="mt-1 block font-mono text-xs tabular-nums">novelty {f2(e.novelty)} · good {f2(e.good)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          )}
          <p className="mt-3 text-xs text-muted">Items with fewer than three ingredients are left out of this list.</p>
        </section>
      </div>

      <details className="mt-4 rounded-md bg-surface p-4">
        <summary className="cursor-pointer text-sm">How it works (Wiggins U / R / T / E)</summary>
        <div className="mt-3 max-w-[70ch] space-y-3 text-[0.9375rem]">
          <p>
            Wiggins describes a creative system as a search. U is the universe of everything that could be written down: here, any set of ingredients. R is the rules that say what belongs to the space. An item must use only Taco Bell ingredients, have at least one, and repeat none.
          </p>
          <p>
            T is how the search moves. Each step picks a random item from the archive and swaps, adds or removes one ingredient. The archive is MAP-Elites: one cell for each protein, casing and flavor, and a new item is kept only if it beats what its cell already holds.
          </p>
          <p>
            E is how an item is judged. A set of hand-written rules (one protein, at most two sauces, something to hold it, a filling) gives a score, which is then scaled by coherence: the share of ingredient pairs that appear together on some real menu item. Novelty is one minus the similarity to the closest real item, and it only counts once an item passes on good.
          </p>
          <p>
            Coherence and novelty pull against each other. Coherence rewards pairings the menu already has, and novelty rewards being unlike the menu. The items that do well recombine familiar pairs into something no single real item has. One known quirk: an item with a single ingredient has no pairs to break coherence, so it can score well in a bowl cell.
          </p>
        </div>
      </details>
    </div>
  );
}
