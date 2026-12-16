import type { Metadata } from "next";
import Link from "next/link";
import { TeamBuilder } from "@/components/vgc/TeamBuilder";

export const metadata: Metadata = {
  title: "VGC team builder",
  description: "Build a Pokémon Champions VGC Regulation M-D team: drag Pokémon into six slots, lock the ones you want to keep, and fill the rest with teams evolved by a genetic search over simulated battles.",
};

export default function VgcPage() {
  return (
    <article className="frame pt-10 pb-16 sm:pt-14">
      <header className="mb-8 max-w-[70ch]">
        <Link href="/projects/vgc-team-generation" className="text-muted underline-offset-4 hover:text-ink hover:underline">
          ← VGC team generation
        </Link>
        <h1 className="mt-6 text-[clamp(2.5rem,1.6rem+4vw,5rem)] leading-[0.95] tracking-[-0.03em]">Team builder</h1>
        <p className="mt-4 text-lg">
          Pokémon Champions, VGC 2026 Regulation M-D. Pick six, lock the ones you want to keep, and ask for suggestions to fill the rest.
        </p>
        <p className="mt-2 text-muted">
          Suggestions come from this project&apos;s genetic search: 515 teams from its latest run, about 14 million simulated battles, each winning at least half its games against teams from the Regulation M-D Kickoff Cup. Lock the Pokémon you care about and it finds the evolved teams built around them.
        </p>
      </header>
      <TeamBuilder />
      <p className="mt-10 max-w-[70ch] font-sans text-xs text-muted">
        Legal Pokémon, moves, items and abilities come from Pokémon Showdown&apos;s Champions data. Sprites are served by Pokémon Showdown. Pokémon is © Nintendo, Game Freak and The Pokémon Company; this is a fan project.
      </p>
    </article>
  );
}
