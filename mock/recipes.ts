import type { MenuItem, Ingredient, Recipe, IngredientPriceSeries } from "@/lib/types";
import { mulberry32 } from "./random";

/**
 * Deterministic demo recipes + ingredient price history for the Food Cost Engine.
 * A production build stores these in PostgreSQL (recipes, recipe_items, ingredient_price_history)
 * and computes unit costs from live purchase prices server-side.
 */

export function buildRecipes(menu: MenuItem[], ingredients: Ingredient[]): Recipe[] {
  if (!ingredients.length) return [];
  const r = mulberry32(2026);
  const byId = new Map(ingredients.map((i) => [i.id, i]));
  const pick = (id: string) => byId.get(id);

  // Realistic kitchen bases — oil + onion + ginger-garlic go into almost every dish,
  // plus a category anchor (chicken / rice / flour / dairy).
  const bases = ["ing_7", "ing_5", "ing_12"]; // cooking oil, onions, ginger-garlic paste
  const anchors = ["ing_1", "ing_2", "ing_3", "ing_4", "ing_10"]; // chicken, rice, flour, tomatoes, cheese

  return menu.map((item) => {
    const anchor = anchors[(item.name.length * 7 + item.id.length * 3) % anchors.length]!;
    const chosen = [...new Set([anchor, ...bases])].map((id) => pick(id)).filter((x): x is Ingredient => !!x);
    const count = chosen.length;

    // Distribute ~85% of the menu item's cost across ingredients by weight.
    const weights = chosen.map((_, i) => (i === 0 ? 1.4 : 0.5 + r() * 0.7));
    const weightSum = weights.reduce((a, b) => a + b, 0);
    const budget = item.cost * 0.85;

    return {
      itemId: item.id,
      packagingCost: Math.round((item.cost * 0.15 + r() * 8) * 10) / 10,
      ingredients: chosen.map((ing, i) => ({
        id: `ri_${item.id}_${i + 1}`,
        ingredientId: ing.id,
        name: ing.name,
        unit: ing.unit,
        qty: Math.round(((budget * weights[i]!) / weightSum / ing.purchasePrice) * 1000) / 1000,
      })),
    };
  });
}

export function buildPriceHistory(ingredients: Ingredient[]): IngredientPriceSeries[] {
  const rising = new Set(["ing_1", "ing_7", "ing_10"]); // chicken, oil, cheese
  const moderate = new Set(["ing_2", "ing_3", "ing_12"]); // rice, flour, ginger-garlic

  return ingredients.map((ing, i) => {
    const r = mulberry32(i * 7 + 3);
    const days = [21, 18, 15, 12, 9, 6, 3, 0];
    const base = ing.purchasePrice * (0.86 + r() * 0.08);
    const target = ing.purchasePrice;

    let prices: number[];
    if (rising.has(ing.id)) {
      // steady climb with a small bump at the end to trigger the cost alert
      prices = days.map((d) => Math.round((base + ((target - base) * (1 - d / 21))) * (d === 3 ? 1.04 : 1) * 100) / 100);
    } else if (moderate.has(ing.id)) {
      prices = days.map((d) => Math.round((base + ((target - base) * (1 - d / 21)) * 0.6) * 100) / 100);
    } else {
      let p = base;
      prices = days.map((_, idx) => {
        p = p * (0.97 + r() * 0.06);
        const drift = (target - base) * (idx / (days.length - 1)) * 0.4;
        return Math.round((p + drift) * 100) / 100;
      });
      prices[days.length - 1] = ing.purchasePrice;
    }

    return {
      ingredientId: ing.id,
      points: days.map((d, idx) => ({
        at: new Date(Date.now() - d * 86_400_000).toISOString(),
        price: prices[idx]!,
      })),
    };
  });
}