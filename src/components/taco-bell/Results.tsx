import { INGREDIENTS } from "@/lib/taco-bell/data";
import type { Dish } from "@/lib/taco-bell/dishes";
import { modText, money, orderLine, type Order } from "@/lib/taco-bell/order";
import { FoodArt } from "./FoodArt";

/** The cheapest order as a receipt: the base item, each change with its price, and the total. */
export function Ticket({ order }: { order: Order }) {
  const guess = order.mods.some((m) => m.cost > 0 && (INGREDIENTS[m.ing].est || (m.from && INGREDIENTS[m.from].est)));
  return (
    <div className="tb-ticket" aria-label={orderLine(order)}>
      <p className="text-center text-[0.68rem] font-medium uppercase tracking-[0.18em] opacity-70">Cheapest way to order it</p>
      <hr />
      <div className="tb-ticket-row font-medium">
        <span>1 {order.base}</span>
        <span>{money(order.basePrice)}</span>
      </div>
      {order.mods.map((m) => {
        const est = m.cost > 0 && (INGREDIENTS[m.ing].est || (m.from && INGREDIENTS[m.from].est));
        return (
          <div key={m.ing} className="tb-ticket-row pl-3">
            <span>{m.kind === "remove" ? "–" : "+"} {modText(m)}</span>
            <span className={m.cost ? undefined : "opacity-60"}>{m.cost ? `+${money(m.cost)}${est ? "*" : ""}` : "free"}</span>
          </div>
        );
      })}
      <hr />
      <div className="tb-ticket-row text-base font-medium">
        <span>TOTAL</span>
        <span>{money(order.total)}</span>
      </div>
      <p className="mt-1 text-[0.68rem] opacity-70">Before tax.{guess ? " * my estimate, not a listed price." : ""}</p>
    </div>
  );
}

/** The headline dish: its build animation, name, pitch, ingredients and ticket. */
export function Hero({ dish, tweaks, from }: { dish: Dish; tweaks: number; from: string }) {
  const fill = dish.elite.ing.map((n) => INGREDIENTS[n].short);
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-7">
      <div className="tb-stage">
        <FoodArt key={dish.id} ing={dish.elite.ing} animate className="block h-auto w-full" />
        <span className="tb-price absolute right-3 top-3 h-[4.4rem] w-[4.4rem] text-lg sm:h-20 sm:w-20 sm:text-xl">{money(dish.order.total)}</span>
      </div>
      <div className="min-w-0">
        <p className="tb-label text-accent-text">Your order is up</p>
        <h2 className="tb-h mt-1.5 text-[clamp(1.9rem,1.4rem+2.2vw,2.9rem)]">{dish.name}</h2>
        <p className="mt-2 text-[1.05rem] leading-snug">{dish.tagline}</p>
        <p className="mt-2 font-sans text-sm text-muted">
          {fill.join(" · ")}
        </p>
        <p className="mt-2 font-sans text-xs text-muted">
          {tweaks > 0 ? `${tweaks} ${tweaks === 1 ? "tweak" : "tweaks"} away from the ${from} it started as.` : `Straight off the menu: it is the ${from}.`}
        </p>
        <div className="mt-4 max-w-sm">
          <Ticket order={dish.order} />
        </div>
      </div>
    </div>
  );
}

/** A runner-up: a still drawing, name, price and its order on one line. Click to make it the headline. */
export function AltCard({ dish, onPick }: { dish: Dish; onPick: () => void }) {
  return (
    <button type="button" onClick={onPick} className="tb-card tb-alt flex h-full w-full flex-col overflow-hidden p-3" aria-label={`Show ${dish.name}, ${money(dish.order.total)}`}>
      <div className="tb-stage">
        <FoodArt ing={dish.elite.ing} className="block h-auto w-full" />
        <span className="tb-price absolute right-2 top-2 h-12 w-12 text-xs">{money(dish.order.total)}</span>
      </div>
      <span className="tb-h mt-3 block text-xl">{dish.name}</span>
      <span className="mt-1 block font-sans text-sm text-muted">{dish.tagline}</span>
      <span className="mt-3 block rounded-lg bg-[var(--tb-soft)] p-2.5 font-mono text-[0.72rem] leading-relaxed">{orderLine(dish.order)}</span>
    </button>
  );
}
