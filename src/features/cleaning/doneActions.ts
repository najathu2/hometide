import type { HomeDB } from '@/db/schema';
import type { Chore, DateStr } from '@/db/types';
import { doneId } from '@/lib/chores';

export async function toggleDone(db: HomeDB, c: Chore, date: DateStr, isDone: boolean): Promise<void> {
  const id = doneId(c.id, date);
  if (isDone) await db.choreDone.delete(id);
  else await db.choreDone.put({ id, choreId: c.id, date, by: c.who, at: Date.now() });
}
