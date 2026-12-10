import { useMemo, useState } from 'react';
import { CalendarPlus, Clock, ExternalLink, Pencil, Plus, Search, Users } from 'lucide-react';
import { useDb } from '@/app/DbProvider';
import { useRecipes } from '@/hooks/useData';
import { Empty, Field, PageHeader, SheetFooter } from '@/components/ui/Controls';
import { ConfirmSheet, Sheet } from '@/components/ui/Sheet';
import { uid } from '@/db/schema';
import type { PlannedMeal, Recipe } from '@/db/types';
import { todayStr } from '@/lib/format';
import { parseIngredient } from '@/lib/grocery';
import { toast } from '@/app/toastStore';
import { PlanTabs } from '@/features/meals/MealsPage';
import { MealSheet } from '@/features/meals/MealSheet';

const blankRecipe = (): Recipe => ({ id: uid(), name: '', servings: 4, minutes: 0, ingredients: '', steps: '', tags: [], link: '', createdAt: Date.now() });
/** Only plain web links open from a recipe. */
const safeLink = (s: string) => (/^https?:\/\//i.test(s.trim()) ? s.trim() : '');

export function RecipesPage() {
  const recipes = useRecipes();
  const [q, setQ] = useState('');
  const [tag, setTag] = useState('');
  const [viewing, setViewing] = useState<Recipe | null>(null);
  const [editing, setEditing] = useState<Recipe | null>(null);
  const tags = useMemo(() => [...new Set((recipes ?? []).flatMap((r) => r.tags))].sort(), [recipes]);
  const list = useMemo(() => (recipes ?? []).filter((r) => (!tag || r.tags.includes(tag)) &&
    (!q || `${r.name} ${r.tags.join(' ')} ${r.ingredients}`.toLowerCase().includes(q.toLowerCase()))), [recipes, q, tag]);
  if (!recipes) return null;
  const current = viewing && recipes.find((r) => r.id === viewing.id);

  return (
    <div>
      <PageHeader eyebrow="📖 Recipes" title="Recipe box" tone="text-recipe">
        <button type="button" className="btn-primary" onClick={() => setEditing(blankRecipe())}><Plus size={18} aria-hidden /> Add recipe</button>
      </PageHeader>
      <PlanTabs active="recipes" />

      {recipes.length === 0 ? (
        <Empty emoji="📖" title="Your recipe box is empty">
          Add the meals your family already likes. Paste the ingredients one per line, and they go on the grocery list when you plan them.
          <div className="mt-4"><button type="button" className="btn-primary" onClick={() => setEditing(blankRecipe())}>Add your first recipe</button></div>
        </Empty>
      ) : (
        <>
          <label className="relative mb-3 block">
            <span className="sr-only">Search recipes</span>
            <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
            <input className="input pl-10" placeholder="Search by name or ingredient" value={q} onChange={(e) => setQ(e.target.value)} />
          </label>
          {tags.length > 0 && (
            <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
              <button type="button" className={`chip ${!tag ? 'border-primary bg-primary text-on-primary' : ''}`} onClick={() => setTag('')}>All</button>
              {tags.map((t) => <button key={t} type="button" className={`chip ${tag === t ? 'border-primary bg-primary text-on-primary' : ''}`} onClick={() => setTag(tag === t ? '' : t)}>{t}</button>)}
            </div>
          )}
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((r) => (
              <li key={r.id}>
                <button type="button" onClick={() => setViewing(r)} className="card block h-full w-full border-t-4 border-t-recipe/60 p-4 text-left hover:border-recipe/50 sm:p-4">
                  <span className="block font-display text-xl font-semibold leading-snug">{r.name}</span>
                  <span className="mt-1 flex flex-wrap gap-x-3 text-sm text-muted">
                    {r.minutes > 0 && <span className="inline-flex items-center gap-1"><Clock size={14} aria-hidden /> {r.minutes} min</span>}
                    <span className="inline-flex items-center gap-1"><Users size={14} aria-hidden /> {r.servings}</span>
                    <span>{r.ingredients.split('\n').filter((l) => l.trim()).length} ingredients</span>
                  </span>
                  {r.tags.length > 0 && <span className="mt-2 flex flex-wrap gap-1">{r.tags.map((t) => <span key={t} className="rounded-full bg-recipe-soft px-2 py-0.5 text-xs font-medium text-recipe">{t}</span>)}</span>}
                </button>
              </li>
            ))}
          </ul>
          {!list.length && <p className="p-6 text-center text-muted">No recipe matches.</p>}
        </>
      )}

      {current && <RecipeView recipe={current} onClose={() => setViewing(null)} onEdit={() => { setEditing(current); setViewing(null); }} />}
      {editing && <RecipeSheet recipe={editing} isNew={!recipes.some((r) => r.id === editing.id)} onClose={() => setEditing(null)} />}
    </div>
  );
}

function RecipeView({ recipe: r, onClose, onEdit }: { recipe: Recipe; onClose: () => void; onEdit: () => void }) {
  const [planning, setPlanning] = useState<PlannedMeal | null>(null);
  const link = safeLink(r.link);
  if (planning) return <MealSheet meal={planning} isNew onClose={() => { setPlanning(null); onClose(); }} />;
  return (
    <Sheet open onClose={onClose} title={r.name} wide
      footer={
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={onEdit}><Pencil size={16} aria-hidden /> Edit</button>
          <button type="button" className="btn-primary" onClick={() => setPlanning({ id: uid(), date: todayStr(), slot: 'dinner', recipeId: r.id, text: '', servings: r.servings, createdAt: Date.now() })}>
            <CalendarPlus size={16} aria-hidden /> Add to plan
          </button>
        </div>
      }>
      <p className="mb-4 flex flex-wrap gap-x-4 text-sm text-muted">
        {r.minutes > 0 && <span>{r.minutes} minutes</span>}<span>Serves {r.servings}</span>
        {link && <a href={link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-primary underline underline-offset-4">Open link <ExternalLink size={13} aria-hidden /></a>}
      </p>
      <div className="grid gap-6 sm:grid-cols-[2fr_3fr]">
        <div>
          <h3 className="mb-2 text-lg">Ingredients</h3>
          <ul className="space-y-1.5">
            {r.ingredients.split('\n').filter((l) => l.trim()).map((l, i) => <li key={i} className="flex gap-2"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" aria-hidden />{l.trim()}</li>)}
          </ul>
        </div>
        <div>
          <h3 className="mb-2 text-lg">Method</h3>
          {r.steps.trim() ? (
            <ol className="space-y-3">
              {r.steps.split('\n').filter((l) => l.trim()).map((l, i) => (
                <li key={i} className="flex gap-3"><span className="num grid h-6 w-6 shrink-0 place-items-center rounded-full bg-soft text-xs font-semibold text-primary">{i + 1}</span><span>{l.trim()}</span></li>
              ))}
            </ol>
          ) : <p className="text-muted">No steps written yet.</p>}
        </div>
      </div>
    </Sheet>
  );
}

function RecipeSheet({ recipe, isNew, onClose }: { recipe: Recipe; isNew: boolean; onClose: () => void }) {
  const db = useDb();
  const [r, setR] = useState(recipe);
  const [tags, setTags] = useState(recipe.tags.join(', '));
  const [deleting, setDeleting] = useState(false);
  const preview = r.ingredients.split('\n').filter((l) => l.trim()).slice(0, 3).map(parseIngredient);

  async function save() {
    if (!r.name.trim()) return;
    await db.recipes.put({ ...r, name: r.name.trim(), link: r.link.trim(), servings: r.servings || 1,
      tags: [...new Set(tags.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean))] });
    toast(isNew ? 'Recipe added' : 'Saved');
    onClose();
  }
  async function remove() {
    const planned = await db.meals.filter((m) => m.recipeId === r.id).toArray();
    await db.transaction('rw', db.recipes, db.meals, async () => {
      await db.recipes.delete(r.id);
      await db.meals.bulkPut(planned.map((m) => ({ ...m, recipeId: null, text: recipe.name, servings: 0 })));
    });
    onClose();
    toast('Recipe deleted', { label: 'Undo', run: () => void db.transaction('rw', db.recipes, db.meals, async () => { await db.recipes.put(recipe); await db.meals.bulkPut(planned); }) });
  }

  return (
    <>
      <Sheet open={!deleting} onClose={onClose} title={isNew ? 'Add a recipe' : 'Edit recipe'} wide onSubmit={save}
        footer={<SheetFooter onCancel={onClose} onDelete={isNew ? undefined : () => setDeleting(true)} disabled={!r.name.trim()} />}>
        <Field label="Name">{(id) => <input id={id} className="input" autoFocus={isNew} value={r.name} onChange={(e) => setR({ ...r, name: e.target.value })} placeholder="Grandma's lentil soup" />}</Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Serves">{(id) => <input id={id} className="input" inputMode="numeric" value={r.servings || ''} onChange={(e) => setR({ ...r, servings: Math.min(99, Number(e.target.value.replace(/\D/g, '')) || 0) })} />}</Field>
          <Field label="Minutes">{(id) => <input id={id} className="input" inputMode="numeric" value={r.minutes || ''} onChange={(e) => setR({ ...r, minutes: Math.min(999, Number(e.target.value.replace(/\D/g, '')) || 0) })} />}</Field>
        </div>
        <Field label="Ingredients, one per line"
          hint={preview.length ? <>Read as: {preview.map((p, i) => <span key={i}>{i ? ' · ' : ''}<strong className="font-medium text-ink">{p.qty != null ? `${+p.qty.toFixed(2)}${p.unit ? ` ${p.unit}` : ''} ` : ''}{p.name}</strong></span>)}</> : 'Write amounts first, like "2 cups rice" or "500 g chicken". The grocery list adds them up.'}>
          {(id) => <textarea id={id} className="input min-h-[150px]" value={r.ingredients} onChange={(e) => setR({ ...r, ingredients: e.target.value })} placeholder={'2 cups rice\n1 onion\n500 g chicken thighs\nSalt'} />}
        </Field>
        <Field label="Method (one step per line)">{(id) => <textarea id={id} className="input min-h-[110px]" value={r.steps} onChange={(e) => setR({ ...r, steps: e.target.value })} />}</Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Tags" hint="Separate with commas: dinner, quick">{(id) => <input id={id} className="input" value={tags} onChange={(e) => setTags(e.target.value)} />}</Field>
          <Field label="Link (optional)">{(id) => <input id={id} className="input" type="url" inputMode="url" value={r.link} onChange={(e) => setR({ ...r, link: e.target.value })} placeholder="https://" />}</Field>
        </div>
      </Sheet>
      <ConfirmSheet open={deleting} onClose={() => setDeleting(false)} title="Delete this recipe?" confirmLabel="Delete" danger onConfirm={() => void remove()}>
        <p>"{recipe.name}" leaves your recipe box. Meals already planned with it stay on the plan as a note.</p>
      </ConfirmSheet>
    </>
  );
}
