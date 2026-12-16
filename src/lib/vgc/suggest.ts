// Fills the unlocked slots of a team. The default suggester serves teams the project's genetic search
// (MAP-Elites over the Rust battle engine) kept in its archive; a live search service can plug in through
// remoteSuggester, which already speaks the HTTP contract it would need.
import type { PoolIndex } from "./pool";
import { battleForm, bst, defensiveMultiplier, megaOf } from "./pool";
import { autoSet } from "./sets";
import type { PokemonSet, Species, Stats, Team } from "./types";
import { STAT_IDS } from "./types";

export type SuggestRequest = {
  team: Team; // locked slots must come back unchanged
  format: string;
  seed?: number;
  // How many alternative teams to return, e.g. one per MAP-Elites niche.
  count?: number;
};

export type Suggestion = {
  team: Team;
  // Higher is better. Units depend on the suggester (heuristic points, or usage-weighted win rate for the GA).
  score: number;
  // The score as the player should read it, e.g. "73.5% win rate". Left out when the number means little on its own.
  scoreLabel?: string;
  // One line per filled slot or per design choice, shown to the player.
  rationale: string[];
};

export interface TeamSuggester {
  readonly id: string;
  readonly label: string;
  // One or two sentences shown above the suggestions: where they come from and what the score means.
  readonly about: string;
  suggest(req: SuggestRequest, pool: PoolIndex, signal?: AbortSignal): Promise<Suggestion[]>;
}

// Small deterministic PRNG so a seed reproduces the same suggestion.
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function formOf(pool: PoolIndex, set: PokemonSet) {
  return battleForm(pool.byId.get(set.species)!, set);
}

// Weakness profile: for each attacking type, how many members are hit super effectively minus how many resist.
function weaknessBalance(pool: PoolIndex, sets: PokemonSet[]) {
  const bal: Record<string, number> = {};
  for (const t of pool.types) {
    bal[t] = 0;
    for (const s of sets) {
      const f = formOf(pool, s);
      const m = defensiveMultiplier(pool, t, f.types, f.ability);
      if (m > 1) bal[t] += 1;
      else if (m < 1) bal[t] -= 1;
    }
  }
  return bal;
}

// No battles behind this one: greedy picks that patch the team's shared weaknesses, favour
// strong base stats, and add some randomness so repeated clicks give different teams.
export const heuristicSuggester: TeamSuggester = {
  id: "heuristic",
  label: "Quick heuristic",
  about: "Locked slots are kept. These come from a quick heuristic that patches shared weaknesses and favours strong base stats. No battles are simulated.",
  async suggest({ team, seed = Date.now(), count = 1 }, pool) {
    const out: Suggestion[] = [];
    for (let k = 0; k < count; k++) {
      const rand = mulberry32(seed + k * 7919);
      const next: Team = team.map((s) => ({ ...s, set: s.locked ? s.set : null }));
      const rationale: string[] = [];
      let score = 0;
      for (let i = 0; i < next.length; i++) {
        if (next[i].locked && next[i].set) continue;
        const sets = next.flatMap((s) => (s.set ? [s.set] : []));
        const usedNums = new Set(sets.map((s) => pool.byId.get(s.species)!.num));
        const items = new Set(sets.map((s) => s.item).filter(Boolean));
        const hasMega = sets.some((s) => formOf(pool, s).mega);
        const bal = weaknessBalance(pool, sets);
        let best: { sp: Species; set: PokemonSet; v: number; why: string } | null = null;
        for (const sp of pool.species) {
          if (usedNums.has(sp.num)) continue;
          const set = autoSet(pool, sp, items, !hasMega);
          const f = battleForm(sp, set);
          let v = bst(f.stats) / 60;
          let patched = "";
          let worst = 0;
          for (const t of pool.types) {
            const m = defensiveMultiplier(pool, t, f.types, f.ability);
            if (bal[t] > 0 && m < 1) {
              v += bal[t] * (m === 0 ? 1.5 : 1);
              if (!patched || bal[t] > worst) {
                patched = t;
                worst = bal[t];
              }
            }
            if (bal[t] > 0 && m > 1) v -= bal[t] * 1.5;
          }
          v += rand() * 4;
          if (!best || v > best.v) best = { sp, set, v, why: patched ? `covers the team's ${patched} weakness` : "strong base stats" };
        }
        if (!best) break;
        next[i] = { set: best.set, locked: false };
        score += best.v;
        rationale.push(`Slot ${i + 1}: ${battleForm(best.sp, best.set).name}, ${best.why}.`);
      }
      out.push({ team: next, score: Math.round(score * 10) / 10, rationale });
    }
    return out;
  },
};

// One team the genetic search kept: public/vgc/ga-archive.json, built by scripts/vgc/build-ga-archive.js.
type CompactSet = [species: string, ability: string, item: string, moves: string[], nature: string, sp: number[]];
type ArchiveTeam = {
  id: string;
  run: number;
  gen: number;
  // Share of simulated games won against the gauntlet of Worlds 2026 teams, weighted by how common each is.
  win: number;
  // The MAP-Elites niche the team holds: its weather, how close it sits to the human metagame, and how new it is.
  weather: string;
  label: string;
  level: number;
  cell: string;
  sets: CompactSet[];
};
export type GaArchive = { format: string; minWinRate: number; runs: { run: number; cells: number; kept: number }[]; levels: Record<string, string>; teams: ArchiveTeam[] };

let archiveCache: Promise<GaArchive> | null = null;

export function loadGaArchive(signal?: AbortSignal): Promise<GaArchive> {
  archiveCache ??= fetch("/vgc/ga-archive.json", { signal })
    .then((r) => {
      if (!r.ok) throw new Error(`Could not load the genetic search archive (${r.status}).`);
      return r.json() as Promise<GaArchive>;
    })
    .catch((e) => {
      archiveCache = null;
      throw e;
    });
  return archiveCache;
}

const expand = ([species, ability, item, moves, nature, sp]: CompactSet): PokemonSet => ({
  species,
  ability,
  item,
  moves: [...moves],
  nature,
  sp: Object.fromEntries(STAT_IDS.map((k, i) => [k, sp[i] ?? 0])) as Stats,
});

const sameSet = (a: PokemonSet, b: PokemonSet) =>
  a.species === b.species && a.ability === b.ability && a.item === b.item && a.nature === b.nature && STAT_IDS.every((k) => a.sp[k] === b.sp[k]) && [...a.moves].sort().join() === [...b.moves].sort().join();

// Items a member can take when its own item is already held by a locked Pokémon (Item Clause).
const SPARE_ITEMS = ["sitrusberry", "lumberry", "leftovers", "focussash", "covertcloak", "safetygoggles", "expertbelt", "shellbell"];

const WEATHER: Record<string, string> = { none: "no weather", sun: "sun", rain: "rain", sand: "sand", snow: "snow" };

// Serves the genetic search's own results. The search itself plays millions of simulated battles on a
// compute cluster, far more than a browser can, so the page ships the archive it produced and looks teams
// up in it: first the ones that contain every locked Pokémon, then the closest matches.
export const archiveSuggester: TeamSuggester = {
  id: "ga",
  label: "Genetic search archive",
  about:
    "Locked slots are kept. These teams were evolved by this project's genetic search (MAP-Elites) and scored by simulated battles against top Worlds 2026 teams. The win rate belongs to the archived six; it is only an estimate once you change a member.",
  async suggest({ team, seed = Date.now(), count = 3 }, pool, signal) {
    const archive = await loadGaArchive(signal);
    const rand = mulberry32(seed);
    const numOf = (id: string) => pool.byId.get(id)?.num ?? -1;
    const locked = team.flatMap((s) => (s.locked && s.set ? [s.set] : []));
    const lockedNums = new Set(locked.map((s) => numOf(s.species)));
    const open = team.length - locked.length;

    // Rank by how many locked Pokémon a team already has, then by win rate (the archive is sorted by it).
    const tiers = new Map<number, ArchiveTeam[]>();
    for (const t of archive.teams) {
      const shared = t.sets.filter((s) => lockedNums.has(numOf(s[0]))).length;
      if (!tiers.has(shared)) tiers.set(shared, []);
      tiers.get(shared)!.push(t);
    }

    // From each tier, draw from its strongest teams at random so repeated clicks show other parts of the
    // archive, and prefer teams from different niches with different casts.
    const picked: { t: ArchiveTeam; shared: number }[] = [];
    const tooClose = (t: ArchiveTeam, strict: boolean) =>
      picked.some(({ t: p }) => {
        const mine = new Set(p.sets.map((s) => s[0]));
        const same = t.sets.filter((s) => mine.has(s[0])).length;
        return same === 6 || (strict && (same >= 5 || (p.weather === t.weather && p.label === t.label && p.level === t.level)));
      });
    for (const shared of [...tiers.keys()].sort((a, b) => b - a)) {
      const best = tiers.get(shared)!.slice(0, Math.max(12, count * 12));
      for (const strict of [true, false]) {
        const bag = best.filter((t) => !picked.some((p) => p.t === t));
        while (bag.length && picked.length < count) {
          const [t] = bag.splice(Math.floor(rand() * bag.length), 1);
          if (!tooClose(t, strict)) picked.push({ t, shared });
        }
      }
      if (picked.length >= count) break;
    }
    picked.sort((a, b) => b.shared - a.shared || b.t.win - a.t.win);

    return picked.map(({ t, shared }) => {
      const members = t.sets.map(expand);
      const rationale = [
        `Won ${(t.win * 100).toFixed(1)}% of its simulated games against top Worlds 2026 teams.`,
        `Niche: ${WEATHER[t.weather] ?? t.weather}, ${archive.levels[t.level] ?? `novelty level ${t.level}`}. Found in run ${t.run}, generation ${t.gen}.`,
      ];
      // Members that fill the open slots: everyone but the locked species, dropping extras when the
      // archived team lacks some locked Pokémon (a second Mega goes first if a Mega is locked).
      let rest = members.filter((m) => !lockedNums.has(numOf(m.species)));
      if (rest.length > open) {
        const isMega = (m: PokemonSet) => !!megaOf(pool.byId.get(m.species)!, m.item);
        const megaLocked = locked.some(isMega);
        rest = [...rest.filter((m) => !(megaLocked && isMega(m))), ...rest.filter((m) => megaLocked && isMega(m))].slice(0, open);
      }
      const rebuilt = locked.filter((l) => !members.some((m) => sameSet(m, l)));
      const nameOf = (s: PokemonSet) => pool.byId.get(s.species)?.name ?? s.species;
      if (shared < locked.length)
        rationale.push(
          locked.length === 1
            ? `No archived team has ${nameOf(locked[0])}, so it replaces one member of this team.`
            : `No archived team has all ${locked.length} of your locked Pokémon. This one has ${shared}; the others replace members of this team.`
        );
      else if (rebuilt.length) rationale.push(`Your locked ${rebuilt.map(nameOf).join(", ")} ${rebuilt.length > 1 ? "have" : "has"} a different set from the archived one.`);
      else if (locked.length) rationale.push("Contains every locked Pokémon with the same sets, so the win rate applies as is.");

      const items = new Set(locked.map((s) => s.item).filter(Boolean));
      for (const m of rest) {
        if (m.item && items.has(m.item)) {
          const was = pool.items[m.item]?.name ?? m.item;
          m.item = SPARE_ITEMS.find((i) => pool.items[i] && !items.has(i) && !rest.some((r) => r.item === i)) ?? "";
          rationale.push(`${nameOf(m)} gave up ${was} to a locked Pokémon${m.item ? ` and holds ${pool.items[m.item].name}` : ""}.`);
        }
        if (m.item) items.add(m.item);
      }
      let k = 0;
      const next: Team = team.map((s) => (s.locked && s.set ? s : { set: rest[k++] ?? null, locked: false }));
      const asArchived = shared === locked.length && !rebuilt.length;
      return { team: next, score: t.win, scoreLabel: `${asArchived ? "" : "about "}${(t.win * 100).toFixed(1)}% win rate`, rationale };
    });
  },
};

// Talks to a search service, e.g. the Python/Rust GA behind an HTTP endpoint.
// POST { format, team, seed, count } -> { suggestions: Suggestion[] }
export function remoteSuggester(url: string): TeamSuggester {
  return {
    id: "remote",
    label: "Team search service",
    about: "Locked slots are kept. These come from the live team search service.",
    async suggest(req, _pool, signal) {
      const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(req), signal });
      if (!r.ok) throw new Error(`The team search service answered ${r.status}.`);
      const body = (await r.json()) as { suggestions: Suggestion[] };
      // Never let the service change a locked slot.
      return body.suggestions.map((s) => ({
        ...s,
        team: req.team.map((mine, i) => (mine.locked ? mine : { set: s.team?.[i]?.set ?? null, locked: false })),
      }));
    },
  };
}

// Set NEXT_PUBLIC_VGC_SUGGEST_URL at build time to put a live search service first.
export const suggesters: TeamSuggester[] = process.env.NEXT_PUBLIC_VGC_SUGGEST_URL
  ? [remoteSuggester(process.env.NEXT_PUBLIC_VGC_SUGGEST_URL), archiveSuggester, heuristicSuggester]
  : [archiveSuggester, heuristicSuggester];
