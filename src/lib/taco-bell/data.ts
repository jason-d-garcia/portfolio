/*
 * Ingredients, reference menu items and prices for the Taco Bell demo. All the numbers live in this file.
 *
 * WHERE THE PRICES CAME FROM (looked up 3 December 2026; US dollars, before tax; prices vary by restaurant):
 *
 * Add-on prices: the "Add Ons" and "Sauces" lists on tacobell.com's own customise pages, read on 3 Dec 2026 with
 * no store selected (the site's default price list):
 *   https://www.tacobell.com/food/menuitem/Crunchy-Taco
 *   https://www.tacobell.com/food/tacos/cheesy-gordita-crunch
 * Both pages list the same prices. Removing an ingredient is free.
 *
 * Menu item prices, source A: thepricer.org, "Taco Bell menu prices", updated 7 Sep 2026, a Kansas City, Missouri
 * restaurant: https://www.thepricer.org/taco-bell-menu-prices/
 * Menu item prices, source B (only for items A doesn't list): sixstoreys.com menu list, no location given. Its title
 * says December 2026 but its "last updated" stamp says June 2025, so these may be older:
 *   https://sixstoreys.com/?p=31926
 *
 * WHAT IS ESTIMATED, NOT SOURCED (marked `est` below):
 *   - Add prices for seasoned beef, lettuce, cheddar, queso, crispy chicken and Fritos. Those pages don't sell them
 *     as add-ons, so each takes the price of the closest listed add-on.
 *   - Swaps. I found no published swap prices. The model charges the difference between the two add-on prices,
 *     and never less than zero (see SWAP_GROUPS). Taco Bell's real swap upcharges may differ.
 */
export type Category = "vessel" | "protein" | "cheese" | "cheese_sauce" | "sauce" | "top";

export type Ingredient = {
  cat: Category;
  /** Price to add it to an item. Shells and tortillas can't be added or swapped, so they have none. */
  add?: number;
  /** True when the add price is my estimate and not from a source. */
  est?: boolean;
  /** Short name for order tickets and chips. */
  short: string;
  /** Contains wheat. Conservative: breaded and battered things count. */
  gluten?: boolean;
  dairy?: boolean;
  meat?: boolean;
};

export const INGREDIENTS: Record<string, Ingredient> = {
  "crunchy taco shell": { cat: "vessel", short: "crunchy shell" },
  "soft flour tortilla": { cat: "vessel", short: "soft tortilla", gluten: true },
  "chalupa shell": { cat: "vessel", short: "chalupa shell", gluten: true, dairy: true },
  "gordita flatbread": { cat: "vessel", short: "flatbread", gluten: true, dairy: true },
  "tostada shell": { cat: "vessel", short: "tostada" },
  "Doritos Locos shell": { cat: "vessel", short: "Doritos shell", dairy: true },
  "large flour tortilla": { cat: "vessel", short: "big tortilla", gluten: true },
  "tortilla chips": { cat: "vessel", short: "chips" },

  "seasoned beef": { cat: "protein", add: 1.0, est: true, short: "beef", meat: true },
  "grilled chicken": { cat: "protein", add: 1.5, short: "chicken", meat: true },
  steak: { cat: "protein", add: 1.7, short: "steak", meat: true },
  "crispy chicken strip": { cat: "protein", add: 1.7, est: true, short: "crispy chicken", meat: true, gluten: true, dairy: true },

  "cheddar cheese": { cat: "cheese", add: 0.75, est: true, short: "cheddar", dairy: true },
  "three-cheese blend": { cat: "cheese", add: 0.75, short: "three-cheese blend", dairy: true },
  "nacho cheese sauce": { cat: "cheese_sauce", add: 1.0, short: "nacho cheese", dairy: true },
  "queso blanco": { cat: "cheese_sauce", add: 1.0, est: true, short: "queso", dairy: true },

  "red sauce": { cat: "sauce", add: 0.45, short: "red sauce" },
  "creamy jalapeño sauce": { cat: "sauce", add: 0.7, short: "creamy jalapeño", dairy: true },
  "creamy chipotle sauce": { cat: "sauce", add: 0.65, short: "chipotle sauce", dairy: true },
  "avocado ranch": { cat: "sauce", add: 0.65, short: "avocado ranch", dairy: true },
  "spicy ranch": { cat: "sauce", add: 0.7, short: "spicy ranch", dairy: true },
  "reduced-fat sour cream": { cat: "sauce", add: 0.9, short: "sour cream", dairy: true },

  lettuce: { cat: "top", add: 0.5, est: true, short: "lettuce" },
  "diced tomatoes": { cat: "top", add: 0.8, short: "tomatoes" },
  "diced onions": { cat: "top", add: 0.5, short: "onions" },
  jalapeños: { cat: "top", add: 0.65, short: "jalapeños" },
  guacamole: { cat: "top", add: 1.15, short: "guac" },
  "seasoned rice": { cat: "top", add: 0.6, short: "rice" },
  "fiesta strips": { cat: "top", add: 0.5, short: "fiesta strips" },
  "potato bites": { cat: "top", add: 0.95, short: "potatoes", gluten: true },
  "black beans": { cat: "top", add: 0.45, short: "black beans" },
  "refried beans": { cat: "top", add: 0.65, short: "beans" },
  "purple cabbage": { cat: "top", add: 0.6, short: "cabbage" },
  "pico de gallo": { cat: "top", add: 0.8, short: "pico" },
  "Flamin' Hot Fritos": { cat: "top", add: 0.6, est: true, short: "hot Fritos" },
};
export const NAMES = Object.keys(INGREDIENTS);

/**
 * Ingredients the counter will swap one-for-one. A swap costs the difference between the two add prices, never
 * less than zero: beef to steak is 1.70 - 1.00 = +$0.70, and beef to beans is free.
 */
export const SWAP_GROUPS: string[][] = [
  ["seasoned beef", "grilled chicken", "steak", "crispy chicken strip", "refried beans", "black beans", "potato bites"],
  ["cheddar cheese", "three-cheese blend"],
];

export type MenuItem = { price: number; src: "A" | "B"; ing: string[] };

export const MENU: Record<string, MenuItem> = {
  "Crunchy Taco": { price: 2.19, src: "A", ing: ["crunchy taco shell", "seasoned beef", "lettuce", "cheddar cheese"] },
  "Crunchy Taco Supreme": { price: 3.29, src: "A", ing: ["crunchy taco shell", "seasoned beef", "lettuce", "cheddar cheese", "diced tomatoes", "reduced-fat sour cream"] },
  "Soft Taco": { price: 2.19, src: "A", ing: ["soft flour tortilla", "seasoned beef", "lettuce", "cheddar cheese"] },
  "Doritos Locos Taco": { price: 2.99, src: "A", ing: ["Doritos Locos shell", "seasoned beef", "lettuce", "cheddar cheese"] },
  "Spicy Potato Soft Taco": { price: 1.79, src: "A", ing: ["soft flour tortilla", "potato bites", "creamy chipotle sauce", "lettuce", "cheddar cheese"] },
  "Cheesy Roll Up": { price: 1.69, src: "A", ing: ["soft flour tortilla", "three-cheese blend"] },
  "Chicken Chipotle Melt": { price: 2.29, src: "B", ing: ["soft flour tortilla", "grilled chicken", "creamy chipotle sauce", "three-cheese blend"] },
  "Chalupa Supreme": { price: 5.49, src: "A", ing: ["chalupa shell", "seasoned beef", "reduced-fat sour cream", "lettuce", "three-cheese blend", "diced tomatoes"] },
  "Cheesy Gordita Crunch": { price: 5.99, src: "A", ing: ["gordita flatbread", "crunchy taco shell", "seasoned beef", "spicy ranch", "lettuce", "cheddar cheese", "three-cheese blend"] },
  "Bean Burrito": { price: 2.69, src: "A", ing: ["large flour tortilla", "refried beans", "cheddar cheese", "red sauce", "diced onions"] },
  "Cheesy Bean & Rice Burrito": { price: 1.99, src: "A", ing: ["large flour tortilla", "refried beans", "seasoned rice", "nacho cheese sauce", "creamy jalapeño sauce"] },
  "Beefy 5-Layer Burrito": { price: 4.99, src: "A", ing: ["large flour tortilla", "seasoned beef", "refried beans", "nacho cheese sauce", "cheddar cheese", "reduced-fat sour cream"] },
  "Burrito Supreme": { price: 5.99, src: "A", ing: ["large flour tortilla", "seasoned beef", "refried beans", "red sauce", "lettuce", "cheddar cheese", "diced onions", "diced tomatoes", "reduced-fat sour cream"] },
  "Grilled Cheese Burrito": { price: 5.99, src: "A", ing: ["large flour tortilla", "seasoned beef", "seasoned rice", "fiesta strips", "nacho cheese sauce", "reduced-fat sour cream", "creamy chipotle sauce", "three-cheese blend"] },
  "Chicken Quesadilla": { price: 6.59, src: "A", ing: ["large flour tortilla", "grilled chicken", "three-cheese blend", "creamy jalapeño sauce"] },
  "Steak Quesadilla": { price: 6.99, src: "A", ing: ["large flour tortilla", "steak", "three-cheese blend", "creamy jalapeño sauce"] },
  "Crunchwrap Supreme": { price: 6.59, src: "A", ing: ["large flour tortilla", "tostada shell", "seasoned beef", "nacho cheese sauce", "reduced-fat sour cream", "lettuce", "diced tomatoes"] },
  "Black Bean Crunchwrap": { price: 5.29, src: "B", ing: ["large flour tortilla", "tostada shell", "black beans", "nacho cheese sauce", "reduced-fat sour cream", "lettuce", "diced tomatoes"] },
  "Mexican Pizza": { price: 6.49, src: "A", ing: ["tostada shell", "refried beans", "seasoned beef", "red sauce", "three-cheese blend", "diced tomatoes"] },
  "Nachos BellGrande": { price: 6.99, src: "A", ing: ["tortilla chips", "nacho cheese sauce", "seasoned beef", "refried beans", "diced tomatoes", "reduced-fat sour cream"] },
  "Chips & Nacho Cheese": { price: 2.39, src: "B", ing: ["tortilla chips", "nacho cheese sauce"] },
  "Cantina Chicken Bowl": { price: 7.99, src: "B", ing: ["grilled chicken", "seasoned rice", "black beans", "guacamole", "pico de gallo", "purple cabbage", "avocado ranch", "lettuce"] },
  "Cheesy Fiesta Potatoes": { price: 2.59, src: "B", ing: ["potato bites", "nacho cheese sauce", "reduced-fat sour cream"] },
  "Black Beans & Rice": { price: 2.59, src: "B", ing: ["black beans", "seasoned rice"] },
};
export const MENU_NAMES = Object.keys(MENU);

export const PRICES_AS_OF = "December 2026";
