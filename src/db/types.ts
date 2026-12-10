/** Calendar dates are 'YYYY-MM-DD' strings (no time zone surprises). */
export type DateStr = string;

export type MealSlot = 'breakfast' | 'lunch' | 'dinner' | 'snack';
export const ALL_SLOTS: MealSlot[] = ['breakfast', 'lunch', 'dinner', 'snack'];

export interface Settings {
  id: 'home';
  household: string;
  /** Names of the people in the home, for the chore chart. */
  people: string[];
  /** 1 = weeks start on Monday, 0 = Sunday. */
  weekStart: 0 | 1;
  /** Which meals show in the weekly plan. */
  slots: MealSlot[];
  /** Ingredient name → aisle, when someone moved an item to another aisle. */
  aisleOverrides: Record<string, string>;
  onboarded: boolean;
}

export interface Recipe {
  id: string;
  name: string;
  servings: number;
  minutes: number;
  /** One ingredient per line, e.g. "2 cups rice". */
  ingredients: string;
  steps: string;
  tags: string[];
  link: string;
  createdAt: number;
}

export interface PlannedMeal {
  id: string;
  date: DateStr;
  slot: MealSlot;
  recipeId: string | null;
  /** Free text when there is no recipe ("Leftovers", "Pizza night"). */
  text: string;
  servings: number;
  createdAt: number;
}

/** Something added to the grocery list by hand, for one week. */
export interface GroceryItem {
  id: string;
  week: DateStr;
  name: string;
  amount: string;
  aisle: string;
  checked: boolean;
  createdAt: number;
}

/** Ticks on the items that come from the meal plan. id is "week|item key". */
export interface GroceryCheck {
  id: string;
  week: DateStr;
  checked: boolean;
}

export type Freq = 'daily' | 'weekly' | 'monthly';

export interface Chore {
  id: string;
  title: string;
  room: string;
  freq: Freq;
  /** For weekly tasks: 0 = Sunday … 6 = Saturday. */
  weekday: number;
  /** For monthly tasks: 1–31 (the last day of a short month counts). */
  monthDay: number;
  minutes: number;
  /** Person's name, or '' for anyone. */
  who: string;
  createdAt: number;
}

/** A chore ticked off on a date. id is "choreId|date". */
export interface ChoreDone {
  id: string;
  choreId: string;
  date: DateStr;
  by: string;
  at: number;
}

export const SYNCED_TABLES = ['settings', 'recipes', 'meals', 'groceryItems', 'groceryChecks', 'chores', 'choreDone'] as const;
export type SyncedTable = (typeof SYNCED_TABLES)[number];
