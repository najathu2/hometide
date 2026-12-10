import { useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Eye, EyeOff, Plus, Printer, RotateCcw } from 'lucide-react';
import { useDb, usePath } from '@/app/DbProvider';
import { useGroceryChecks, useGroceryItems, useMeals, useRecipes, useSettings } from '@/hooks/useData';
import { useWeek } from '@/hooks/useWeek';
import { Bar, Empty, Field, PageHeader, SheetFooter } from '@/components/ui/Controls';
import { Sheet } from '@/components/ui/Sheet';
import { CheckButton, WeekNav } from '@/components/ui/Home';
import { AISLES, AISLE_EMOJI, buildGroceries, guessAisle, quickItem } from '@/lib/grocery';
import { uid } from '@/db/schema';
import { weekLabel } from '@/lib/format';
import { toast } from '@/app/toastStore';

interface Row { kind: 'plan' | 'extra'; id: string; key: string; name: string; amount: string; aisle: string; checked: boolean; from: string[] }

export function GroceriesPage() {
  const db = useDb();
  const path = usePath();
  const s = useSettings();
  const { start, end } = useWeek();
  const meals = useMeals(start, end);
  const recipes = useRecipes();
  const extras = useGroceryItems(start);
  const checks = useGroceryChecks(start);
  const [text, setText] = useState('');
  const [hideDone, setHideDone] = useState(false);
  const [editing, setEditing] = useState<Row | null>(null);

  const rows = useMemo<Row[]>(() => {
    if (!meals || !recipes || !extras || !checks) return [];
    const ticked = new Set(checks.filter((c) => c.checked).map((c) => c.id));
    const plan = buildGroceries(meals, recipes, s.aisleOverrides).map((l): Row => ({
      kind: 'plan', id: `${start}|${l.key}`, key: l.key, name: l.name, amount: l.amount, aisle: l.aisle, checked: ticked.has(`${start}|${l.key}`), from: l.from,
    }));
    const hand = extras.map((x): Row => ({ kind: 'extra', id: x.id, key: x.id, name: x.name, amount: x.amount, aisle: x.aisle, checked: x.checked, from: [] }));
    return [...plan, ...hand];
  }, [meals, recipes, extras, checks, s.aisleOverrides, start]);

  if (!meals || !recipes || !extras || !checks) return null;
  const left = rows.filter((r) => !r.checked).length;
  const shown = hideDone ? rows.filter((r) => !r.checked) : rows;
  const aisles = [...AISLES, ...new Set(rows.map((r) => r.aisle).filter((a) => !(AISLES as readonly string[]).includes(a)))].filter((a) => shown.some((r) => r.aisle === a));
  const planned = meals.filter((m) => m.recipeId).length;

  const toggle = (r: Row) => (r.kind === 'plan'
    ? db.groceryChecks.put({ id: r.id, week: start, checked: !r.checked })
    : db.groceryItems.update(r.id, { checked: !r.checked }));

  async function add(e: FormEvent) {
    e.preventDefault();
    const t = text.trim();
    if (!t) return;
    const { name, amount } = quickItem(t);
    await db.groceryItems.put({ id: uid(), week: start, name: name.charAt(0).toUpperCase() + name.slice(1), amount, aisle: guessAisle(name), checked: false, createdAt: Date.now() });
    setText('');
  }
  async function untickAll() {
    await db.transaction('rw', db.groceryChecks, db.groceryItems, async () => {
      await db.groceryChecks.where('week').equals(start).delete();
      await db.groceryItems.where('week').equals(start).modify({ checked: false });
    });
    toast('Everything unticked');
  }
  async function clearExtras() {
    const gone = extras!.filter((x) => x.checked);
    await db.groceryItems.bulkDelete(gone.map((x) => x.id));
    toast(`Removed ${gone.length} ticked ${gone.length === 1 ? 'item' : 'items'}`, { label: 'Undo', run: () => void db.groceryItems.bulkPut(gone) });
  }

  return (
    <div>
      <PageHeader eyebrow="🧺 Groceries" title="Grocery list" tone="text-grocery">
        <WeekNav />
      </PageHeader>
      <p className="mb-4 hidden text-sm print:block">Week of {weekLabel(start)}</p>

      <form onSubmit={add} className="no-print mb-4 flex gap-2">
        <label className="flex-1">
          <span className="sr-only">Add an item</span>
          <input className="input" placeholder="Add an item, like 2 milk or paper towels" value={text} onChange={(e) => setText(e.target.value)} enterKeyHint="done" />
        </label>
        <button type="submit" className="btn-primary px-4" disabled={!text.trim()}><Plus size={18} aria-hidden /><span className="hidden sm:inline">Add</span></button>
      </form>

      {rows.length === 0 ? (
        <Empty emoji="🧺" title="Nothing on the list yet">
          Plan meals from your recipes and their ingredients land here, added up and sorted by aisle. You can also type extras above.
          <div className="mt-4"><Link to={path('meals')} className="btn-primary">Plan this week's meals</Link></div>
        </Empty>
      ) : (
        <>
          <div className="no-print mb-4 card p-4 sm:p-4">
            <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2 text-sm">
              <span><strong className="num font-semibold">{rows.length - left}</strong> of {rows.length} in the basket</span>
              <span className="text-muted">{planned} planned {planned === 1 ? 'meal' : 'meals'} · {extras.length} added by hand</span>
            </div>
            <Bar value={rows.length - left} max={rows.length} label="Items in the basket" tone="good" />
            <div className="mt-3 flex flex-wrap gap-1">
              <button type="button" className="btn-ghost min-h-[38px] px-3 text-sm" onClick={() => setHideDone(!hideDone)}>
                {hideDone ? <Eye size={16} aria-hidden /> : <EyeOff size={16} aria-hidden />} {hideDone ? 'Show ticked' : 'Hide ticked'}
              </button>
              {rows.some((r) => r.checked) && <button type="button" className="btn-ghost min-h-[38px] px-3 text-sm" onClick={() => void untickAll()}><RotateCcw size={16} aria-hidden /> Untick all</button>}
              {extras.some((x) => x.checked) && <button type="button" className="btn-ghost min-h-[38px] px-3 text-sm" onClick={() => void clearExtras()}>Clear ticked extras</button>}
              <button type="button" className="btn-ghost min-h-[38px] px-3 text-sm" onClick={() => window.print()}><Printer size={16} aria-hidden /> Print</button>
            </div>
          </div>

          {!shown.length && <p className="card text-center text-muted">All ticked off. 🎉</p>}
          <div className="columns-1 gap-4 lg:columns-2">
            {aisles.map((a) => (
              <section key={a} className="card mb-4 break-inside-avoid p-4 sm:p-5">
                <h2 className="mb-1 flex items-center justify-between text-xl"><span className="flex items-center gap-2"><span className="grid h-8 w-8 place-items-center rounded-full bg-grocery-soft text-base" aria-hidden>{AISLE_EMOJI[a] ?? '🛒'}</span>{a}</span><span className="font-sans text-xs font-normal text-muted">{shown.filter((r) => r.aisle === a && !r.checked).length || ''}</span></h2>
                <ul className="divide-y divide-line">
                  {shown.filter((r) => r.aisle === a).sort((x, y) => Number(x.checked) - Number(y.checked) || x.name.localeCompare(y.name)).map((r) => (
                    <li key={r.id} className="flex items-center gap-3 py-2">
                      <CheckButton checked={r.checked} onToggle={() => void toggle(r)} label={`${r.name}${r.amount ? `, ${r.amount}` : ''}`} />
                      <button type="button" className="min-w-0 flex-1 py-1 text-left" onClick={() => setEditing(r)}>
                        <span className={`block ${r.checked ? 'text-muted line-through' : ''}`}>{r.name}{r.amount && <span className="ml-1.5 text-sm text-muted">{r.amount}</span>}</span>
                        <span className="block truncate text-xs text-muted">{r.kind === 'plan' ? `For ${r.from.join(', ')}` : 'Added by hand'}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
          <p className="no-print text-sm text-muted">Tip: tap an item to move it to another aisle. The list remembers it for next time.</p>
        </>
      )}
      {editing && <ItemSheet row={editing} week={start} onClose={() => setEditing(null)} />}
    </div>
  );
}

function ItemSheet({ row, week, onClose }: { row: Row; week: string; onClose: () => void }) {
  const db = useDb();
  const s = useSettings();
  const [name, setName] = useState(row.name);
  const [amount, setAmount] = useState(row.amount);
  const [aisle, setAisle] = useState(row.aisle);
  const extra = row.kind === 'extra';

  async function save() {
    if (extra) await db.groceryItems.update(row.id, { name: name.trim() || row.name, amount: amount.trim(), aisle });
    else if (aisle !== row.aisle) await db.settings.put({ ...s, aisleOverrides: { ...s.aisleOverrides, [row.key]: aisle } });
    onClose();
  }
  async function remove() {
    const item = await db.groceryItems.get(row.id);
    await db.groceryItems.delete(row.id);
    onClose();
    if (item) toast('Removed', { label: 'Undo', run: () => void db.groceryItems.put(item) });
  }
  return (
    <Sheet open onClose={onClose} title={extra ? 'Edit item' : row.name} onSubmit={save}
      footer={<SheetFooter onCancel={onClose} onDelete={extra ? () => void remove() : undefined} />}>
      {extra ? (
        <div className="grid grid-cols-[2fr_1fr] gap-3">
          <Field label="Item">{(id) => <input id={id} className="input" value={name} onChange={(e) => setName(e.target.value)} />}</Field>
          <Field label="Amount">{(id) => <input id={id} className="input" value={amount} onChange={(e) => setAmount(e.target.value)} />}</Field>
        </div>
      ) : (
        <p className="mb-4 text-sm text-muted">{row.amount ? `${row.amount}, for` : 'For'} {row.from.join(', ')}. Amounts come from your recipes; change them in the recipe. Week of {weekLabel(week)}.</p>
      )}
      <Field label="Aisle">{(id) => (
        <select id={id} className="input" value={aisle} onChange={(e) => setAisle(e.target.value)}>
          {AISLES.map((a) => <option key={a}>{a}</option>)}
        </select>
      )}</Field>
    </Sheet>
  );
}
