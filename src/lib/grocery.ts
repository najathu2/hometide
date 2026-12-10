import type { PlannedMeal, Recipe } from '@/db/types';

export const AISLE_EMOJI: Record<string, string> = {
  'Fruit & veg': '🥕', 'Meat & fish': '🍗', 'Dairy & eggs': '🧀', Bakery: '🍞', Pantry: '🥫', 'Spices & oils': '🧂', Frozen: '🧊', Drinks: '🥤', Household: '🧻', Other: '🛒',
};
export const AISLES = ['Fruit & veg', 'Meat & fish', 'Dairy & eggs', 'Bakery', 'Pantry', 'Spices & oils', 'Frozen', 'Drinks', 'Household', 'Other'] as const;

/** Words that point to an aisle. The first aisle with a match wins, so more specific words come first. */
const AISLE_WORDS: [string, string[]][] = [
  ['Pantry', ['chopped tomato', 'canned', 'tinned', 'tomato paste', 'tomato puree', 'passata', 'stock', 'broth', 'cooked rice', 'peanut butter', 'coconut milk']],
  ['Frozen', ['frozen', 'ice cream', 'ice']],
  ['Spices & oils', ['salt', 'black pepper', 'ground pepper', 'paprika', 'cumin', 'cinnamon', 'oregano', 'thyme', 'basil dried', 'chili flake', 'chilli flake', 'curry powder', 'turmeric', 'ginger powder', 'nutmeg', 'spice', 'seasoning', 'olive oil', 'oil', 'vinegar', 'soy sauce', 'stock cube', 'bouillon', 'vanilla', 'baking powder', 'baking soda', 'yeast', 'mustard', 'ketchup', 'mayonnaise', 'mayo', 'honey', 'syrup']],
  ['Dairy & eggs', ['milk', 'butter', 'cheese', 'cheddar', 'mozzarella', 'parmesan', 'feta', 'yogurt', 'yoghurt', 'cream', 'egg']],
  ['Meat & fish', ['chicken', 'beef', 'lamb', 'pork', 'turkey', 'mince', 'sausage', 'bacon', 'ham', 'steak', 'fish', 'salmon', 'tuna', 'cod', 'shrimp', 'prawn', 'meat']],
  ['Bakery', ['bread', 'baguette', 'bun', 'roll', 'tortilla', 'wrap', 'pita', 'naan', 'bagel', 'croissant']],
  ['Drinks', ['juice', 'water', 'coffee', 'tea', 'soda', 'wine', 'beer']],
  ['Household', ['paper towel', 'toilet paper', 'tissue', 'soap', 'detergent', 'dish', 'sponge', 'bin bag', 'trash bag', 'foil', 'cling film', 'cleaner', 'bleach', 'shampoo', 'toothpaste']],
  ['Fruit & veg', ['apple', 'banana', 'orange', 'lemon', 'lime', 'berry', 'grape', 'pear', 'peach', 'mango', 'melon', 'avocado', 'tomato', 'potato', 'onion', 'garlic', 'carrot', 'pepper', 'zucchini', 'courgette', 'cucumber', 'lettuce', 'salad', 'spinach', 'kale', 'cabbage', 'broccoli', 'cauliflower', 'mushroom', 'celery', 'leek', 'herb', 'parsley', 'cilantro', 'coriander', 'mint', 'basil', 'ginger', 'chili', 'chilli', 'bean sprout', 'green bean', 'pea', 'corn', 'squash', 'pumpkin', 'eggplant', 'aubergine', 'sweet potato', 'scallion', 'spring onion']],
  ['Pantry', ['rice', 'pasta', 'spaghetti', 'noodle', 'flour', 'sugar', 'oat', 'cereal', 'lentil', 'chickpea', 'bean', 'can', 'tin', 'canned', 'tomato paste', 'passata', 'sauce', 'stock', 'broth', 'nut', 'almond', 'peanut', 'seed', 'raisin', 'chocolate', 'cocoa', 'couscous', 'quinoa', 'jam', 'cracker', 'chips']],
];

/** Best guess at the aisle for an item. */
export function guessAisle(name: string): string {
  const n = ` ${itemKey(name)} `;
  for (const [aisle, words] of AISLE_WORDS) {
    if (words.some((w) => new RegExp(`[^a-z]${w}(e?s)?[^a-z]`).test(n))) return aisle;
  }
  return 'Other';
}

type Dim = 'mass' | 'volume' | 'count';
interface UnitDef { unit: string; dim: Dim; base: number }
const UNITS: Record<string, UnitDef> = {};
function unit(names: string[], u: UnitDef) { for (const n of names) UNITS[n] = u; }
unit(['g', 'gr', 'gram', 'grams'], { unit: 'g', dim: 'mass', base: 1 });
unit(['kg', 'kilo', 'kilos', 'kilogram', 'kilograms'], { unit: 'kg', dim: 'mass', base: 1000 });
unit(['oz', 'ounce', 'ounces'], { unit: 'oz', dim: 'mass', base: 28.35 });
unit(['lb', 'lbs', 'pound', 'pounds'], { unit: 'lb', dim: 'mass', base: 453.6 });
unit(['ml', 'milliliter', 'milliliters', 'millilitre', 'millilitres'], { unit: 'ml', dim: 'volume', base: 1 });
unit(['l', 'liter', 'liters', 'litre', 'litres'], { unit: 'l', dim: 'volume', base: 1000 });
unit(['tsp', 'teaspoon', 'teaspoons'], { unit: 'tsp', dim: 'volume', base: 5 });
unit(['tbsp', 'tbs', 'tablespoon', 'tablespoons'], { unit: 'tbsp', dim: 'volume', base: 15 });
unit(['cup', 'cups'], { unit: 'cup', dim: 'volume', base: 240 });
for (const c of ['can', 'clove', 'slice', 'bunch', 'pack', 'packet', 'jar', 'bag', 'bottle', 'box', 'head', 'handful', 'pinch', 'sprig', 'stick', 'fillet', 'piece']) {
  unit([c, c === 'bunch' || c === 'box' || c === 'pinch' ? `${c}es` : `${c}s`], { unit: c, dim: 'count', base: 1 });
}
unit(['pcs', 'pc'], { unit: '', dim: 'count', base: 1 });

const FRACTIONS: Record<string, number> = { '½': 0.5, '⅓': 1 / 3, '⅔': 2 / 3, '¼': 0.25, '¾': 0.75, '⅛': 0.125 };

export interface Parsed { qty: number | null; unit: string; dim: Dim | null; base: number; name: string }

/** "1 1/2 cups rice, rinsed" → 1.5 cup "rice". Lines without a number keep qty null ("Salt"). */
export function parseIngredient(line: string): Parsed {
  let s = line.trim().replace(/^[-•*]\s*/, '');
  for (const [f, v] of Object.entries(FRACTIONS)) s = s.replace(new RegExp(`(\\d)?\\s*${f}`), (_, d) => ` ${(d ? Number(d) : 0) + v} `);
  s = s.trim();
  let qty: number | null = null;
  const m = s.match(/^(\d+(?:[.,]\d+)?)(?:\s+(\d+)\/(\d+)|\/(\d+))?(?:\s*(?:-|–|to)\s*(\d+(?:[.,]\d+)?))?\s*/);
  if (m) {
    const whole = Number(m[1].replace(',', '.'));
    if (m[2]) qty = whole + Number(m[2]) / Number(m[3]);
    else if (m[4]) qty = whole / Number(m[4]);
    else qty = whole;
    if (m[5]) qty = Number(m[5].replace(',', '.'));
    s = s.slice(m[0].length);
  }
  let u: UnitDef | null = null;
  if (qty != null) {
    const w = s.match(/^([a-zA-Z]+)\.?(?:\s+of)?\b\s*/);
    const def = w ? UNITS[w[1].toLowerCase()] : undefined;
    if (w && def) { u = def; s = s.slice(w[0].length); }
  }
  const name = s.replace(/\(.*?\)/g, '').split(',')[0].replace(/^of\s+/i, '').replace(/\s+/g, ' ').trim();
  return { qty, unit: u?.unit ?? '', dim: qty == null ? null : (u?.dim ?? 'count'), base: u?.base ?? 1, name };
}

/** The same thing written differently merges: "Tomatoes" and "tomato". */
export function itemKey(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9À-ɏ ]/g, ' ').replace(/\s+/g, ' ').trim().split(' ').map((w) => {
    if (w.length <= 3 || /(ss|us|is)$/.test(w)) return w;
    if (w.endsWith('ies')) return `${w.slice(0, -3)}y`;
    if (w.endsWith('oes')) return w.slice(0, -2);
    if (/(ches|shes|xes)$/.test(w)) return w.slice(0, -2);
    if (w.endsWith('s')) return w.slice(0, -1);
    return w;
  }).join(' ').slice(0, 60);
}

const round = (n: number) => (n >= 10 ? Math.round(n) : Math.round(n * 100) / 100);
function nice(n: number): string {
  const r = round(n);
  const whole = Math.floor(r), frac = r - whole;
  const f = [[0.25, '¼'], [0.5, '½'], [0.75, '¾'], [1 / 3, '⅓'], [2 / 3, '⅔']].find(([v]) => Math.abs(frac - (v as number)) < 0.02);
  if (f && r < 10) return `${whole || ''}${f[1]}`;
  return String(r);
}
function plural(unitName: string, n: number): string {
  if (!unitName || ['g', 'kg', 'ml', 'l', 'oz', 'lb', 'tsp', 'tbsp'].includes(unitName) || n <= 1) return unitName;
  return /(ch|sh|x)$/.test(unitName) ? `${unitName}es` : `${unitName}s`;
}

export interface GroceryLine {
  key: string;
  name: string;
  amount: string;
  aisle: string;
  /** Recipe names this item is for. */
  from: string[];
}

/**
 * The shopping list for a set of planned meals: every recipe's ingredients, scaled to the servings planned,
 * with the same item merged into one line ("2 onions" + "1 onion" → "3 onions").
 */
export function buildGroceries(meals: PlannedMeal[], recipes: Recipe[], aisleOverrides: Record<string, string> = {}): GroceryLine[] {
  const byId = new Map(recipes.map((r) => [r.id, r]));
  const lines = new Map<string, { name: string; from: Set<string>; mass: number; volume: number; volUnits: Set<string>; massUnits: Set<string>; counts: Map<string, number>; plain: boolean }>();
  for (const meal of meals) {
    const r = meal.recipeId ? byId.get(meal.recipeId) : undefined;
    if (!r) continue;
    const scale = r.servings > 0 && meal.servings > 0 ? meal.servings / r.servings : 1;
    for (const raw of r.ingredients.split('\n')) {
      if (!raw.trim()) continue;
      const p = parseIngredient(raw);
      if (!p.name) continue;
      const key = itemKey(p.name);
      let l = lines.get(key);
      if (!l) { l = { name: p.name, from: new Set(), mass: 0, volume: 0, volUnits: new Set(), massUnits: new Set(), counts: new Map(), plain: false }; lines.set(key, l); }
      l.from.add(r.name);
      if (p.qty == null) { l.plain = true; continue; }
      const q = p.qty * scale;
      if (p.dim === 'mass') { l.mass += q * p.base; l.massUnits.add(p.unit); }
      else if (p.dim === 'volume') { l.volume += q * p.base; l.volUnits.add(p.unit); }
      else l.counts.set(p.unit, (l.counts.get(p.unit) ?? 0) + q);
    }
  }
  const out: GroceryLine[] = [];
  for (const [key, l] of lines) {
    const parts: string[] = [];
    if (l.mass) {
      const only = l.massUnits.size === 1 ? [...l.massUnits][0] : null;
      if (only && only !== 'g' && only !== 'kg') parts.push(`${nice(l.mass / UNITS[only].base)} ${only}`);
      else parts.push(l.mass >= 1000 ? `${nice(l.mass / 1000)} kg` : `${round(l.mass)} g`);
    }
    if (l.volume) {
      const only = l.volUnits.size === 1 ? [...l.volUnits][0] : null;
      if (only && only !== 'ml' && only !== 'l') { const n = l.volume / UNITS[only].base; parts.push(`${nice(n)} ${plural(only, n)}`); }
      else parts.push(l.volume >= 1000 ? `${nice(l.volume / 1000)} l` : `${round(l.volume)} ml`);
    }
    for (const [u, n] of l.counts) parts.push(u ? `${nice(n)} ${plural(u, n)}` : nice(n));
    out.push({ key, name: l.name.charAt(0).toUpperCase() + l.name.slice(1), amount: parts.join(' + '), aisle: aisleOverrides[key] ?? guessAisle(l.name), from: [...l.from] });
  }
  return out.sort((a, b) => a.name.localeCompare(b.name));
}

/** "2 milk" or "milk" typed into the quick-add box → name and amount. */
export function quickItem(text: string): { name: string; amount: string } {
  const p = parseIngredient(text);
  if (p.qty == null || !p.name) return { name: text.trim(), amount: '' };
  return { name: p.name.charAt(0).toUpperCase() + p.name.slice(1), amount: `${nice(p.qty)}${p.unit ? ` ${plural(p.unit, p.qty)}` : ''}` };
}
