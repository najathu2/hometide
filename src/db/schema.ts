import Dexie, { type Table } from 'dexie';
import type { Chore, ChoreDone, GroceryCheck, GroceryItem, PlannedMeal, Recipe, Settings } from './types';
import { outboxMiddleware } from '@/sync/outbox';

export interface OutboxEntry { key: string; tbl: string; id: string; at: number }
export interface SyncMeta { key: string; value: unknown }

export class HomeDB extends Dexie {
  settings!: Table<Settings, string>;
  recipes!: Table<Recipe, string>;
  meals!: Table<PlannedMeal, string>;
  groceryItems!: Table<GroceryItem, string>;
  groceryChecks!: Table<GroceryCheck, string>;
  chores!: Table<Chore, string>;
  choreDone!: Table<ChoreDone, string>;
  outbox!: Table<OutboxEntry, string>;
  syncMeta!: Table<SyncMeta, string>;

  constructor(name: string, sync: boolean) {
    super(name);
    this.version(1).stores({
      settings: 'id',
      recipes: 'id, name',
      meals: 'id, date',
      groceryItems: 'id, week',
      groceryChecks: 'id, week',
      chores: 'id, room',
      choreDone: 'id, date, choreId',
      outbox: 'key',
      syncMeta: 'key',
    });
    if (sync) this.use(outboxMiddleware());
  }
}
/** Kept so shared modules read the same. */
export type VowDB = HomeDB;

export const DEMO_DB_NAME = 'hometide-demo';
export const createDb = (name: string, opts: { sync: boolean }) => new HomeDB(name, opts.sync);
export const uid = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`);
