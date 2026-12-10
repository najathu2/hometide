import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useDb } from '@/app/DbProvider';
import { Sheet } from '@/components/ui/Sheet';
import { Field, Segmented, SheetFooter } from '@/components/ui/Controls';
import { SLOT_LABEL } from '@/components/ui/Home';
import { useRecipes, useSettings } from '@/hooks/useData';
import { niceDate } from '@/lib/format';
import type { PlannedMeal } from '@/db/types';
import { toast } from '@/app/toastStore';

/** Add or change one meal in the plan: a recipe from the box, or a few words ("Leftovers"). */
export function MealSheet({ meal, isNew, onClose }: { meal: PlannedMeal; isNew: boolean; onClose: () => void }) {
  const db = useDb();
  const s = useSettings();
  const recipes = useRecipes() ?? [];
  const [m, setM] = useState(meal);
  const [mode, setMode] = useState<'recipe' | 'text'>(meal.recipeId || !meal.text ? 'recipe' : 'text');
  const [q, setQ] = useState('');
  const list = useMemo(() => recipes.filter((r) => !q || `${r.name} ${r.tags.join(' ')}`.toLowerCase().includes(q.toLowerCase())), [recipes, q]);
  const chosen = recipes.find((r) => r.id === m.recipeId);
  const valid = mode === 'recipe' ? !!chosen : !!m.text.trim();

  async function save() {
    if (!valid) return;
    await db.meals.put(mode === 'recipe' ? { ...m, text: '', servings: m.servings || chosen!.servings } : { ...m, recipeId: null, text: m.text.trim(), servings: 0 });
    onClose();
  }
  async function remove() {
    await db.meals.delete(m.id);
    onClose();
    toast('Removed from the plan', { label: 'Undo', run: () => void db.meals.put(meal) });
  }

  return (
    <Sheet open onClose={onClose} title={isNew ? 'Plan a meal' : 'Change meal'} onSubmit={save}
      footer={<SheetFooter onCancel={onClose} onDelete={isNew ? undefined : remove} deleteLabel="Remove" disabled={!valid} />}>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Day">{(id) => <input id={id} type="date" className="input" value={m.date} onChange={(e) => e.target.value && setM({ ...m, date: e.target.value })} />}</Field>
        <Field label="Meal">{(id) => (
          <select id={id} className="input" value={m.slot} onChange={(e) => setM({ ...m, slot: e.target.value as PlannedMeal['slot'] })}>
            {(['breakfast', 'lunch', 'dinner', 'snack'] as const).filter((x) => s.slots.includes(x) || x === m.slot).map((x) => <option key={x} value={x}>{SLOT_LABEL[x]}</option>)}
          </select>
        )}</Field>
      </div>
      <p className="mb-3 text-sm text-muted">{niceDate(m.date, { weekday: 'long', month: 'long', day: 'numeric' })}</p>
      <div className="mb-4"><Segmented label="What" value={mode} onChange={setMode} options={[{ value: 'recipe', label: 'A recipe' }, { value: 'text', label: 'Just a note' }]} /></div>
      {mode === 'text' ? (
        <Field label="What's for this meal" hint="Not on the grocery list. Good for leftovers, eating out or a quick idea.">
          {(id) => <input id={id} className="input" autoFocus value={m.text} onChange={(e) => setM({ ...m, text: e.target.value })} placeholder="Leftovers, Pizza night…" />}
        </Field>
      ) : recipes.length === 0 ? (
        <p className="rounded-2xl bg-soft p-4 text-sm">Your recipe box is empty. Add a recipe on the Recipes page, or use "Just a note" for now.</p>
      ) : (
        <>
          <label className="relative mb-2 block">
            <span className="sr-only">Search recipes</span>
            <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
            <input className="input pl-10" placeholder="Search recipes" value={q} onChange={(e) => setQ(e.target.value)} />
          </label>
          <ul role="listbox" aria-label="Recipes" className="max-h-60 divide-y divide-line overflow-y-auto rounded-xl border border-line">
            {list.map((r) => (
              <li key={r.id}>
                <button type="button" role="option" aria-selected={r.id === m.recipeId} onClick={() => setM({ ...m, recipeId: r.id, servings: r.servings })}
                  className={`flex min-h-tap w-full items-center gap-3 px-3 py-2 text-left ${r.id === m.recipeId ? 'bg-soft font-medium text-primary' : 'hover:bg-soft/60'}`}>
                  <span className="flex-1">{r.name}</span><span className="text-xs text-muted">{r.minutes ? `${r.minutes} min` : ''}</span>
                </button>
              </li>
            ))}
            {!list.length && <li className="p-3 text-sm text-muted">No recipe matches.</li>}
          </ul>
          {chosen && (
            <div className="mt-4 grid grid-cols-2 gap-3">
              <Field label="Servings" hint={`Recipe makes ${chosen.servings}. The list scales to match.`}>
                {(id) => <input id={id} className="input" inputMode="numeric" value={m.servings || ''} onChange={(e) => setM({ ...m, servings: Math.min(99, Number(e.target.value.replace(/\D/g, '')) || 0) })} />}
              </Field>
            </div>
          )}
        </>
      )}
    </Sheet>
  );
}
