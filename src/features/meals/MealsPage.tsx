import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Copy, Plus, ShoppingBasket } from 'lucide-react';
import { useDb, usePath } from '@/app/DbProvider';
import { useMeals, useRecipes, useSettings } from '@/hooks/useData';
import { useWeek } from '@/hooks/useWeek';
import { PageHeader } from '@/components/ui/Controls';
import { SLOT_LABEL, WeekNav } from '@/components/ui/Home';
import { ConfirmSheet } from '@/components/ui/Sheet';
import { addDays, niceDate, todayStr, weekDays } from '@/lib/format';
import { uid } from '@/db/schema';
import type { MealSlot, PlannedMeal } from '@/db/types';
import { MealSheet } from './MealSheet';
import { toast } from '@/app/toastStore';

export function PlanTabs({ active }: { active: 'plan' | 'recipes' }) {
  const path = usePath();
  const tab = (on: boolean) => `rounded-full px-4 py-2 text-sm font-medium ${on ? 'bg-primary text-on-primary' : 'text-muted hover:text-ink'}`;
  return (
    <nav aria-label="Meals" className="no-print mb-5 inline-flex gap-1 rounded-full border border-line bg-surface p-1">
      <Link to={path('meals')} className={tab(active === 'plan')} aria-current={active === 'plan' ? 'page' : undefined}>Week plan</Link>
      <Link to={path('recipes')} className={tab(active === 'recipes')} aria-current={active === 'recipes' ? 'page' : undefined}>Recipes</Link>
    </nav>
  );
}

export function MealsPage() {
  const db = useDb();
  const path = usePath();
  const s = useSettings();
  const { start, end } = useWeek();
  const meals = useMeals(start, end);
  const lastWeek = useMeals(addDays(start, -7), addDays(start, -1));
  const recipes = useRecipes() ?? [];
  const [editing, setEditing] = useState<{ meal: PlannedMeal; isNew: boolean } | null>(null);
  const [copyAsk, setCopyAsk] = useState(false);
  const today = todayStr();

  if (!meals) return null;
  const name = (m: PlannedMeal) => recipes.find((r) => r.id === m.recipeId)?.name ?? (m.text || 'Recipe removed');
  const add = (date: string, slot: MealSlot) => setEditing({ meal: { id: uid(), date, slot, recipeId: null, text: '', servings: 0, createdAt: Date.now() }, isNew: true });

  async function copyLastWeek() {
    setCopyAsk(false);
    const src = lastWeek ?? [];
    await db.meals.bulkPut(src.map((m) => ({ ...m, id: uid(), date: addDays(m.date, 7), createdAt: Date.now() })));
    toast(`Copied ${src.length} meals from last week`);
  }

  return (
    <div>
      <PageHeader eyebrow="🍽️ Meals" title="Meal plan" tone="text-meal">
        <WeekNav />
      </PageHeader>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <PlanTabs active="plan" />
        <div className="no-print mb-5 flex flex-wrap gap-2">
          {(lastWeek?.length ?? 0) > 0 && <button type="button" className="btn-ghost px-3 text-sm" onClick={() => (meals.length ? setCopyAsk(true) : void copyLastWeek())}><Copy size={16} aria-hidden /> Copy last week</button>}
          <Link to={path('groceries')} className="btn-soft px-4 text-sm"><ShoppingBasket size={16} aria-hidden /> Grocery list</Link>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {weekDays(start).map((d) => {
          const isToday = d === today;
          return (
            <section key={d} className={`card p-4 sm:p-4 ${isToday ? 'border-meal/50 ring-1 ring-meal/30' : ''}`} aria-label={niceDate(d, { weekday: 'long', month: 'long', day: 'numeric' })}>
              <h2 className="mb-2 flex items-baseline gap-2 text-xl">
                {niceDate(d, { weekday: 'long' })}
                <span className="font-sans text-sm font-normal text-muted">{niceDate(d, { month: 'short', day: 'numeric' })}</span>
                {isToday && <span className="ml-auto rounded-full bg-meal px-2 py-0.5 font-sans text-xs font-semibold text-surface">Today</span>}
              </h2>
              <ul className="space-y-1">
                {s.slots.map((slot) => {
                  const here = meals.filter((m) => m.date === d && m.slot === slot);
                  return (
                    <li key={slot} className="flex items-start gap-2 border-t border-line pt-1.5 first:border-0 first:pt-0">
                      <span className="mt-2.5 w-[72px] shrink-0 text-[11px] font-semibold uppercase tracking-wider text-muted">{SLOT_LABEL[slot]}</span>
                      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5 py-1">
                        {here.map((m) => (
                          <button key={m.id} type="button" onClick={() => setEditing({ meal: m, isNew: false })}
                            className={`min-h-[36px] max-w-full truncate rounded-xl px-3 text-left text-sm ${m.recipeId ? 'bg-meal-soft font-medium' : 'border border-dashed border-line italic text-muted'}`}>
                            {name(m)}{m.recipeId && recipes.find((r) => r.id === m.recipeId)?.servings !== m.servings && m.servings ? <span className="font-normal text-muted"> ×{m.servings}</span> : null}
                          </button>
                        ))}
                        <button type="button" onClick={() => add(d, slot)} aria-label={`Add ${SLOT_LABEL[slot].toLowerCase()} on ${niceDate(d, { weekday: 'long' })}`}
                          className="grid min-h-[36px] min-w-[36px] place-items-center rounded-xl text-muted hover:bg-meal-soft hover:text-meal">
                          <Plus size={18} aria-hidden />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
      <p className="mt-4 text-sm text-muted">Meals from your recipes go on the grocery list for the week. Notes (like "Leftovers") don't.</p>

      {editing && <MealSheet meal={editing.meal} isNew={editing.isNew} onClose={() => setEditing(null)} />}
      <ConfirmSheet open={copyAsk} onClose={() => setCopyAsk(false)} title="Copy last week's meals?" confirmLabel="Copy" onConfirm={() => void copyLastWeek()}>
        <p>This adds last week's {lastWeek?.length} meals to this week, next to what you've already planned.</p>
      </ConfirmSheet>
    </div>
  );
}
