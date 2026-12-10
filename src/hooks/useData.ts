import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useDb } from '@/app/DbProvider';
import { defaultSettings } from '@/db/seed/defaults';
import type { Chore, ChoreDone, DateStr, GroceryCheck, GroceryItem, PlannedMeal, Recipe, Settings } from '@/db/types';

export function useSettings(): Settings {
  const db = useDb();
  const s = useLiveQuery(() => db.settings.get('home'), [db]);
  // Same object until the row changes, so effects that depend on it don't re-run on every render.
  return useMemo(() => (s ? { ...defaultSettings(), ...s } : defaultSettings()), [s]);
}
export const useRecipes = (): Recipe[] | undefined => {
  const db = useDb();
  return useLiveQuery(() => db.recipes.toArray().then((a) => a.sort((x, y) => x.name.localeCompare(y.name))), [db]);
};
/** Meals planned from `from` to `to`, both included. */
export const useMeals = (from: DateStr, to: DateStr): PlannedMeal[] | undefined => {
  const db = useDb();
  return useLiveQuery(() => db.meals.where('date').between(from, to, true, true).toArray()
    .then((a) => a.sort((x, y) => x.date.localeCompare(y.date) || x.createdAt - y.createdAt)), [db, from, to]);
};
export const useGroceryItems = (week: DateStr): GroceryItem[] | undefined => {
  const db = useDb();
  return useLiveQuery(() => db.groceryItems.where('week').equals(week).toArray().then((a) => a.sort((x, y) => x.createdAt - y.createdAt)), [db, week]);
};
export const useGroceryChecks = (week: DateStr): GroceryCheck[] | undefined => {
  const db = useDb();
  return useLiveQuery(() => db.groceryChecks.where('week').equals(week).toArray(), [db, week]);
};
export const useChores = (): Chore[] | undefined => {
  const db = useDb();
  return useLiveQuery(() => db.chores.toArray().then((a) => a.sort((x, y) => x.room.localeCompare(y.room) || x.createdAt - y.createdAt)), [db]);
};
export const useDone = (from: DateStr, to: DateStr): ChoreDone[] | undefined => {
  const db = useDb();
  return useLiveQuery(() => db.choreDone.where('date').between(from, to, true, true).toArray(), [db, from, to]);
};
