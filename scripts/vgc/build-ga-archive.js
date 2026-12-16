/* eslint-disable @typescript-eslint/no-require-imports -- plain Node CommonJS build script, not app code */
// Builds public/vgc/ga-archive.json: the teams the project's genetic search kept, in the builder's set format.
// Input is the archive.json each MAP-Elites run writes (results/evo/qd_runN/archive.json in the cc_pokemon_team repo).
// Only Reg M-B runs scored against the same Worlds gauntlet belong together, so their win rates compare.
// Run: node scripts/vgc/build-ga-archive.js public/vgc/ga-archive.json 4=qd_run4/archive.json 5=qd_run5b/archive.json ...
const fs = require("fs");
const path = require("path");

const MIN_WIN_RATE = 0.5;
const STATS = ["hp", "atk", "def", "spa", "spd", "spe"];
const toID = (s) => String(s ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");

const [outPath, ...inputs] = process.argv.slice(2);
if (!outPath || !inputs.length) {
  console.error("usage: build-ga-archive.js OUT RUN=ARCHIVE.json [RUN=ARCHIVE.json ...]");
  process.exit(1);
}
const pool = JSON.parse(fs.readFileSync(path.join(__dirname, "../../public/vgc/pool.json"), "utf8"));
const byId = new Map(pool.species.map((s) => [s.id, s]));
const itemIds = new Map(Object.entries(pool.items).map(([id, it]) => [toID(it.name), id]));

// Returns the builder's compact set, or a string saying why the set is not legal in the builder's pool.
function convert(m) {
  const sp = byId.get(toID(m.species));
  if (!sp) return `unknown species ${m.species}`;
  const ability = sp.abilities.find((a) => toID(a) === toID(m.ability));
  if (!ability) return `${m.species}: ability ${m.ability}`;
  const item = m.item ? itemIds.get(toID(m.item)) : "";
  if (item === undefined) return `${m.species}: item ${m.item}`;
  const moves = m.moves.map(toID);
  const bad = moves.find((x) => !sp.moves.includes(x));
  if (bad || moves.length > 4) return `${m.species}: move ${bad}`;
  const nature = toID(m.nature);
  if (!pool.natures[nature]) return `${m.species}: nature ${m.nature}`;
  const sp6 = STATS.map((s) => m.evs?.[s] ?? 0);
  if (sp6.some((v) => v < 0 || v > 32) || sp6.reduce((a, b) => a + b, 0) > 66) return `${m.species}: stat points`;
  return [sp.id, ability, item, moves, nature, sp6];
}

const teams = new Map();
const levels = {};
const runs = [];
const dropped = {};
for (const arg of inputs) {
  const [run, file] = arg.split("=");
  // Python writes Infinity and NaN, which JSON.parse rejects; none of the fields read here use them.
  const archive = JSON.parse(fs.readFileSync(file, "utf8").replace(/:\s*(-?Infinity|NaN)\b/g, ": null"));
  let kept = 0;
  for (const cell of archive.cells) {
    for (const e of cell.elites) {
      if (e.fitness < MIN_WIN_RATE) continue;
      const sets = e.team.map(convert);
      const why = sets.find((s) => typeof s === "string");
      if (why || sets.length !== 6) {
        dropped[why ?? "not six"] = (dropped[why ?? "not six"] ?? 0) + 1;
        continue;
      }
      if (e.novelty?.level_name) levels[cell.level] = e.novelty.level_name;
      // The same team can survive into a later run; keep the later, re-scored copy.
      const key = JSON.stringify([...sets].sort((a, b) => (a[0] < b[0] ? -1 : 1)));
      teams.set(key, { id: `${run}-${e.id}`, run: Number(run), gen: e.generation, win: Math.round(e.fitness * 1000) / 1000, weather: cell.weather, label: cell.label, level: cell.level, cell: `${run}:${cell.weather}:${cell.cell}`, sets });
      kept++;
    }
  }
  runs.push({ run: Number(run), cells: archive.coverage.filled, kept });
}
const list = [...teams.values()].sort((a, b) => b.win - a.win);
fs.writeFileSync(outPath, JSON.stringify({ format: pool.format, minWinRate: MIN_WIN_RATE, runs, levels, teams: list }));
console.log(`${list.length} teams from runs ${runs.map((r) => r.run).join(", ")}`, runs, "dropped:", dropped);
