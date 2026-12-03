import type { Metadata } from "next";
import Link from "next/link";
import { Evolver } from "@/components/taco-bell/Evolver";

export const metadata: Metadata = {
  title: "Taco Bell menu evolver",
  description: "Pick a real Taco Bell menu item and watch a MAP-Elites search evolve new ones in your browser, judged on menu rules, coherence and novelty.",
};

export default function TacoBellPage() {
  return (
    <article className="frame pt-10 pb-16 sm:pt-14">
      <header className="mb-8 max-w-[70ch]">
        <Link href="/explorations#taco-bell" className="text-muted underline-offset-4 hover:text-ink hover:underline">
          ← Explorations
        </Link>
        <h1 className="mt-6 text-[clamp(2.5rem,1.6rem+4vw,5rem)] leading-[0.95] tracking-[-0.03em]">Menu evolver</h1>
        <p className="mt-4 text-lg">
          Pick your favorite Taco Bell item, press Run, and watch a search evolve new menu items from it. It keeps the best item it finds for every combination of protein, casing and flavor.
        </p>
        <p className="mt-2 text-muted">
          A class project built on Wiggins&apos; Creative Systems Framework. The scores come from hand-written rules and 22 reference menu items, not from anyone tasting anything.
        </p>
      </header>
      <Evolver />
      <p className="mt-10 max-w-[70ch] font-sans text-xs text-muted">
        Everything runs in your browser. The drawings are generated from each item&apos;s ingredients. Taco Bell and its menu names belong to Taco Bell; this is a student project with no affiliation.
      </p>
    </article>
  );
}
