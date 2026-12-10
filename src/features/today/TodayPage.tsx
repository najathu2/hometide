import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Pause, Play, RotateCcw, ShoppingBasket, Timer } from 'lucide-react';
import { useDb, usePath } from '@/app/DbProvider';
import { useChores, useDone, useGroceryChecks, useGroceryItems, useMeals, useRecipes, useSettings } from '@/hooks/useData';
import { CheckButton, SLOT_LABEL, WhoPill } from '@/components/ui/Home';
import { fifteen, isDue, roomEmoji } from '@/lib/chores';
import { buildGroceries } from '@/lib/grocery';
import { niceDate, todayStr, weekOf, addDays } from '@/lib/format';
import { useAccount } from '@/features/auth/account';
import { toggleDone } from '@/features/cleaning/doneActions';
import type { Chore } from '@/db/types';

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

/** A 15-minute countdown for a quick reset. Runs while the page is open. */
function FifteenTimer() {
  const [left, setLeft] = useState(15 * 60);
  const [running, setRunning] = useState(false);
  useEffect(() => {
    if (!running) return;
    const end = Date.now() + left * 1000;
    const t = setInterval(() => {
      const n = Math.max(0, Math.round((end - Date.now()) / 1000));
      setLeft(n);
      if (!n) setRunning(false);
    }, 250);
    return () => clearInterval(t);
  }, [running]);
  const mm = String(Math.floor(left / 60)).padStart(2, '0'), ss = String(left % 60).padStart(2, '0');
  return (
    <div className="flex items-center gap-2">
      <span className={`num font-display text-3xl font-semibold ${left === 0 ? 'text-good' : ''}`} role="timer" aria-live={left === 0 ? 'polite' : 'off'}>{left === 0 ? 'Done!' : `${mm}:${ss}`}</span>
      {left > 0 && (
        <button type="button" className="btn min-w-tap bg-clean px-3 text-surface" onClick={() => setRunning(!running)} aria-label={running ? 'Pause timer' : 'Start 15-minute timer'}>
          {running ? <Pause size={18} aria-hidden /> : <Play size={18} aria-hidden />}
        </button>
      )}
      {(left < 15 * 60) && !running && (
        <button type="button" className="btn-ghost min-w-tap px-3" onClick={() => setLeft(15 * 60)} aria-label="Reset timer"><RotateCcw size={18} aria-hidden /></button>
      )}
    </div>
  );
}

export function TodayPage() {
  const db = useDb();
  const path = usePath();
  const s = useSettings();
  const account = useAccount();
  const today = todayStr();
  const week = weekOf(today, s.weekStart);
  const chores = useChores();
  const done = useDone(today, today);
  const meals = useMeals(today, today) ?? [];
  const weekMeals = useMeals(week, addDays(week, 6));
  const recipes = useRecipes() ?? [];
  const extras = useGroceryItems(week) ?? [];
  const checks = useGroceryChecks(week) ?? [];

  const doneIds = useMemo(() => new Set((done ?? []).map((d) => d.choreId)), [done]);
  const due = (chores ?? []).filter((c) => isDue(c, today));
  const open = due.filter((c) => !doneIds.has(c.id));
  const quick = fifteen(open);
  const rooms = [...new Set(due.map((c) => c.room))];
  const toBuy = useMemo(() => {
    const ticked = new Set(checks.filter((c) => c.checked).map((c) => c.id));
    const plan = buildGroceries(weekMeals ?? [], recipes, s.aisleOverrides).filter((l) => !ticked.has(`${week}|${l.key}`)).length;
    return plan + extras.filter((x) => !x.checked).length;
  }, [checks, weekMeals, recipes, s.aisleOverrides, extras, week]);

  if (!chores || !done) return null;
  const toggle = (c: Chore) => toggleDone(db, c, today, doneIds.has(c.id));
  const recipeName = (id: string | null) => recipes.find((r) => r.id === id)?.name;

  return (
    <div className="space-y-5">
      <header>
        <p className="eyebrow mb-1">{niceDate(today, { weekday: 'long', month: 'long', day: 'numeric' })}</p>
        <h1 className="text-[26px] leading-tight sm:text-4xl">{greeting()}{s.people[0] ? `, ${s.people[0]}` : ''}</h1>
        {due.length > 0 && <p className="mt-1 text-muted">{open.length ? `${open.length} of ${due.length} cleaning tasks left today.` : 'All of today\'s cleaning is done. Nice work.'}</p>}
      </header>

      {account && account.members.length < 2 && (
        <Link to={path('settings')} className="flex items-center gap-3 rounded-card border border-primary/30 bg-soft px-5 py-4 hover:brightness-[0.98]">
          <span className="flex-1"><strong className="font-semibold">Invite your household.</strong> <span className="text-muted">One link, and everyone sees the same meals, list and chores.</span></span>
          <ArrowRight size={18} aria-hidden />
        </Link>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="card border-clean/25 bg-clean-soft">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="eyebrow flex items-center gap-1.5 text-clean"><Timer size={14} aria-hidden /> 15 minutes today</p>
              <h2 className="mt-1 text-2xl">{open.length ? 'A quick reset' : 'Nothing left for today'}</h2>
            </div>
            {open.length > 0 && <FifteenTimer />}
          </div>
          {open.length ? (
            <>
              <p className="mb-2 text-sm text-muted">Set the timer and do these. Stop when it rings: that still counts.</p>
              <ul className="divide-y divide-clean/15">
                {quick.map((c) => (
                  <li key={c.id} className="flex items-center gap-3 py-2.5">
                    <CheckButton checked={doneIds.has(c.id)} onToggle={() => toggle(c)} label={`Done: ${c.title}`} />
                    <span className="min-w-0 flex-1"><span className="block">{c.title}</span><span className="text-xs text-muted">{c.room} · {c.minutes} min</span></span>
                    <WhoPill who={c.who} />
                  </li>
                ))}
              </ul>
            </>
          ) : <p className="text-muted">{due.length ? 'Everything due today is ticked off. Enjoy your evening.' : 'No cleaning tasks today.'} <Link to={path('cleaning')} className="text-primary underline underline-offset-4">See the schedule</Link></p>}
        </section>

        <section className="card border-meal/20 bg-meal-soft/60">
          <div className="mb-3 flex items-baseline justify-between"><h2 className="text-2xl">🍽️ Today's meals</h2><Link to={path('meals')} className="text-sm text-primary underline underline-offset-4">Meal plan</Link></div>
          <ul className="divide-y divide-meal/15">
            {s.slots.map((slot) => {
              const m = meals.filter((x) => x.slot === slot);
              return (
                <li key={slot} className="flex items-baseline gap-3 py-2.5">
                  <span className="w-24 shrink-0 text-xs font-semibold uppercase tracking-wider text-muted">{SLOT_LABEL[slot]}</span>
                  <span className="min-w-0 flex-1">{m.length ? m.map((x) => recipeName(x.recipeId) ?? x.text).join(', ') : <Link to={path('meals')} className="text-muted underline-offset-4 hover:underline">Nothing planned</Link>}</span>
                </li>
              );
            })}
          </ul>
          <Link to={path('groceries')} className="mt-4 flex items-center gap-3 rounded-2xl bg-surface px-4 py-3 shadow-sm">
            <ShoppingBasket size={20} className="text-grocery" aria-hidden />
            <span className="flex-1">{toBuy ? <><strong className="font-semibold">{toBuy}</strong> {toBuy === 1 ? 'item' : 'items'} left on this week's list</> : 'Your grocery list is all ticked off'}</span>
            <ArrowRight size={18} aria-hidden />
          </Link>
        </section>
      </div>

      <section className="card">
        <div className="mb-2 flex items-baseline justify-between"><h2 className="text-2xl">🧽 Cleaning today</h2><Link to={path('cleaning')} className="text-sm text-primary underline underline-offset-4">All tasks</Link></div>
        {!due.length && <p className="text-muted">Nothing on the schedule today. <Link to={path('cleaning')} className="text-primary underline underline-offset-4">Add tasks</Link></p>}
        {rooms.map((room) => (
          <div key={room} className="mt-3">
            <h3 className="mb-1 font-sans text-xs font-semibold uppercase tracking-wider text-clean"><span aria-hidden>{roomEmoji(room)} </span>{room}</h3>
            <ul className="divide-y divide-line">
              {due.filter((c) => c.room === room).map((c) => {
                const isDone = doneIds.has(c.id);
                return (
                  <li key={c.id} className="flex items-center gap-3 py-2.5">
                    <CheckButton checked={isDone} onToggle={() => toggle(c)} label={`Done: ${c.title}`} />
                    <span className={`min-w-0 flex-1 ${isDone ? 'text-muted line-through' : ''}`}>{c.title}<span className="ml-2 text-xs text-muted no-underline">{c.minutes} min</span></span>
                    <WhoPill who={c.who} />
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </section>
    </div>
  );
}
