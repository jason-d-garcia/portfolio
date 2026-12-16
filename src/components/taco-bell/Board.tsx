import { CASES, FLAVS, PASS, PROTS, type Elite } from "@/lib/taco-bell/engine";

const CASE_SHORT: Record<string, string> = { "Crunchy taco": "Crunchy", "Soft taco": "Soft", "Chalupa shell": "Chalupa", Flatbread: "Flatbread", Chips: "Nachos" };
const PROT_SHORT: Record<string, string> = { "Crispy chicken": "Crispy", "No meat": "Veggie" };

/** A filled tile runs from dull to hot as its score climbs. Items that haven't passed yet stay grey-green. */
function tileColor(e: Elite): string {
  if (e.good < PASS) return "color-mix(in srgb, var(--tb-mint) 45%, var(--tb-tile))";
  const t = Math.max(0, Math.min(1, (e.fit - 0.5) / 0.35));
  return `color-mix(in srgb, var(--tb-hot) ${Math.round(t * 100)}%, var(--tb-sun))`;
}

/**
 * The search's archive as a board of lights: one tile per protein, casing and flavor combination.
 * Tiles pop on when the search first finds something for that combination. Hatched tiles are ruled out.
 */
export function Board({ cells, open }: { cells: Map<string, Elite>; open: Set<string> }) {
  return (
    <div role="img" aria-label={`${cells.size} of ${open.size} combinations found`}>
      <div className="tb-row mb-1.5">
        <span />
        {PROTS.map((p) => (
          <span key={p} className="truncate text-center font-sans text-[0.56rem] font-bold uppercase sm:text-[0.7rem] sm:tracking-wider">{PROT_SHORT[p] ?? p}</span>
        ))}
      </div>
      <div className="space-y-[3px] sm:space-y-1">
        {CASES.map((c) => (
          <div key={c} className="tb-row">
            <span className="truncate font-sans text-[0.62rem] font-semibold text-muted sm:text-xs">{CASE_SHORT[c] ?? c}</span>
            {PROTS.map((p) => (
              <div key={p} className="tb-group">
                {FLAVS.map((f) => {
                  const key = `${p}|${c}|${f}`;
                  const e = cells.get(key);
                  return <i key={f} className="tb-tile" data-s={e ? "on" : open.has(key) ? "idle" : "off"} style={e ? { background: tileColor(e) } : undefined} />;
                })}
              </div>
            ))}
          </div>
        ))}
      </div>
      <p className="mt-2.5 font-sans text-[0.68rem] text-muted sm:text-xs">
        Each block of six: {FLAVS.map((f) => f.toLowerCase()).join(", ")}. Hotter color, better score.
      </p>
    </div>
  );
}
