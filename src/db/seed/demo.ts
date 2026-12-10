import type { HomeDB } from '../schema';
import type { ChoreDone, GroceryItem, PlannedMeal, Settings } from '../types';
import { starterChores, starterRecipes } from './defaults';
import { addDays, todayStr, weekDays, weekOf } from '@/lib/format';
import { isDue } from '@/lib/chores';

/** A lived-in week: recipes, a planned week of meals, a few extras on the list, and some chores already done. */
export async function seedDemo(db: HomeDB): Promise<void> {
  if (await db.settings.get('home')) return;
  const today = todayStr();
  const settings: Settings = {
    id: 'home', household: 'The Parker home', people: ['Sam', 'Alex', 'Mia'], weekStart: 1, slots: ['breakfast', 'lunch', 'dinner'], aisleOverrides: {}, onboarded: true,
  };
  const recipes = starterRecipes();
  const chores = starterChores().map((c, i) => ({ ...c, who: settings.people[i % 3] }));
  const r = (name: string) => recipes.find((x) => x.name.startsWith(name))!;
  const week = weekOf(today, 1);
  const plan: [number, PlannedMeal['slot'], string | null, string][] = [
    [0, 'breakfast', 'Overnight', ''], [0, 'dinner', 'Chicken', ''], [1, 'lunch', 'Lentil', ''], [1, 'dinner', 'Pasta', ''],
    [2, 'breakfast', 'Overnight', ''], [2, 'dinner', 'Baked salmon', ''], [3, 'lunch', 'Lentil', ''], [3, 'dinner', null, 'Leftovers'],
    [4, 'lunch', 'Egg fried', ''], [4, 'dinner', null, 'Pizza night'], [5, 'breakfast', 'Overnight', ''], [5, 'dinner', 'Chicken', ''],
    [6, 'lunch', 'Egg fried', ''], [6, 'dinner', 'Pasta', ''],
  ];
  const days = weekDays(week);
  const meals: PlannedMeal[] = plan.map(([d, slot, rec, text], i) => ({
    id: `demo-m${i}`, date: days[d], slot, recipeId: rec ? r(rec).id : null, text, servings: rec ? r(rec).servings : 0, createdAt: i,
  }));
  const extras: GroceryItem[] = [['Coffee', '1 bag', 'Drinks'], ['Bread', '1 loaf', 'Bakery'], ['Dish soap', '', 'Household'], ['Bananas', '6', 'Fruit & veg']]
    .map(([name, amount, aisle], i) => ({ id: `demo-g${i}`, week, name, amount, aisle, checked: i === 0, createdAt: i }));
  const done: ChoreDone[] = [];
  for (let back = 1; back <= 6; back++) {
    const d = addDays(today, -back);
    chores.filter((c) => isDue(c, d) && (back + c.minutes) % 4 !== 0).forEach((c) => done.push({ id: `${c.id}|${d}`, choreId: c.id, date: d, by: c.who, at: 0 }));
  }
  chores.filter((c) => isDue(c, today)).slice(0, 1).forEach((c) => done.push({ id: `${c.id}|${today}`, choreId: c.id, date: today, by: c.who, at: 0 }));

  await db.transaction('rw', [db.settings, db.recipes, db.meals, db.groceryItems, db.chores, db.choreDone], async () => {
    await db.recipes.bulkPut(recipes);
    await db.meals.bulkPut(meals);
    await db.groceryItems.bulkPut(extras);
    await db.chores.bulkPut(chores);
    await db.choreDone.bulkPut(done);
    await db.settings.put(settings);
  });
}
