import { useState } from 'react';
import { useDb } from '@/app/DbProvider';
import { useSettings } from '@/hooks/useData';
import { seedHome } from '@/db/seed/defaults';
import { Field, Segmented } from '@/components/ui/Controls';
import { Logo } from '@/app/Logo';

export const splitNames = (s: string) => [...new Set(s.split(/[,\n]/).map((x) => x.trim()).filter(Boolean))].slice(0, 12);

/** First open: who lives here, when the week starts, and whether to begin with starters. */
export function Onboarding() {
  const db = useDb();
  const s = useSettings();
  const [household, setHousehold] = useState('');
  const [me, setMe] = useState('');
  const [others, setOthers] = useState('');
  const [weekStart, setWeekStart] = useState<'1' | '0'>('1');
  const [chores, setChores] = useState<'yes' | 'no'>('yes');
  const [recipes, setRecipes] = useState<'yes' | 'no'>('yes');
  const [busy, setBusy] = useState(false);

  async function start() {
    setBusy(true);
    const people = splitNames([me, others].join(','));
    await seedHome(db, { ...s, household: household.trim(), people, weekStart: weekStart === '1' ? 1 : 0 }, { chores: chores === 'yes', recipes: recipes === 'yes' });
  }

  return (
    <main className="min-h-dvh bg-bg px-5 py-10 sm:py-16">
      <div className="mx-auto max-w-md">
        <div className="mb-10 flex justify-center"><Logo size={40} /></div>
        <form className="card" onSubmit={(e) => { e.preventDefault(); void start(); }}>
          <p className="eyebrow mb-2">Set up your home</p>
          <h1 className="mb-2 text-4xl">Welcome home</h1>
          <p className="mb-7 text-muted">Two minutes, and your meals, groceries and cleaning are in one place. You can change everything later.</p>
          <Field label="Name of your home (optional)">{(id) => <input id={id} className="input" value={household} onChange={(e) => setHousehold(e.target.value)} placeholder="The Parker home" />}</Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Your name">{(id) => <input id={id} className="input" value={me} onChange={(e) => setMe(e.target.value)} placeholder="Sam" />}</Field>
            <Field label="Others at home" hint="Separate with commas">{(id) => <input id={id} className="input" value={others} onChange={(e) => setOthers(e.target.value)} placeholder="Alex, Mia" />}</Field>
          </div>
          <Field label="My week starts on">{() => <Segmented label="Week starts on" value={weekStart} onChange={setWeekStart} options={[{ value: '1', label: 'Monday' }, { value: '0', label: 'Sunday' }]} />}</Field>
          <div className="my-2 border-t border-line pt-5">
            <Field label="Start with a cleaning routine" hint="15 everyday tasks by room. Edit or delete any of them.">{() => <Segmented label="Starter cleaning routine" value={chores} onChange={setChores} options={[{ value: 'yes', label: 'Yes please' }, { value: 'no', label: 'I\'ll add my own' }]} />}</Field>
            <Field label="Add 6 easy starter recipes" hint="So you can try the meal plan and grocery list straight away.">{() => <Segmented label="Starter recipes" value={recipes} onChange={setRecipes} options={[{ value: 'yes', label: 'Yes please' }, { value: 'no', label: 'No thanks' }]} />}</Field>
          </div>
          <button type="submit" className="btn-primary mt-2 w-full" disabled={busy}>Open my home planner</button>
        </form>
      </div>
    </main>
  );
}
