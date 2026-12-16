import type { Metadata } from "next";
import Link from "next/link";
import { TacoLab } from "@/components/taco-bell/TacoLab";

export const metadata: Metadata = {
  title: "Build your next Taco Bell order",
  description: "Lock in what you love, ban what you don't, and get a brand-new Taco Bell item with the cheapest way to order it off the real menu.",
};

export default function TacoBellPage() {
  return (
    <article className="frame pt-8 pb-16 sm:pt-12">
      <header className="mb-8 sm:mb-10">
        <Link href="/explorations#taco-bell" className="font-sans text-sm text-muted underline-offset-4 hover:text-ink hover:underline">
          ← Explorations
        </Link>
        <h1 className="tb tb-title mt-5 text-[clamp(2.9rem,1.5rem+7vw,6.5rem)]">
          Build your next <span className="tb-mark">order.</span>
        </h1>
        <p className="mt-4 max-w-[46ch] text-lg sm:text-xl">
          Lock in what you love and ban what you don&apos;t. The kitchen invents something new, then finds the cheapest way to order it off the real menu.
        </p>
      </header>
      <TacoLab />
    </article>
  );
}
