import type { HomeDB } from '../schema';
import { uid } from '../schema';
import type { Chore, Recipe, Settings } from '../types';

export function defaultSettings(): Settings {
  return { id: 'home', household: '', people: [], weekStart: 1, slots: ['breakfast', 'lunch', 'dinner'], aisleOverrides: {}, onboarded: false };
}

type ChoreSeed = [title: string, room: string, freq: Chore['freq'], day: number, minutes: number];
/** A simple starting routine: a few minutes a day, one room focus a day of the week, a monthly deep clean. */
export const STARTER_CHORES: ChoreSeed[] = [
  ['Wash up and wipe the counters', 'Kitchen', 'daily', 0, 10],
  ['Quick tidy of the living room', 'Living room', 'daily', 0, 5],
  ['Make the beds', 'Bedroom', 'daily', 0, 3],
  ['Run a load of laundry', 'Laundry', 'weekly', 1, 10],
  ['Clean the bathroom sink and mirror', 'Bathroom', 'weekly', 2, 10],
  ['Vacuum the floors', 'Whole home', 'weekly', 3, 20],
  ['Change the bed sheets', 'Bedroom', 'weekly', 4, 15],
  ['Take out the trash and recycling', 'Kitchen', 'weekly', 5, 5],
  ['Clean the toilet and shower', 'Bathroom', 'weekly', 6, 20],
  ['Mop the floors', 'Whole home', 'weekly', 0, 20],
  ['Clean out the fridge', 'Kitchen', 'monthly', 1, 20],
  ['Dust shelves and skirting boards', 'Living room', 'monthly', 10, 25],
  ['Wash the shower curtain and bath mats', 'Bathroom', 'monthly', 15, 10],
  ['Wipe the oven and microwave', 'Kitchen', 'monthly', 20, 20],
  ['Shake out the doormat and sweep the entry', 'Entry', 'monthly', 25, 10],
];

export const starterChores = (): Chore[] => STARTER_CHORES.map(([title, room, freq, day, minutes], i) => ({
  id: uid(), title, room, freq, weekday: freq === 'weekly' ? day : 1, monthDay: freq === 'monthly' ? day : 1, minutes, who: '', createdAt: Date.now() + i,
}));

type RecipeSeed = [name: string, servings: number, minutes: number, tags: string[], ingredients: string[], steps: string[]];
/** A few everyday dishes written for this app, so the plan and the shopping list have something to show on day one. */
export const STARTER_RECIPES: RecipeSeed[] = [
  ['Overnight oats', 2, 5, ['breakfast'], ['1 cup rolled oats', '1 cup milk', '½ cup yogurt', '1 tbsp honey', '1 cup berries'],
    ['Stir the oats, milk, yogurt and honey together in a jar.', 'Cover and leave in the fridge overnight.', 'Top with berries in the morning.']],
  ['Chicken and rice traybake', 4, 45, ['dinner', 'one pan'], ['600 g chicken thighs', '1 cup rice', '2 cups chicken stock', '1 onion', '2 peppers', '2 tbsp olive oil', '1 tsp paprika', 'Salt'],
    ['Heat the oven to 200°C / 400°F.', 'Slice the onion and peppers into a baking dish with the rice and stock.', 'Rub the chicken with oil, paprika and salt and lay it on top.', 'Cover with foil and bake 30 minutes, then uncover and bake 10 more.']],
  ['Lentil soup', 4, 35, ['lunch', 'vegetarian'], ['1 cup red lentils', '1 onion', '2 carrots', '2 cloves garlic', '1 can chopped tomatoes', '1 l vegetable stock', '1 tsp cumin', '1 tbsp olive oil', 'Salt'],
    ['Soften the chopped onion, carrot and garlic in the oil.', 'Add the cumin, lentils, tomatoes and stock.', 'Simmer 25 minutes, then blend if you like it smooth. Season to taste.']],
  ['Pasta with tomato and spinach', 4, 20, ['dinner', 'quick'], ['400 g pasta', '1 can chopped tomatoes', '2 cloves garlic', '2 handfuls spinach', '1 tbsp olive oil', '50 g parmesan'],
    ['Cook the pasta.', 'Warm the garlic in the oil, add the tomatoes and simmer 10 minutes.', 'Stir in the spinach until it wilts, toss with the pasta and top with parmesan.']],
  ['Egg fried rice', 2, 15, ['lunch', 'quick'], ['2 cups cooked rice', '3 eggs', '1 cup frozen peas', '2 spring onions', '2 tbsp soy sauce', '1 tbsp oil'],
    ['Scramble the eggs in the hot oil and set them aside.', 'Fry the rice and peas for 5 minutes.', 'Add the eggs, soy sauce and sliced spring onions.']],
  ['Baked salmon with potatoes', 4, 40, ['dinner'], ['4 salmon fillets', '800 g potatoes', '1 lemon', '2 tbsp olive oil', '1 bunch green beans', 'Salt and pepper'],
    ['Roast the halved potatoes with oil and salt at 200°C / 400°F for 20 minutes.', 'Add the salmon and beans to the tray with lemon slices.', 'Roast 12–15 minutes more.']],
];

export const starterRecipes = (): Recipe[] => STARTER_RECIPES.map(([name, servings, minutes, tags, ing, steps], i) => ({
  id: uid(), name, servings, minutes, tags, ingredients: ing.join('\n'), steps: steps.join('\n'), link: '', createdAt: Date.now() + i,
}));

/** First run of a new home: settings plus the starters the person chose. Safe to call twice. */
export async function seedHome(db: HomeDB, s: Settings, opts: { chores: boolean; recipes: boolean }): Promise<void> {
  await db.transaction('rw', [db.settings, db.chores, db.recipes], async () => {
    if (opts.chores && (await db.chores.count()) === 0) await db.chores.bulkPut(starterChores());
    if (opts.recipes && (await db.recipes.count()) === 0) await db.recipes.bulkPut(starterRecipes());
    await db.settings.put({ ...s, onboarded: true });
  });
}
