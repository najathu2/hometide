import { useMemo, useState } from 'react';
import { Plus, Star } from 'lucide-react';
import { useDb } from '@/app/DbProvider';
import { useChores, useDone, useSettings } from '@/hooks/useData';
import { Empty, Field, PageHeader, Segmented, SheetFooter } from '@/components/ui/Controls';
import { ConfirmSheet, Sheet } from '@/components/ui/Sheet';
import { CheckButton, WhoPill } from '@/components/ui/Home';
import { DEFAULT_ROOMS, WEEKDAYS, freqLabel, isDue, roomEmoji } from '@/lib/chores';
import { addDays, niceDate, todayStr, weekDays, weekOf } from '@/lib/format';
import { uid } from '@/db/schema';
import type { Chore, ChoreDone, Freq } from '@/db/types';
import { starterChores } from '@/db/seed/defaults';
import { toggleDone } from './doneActions';
import { toast } from '@/app/toastStore';

const blankChore = (room = 'Kitchen'): Chore => ({ id: uid(), title: '', room, freq: 'weekly', weekday: new Date().getDay(), monthDay: 1, minutes: 10, who: '', createdAt: Date.now() });

export function CleaningPage() {
  const db = useDb();
  const s = useSettings();
  const today = todayStr();
  const week = weekOf(today, s.weekStart);
  const chores = useChores();
  const done = useDone(week, addDays(week, 6));
  const [view, setView] = useState<'day' | 'all' | 'chart'>('day');
  const [day, setDay] = useState(today);
  const [person, setPerson] = useState('');
  const [editing, setEditing] = useState<Chore | null>(null);

  const doneSet = useMemo(() => new Set((done ?? []).map((d) => d.id)), [done]);
  if (!chores || !done) return null;
  const isDone = (c: Chore, d: string) => doneSet.has(`${c.id}|${d}`);
  const days = weekDays(week);
  const mine = (c: Chore) => !person || c.who === person || (person === '-' && !c.who);

  return (
    <div>
      <PageHeader eyebrow="🧽 Cleaning" title="Cleaning schedule" tone="text-clean">
        <button type="button" className="btn-primary" onClick={() => setEditing(blankChore())}><Plus size={18} aria-hidden /> Add task</button>
      </PageHeader>

      {chores.length === 0 ? (
        <Empty emoji="🧽" title="No cleaning tasks yet">
          Add your own, or start with a simple routine: a few minutes a day, one focus a day of the week, and a monthly deep clean.
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <button type="button" className="btn-primary" onClick={async () => { await db.chores.bulkPut(starterChores()); toast('Starter routine added. Change anything you like.'); }}>Use the starter routine</button>
            <button type="button" className="btn-soft" onClick={() => setEditing(blankChore())}>Add my own</button>
          </div>
        </Empty>
      ) : (
        <>
          <div className="no-print mb-4 flex flex-wrap items-center gap-2">
            <Segmented label="View" value={view} onChange={setView} options={[{ value: 'day', label: 'By day' }, { value: 'all', label: 'All tasks' }, { value: 'chart', label: 'Chore chart' }]} />
            {s.people.length > 0 && view !== 'chart' && (
              <select className="input w-auto" aria-label="Show tasks for" value={person} onChange={(e) => setPerson(e.target.value)}>
                <option value="">Everyone</option>
                {s.people.map((p) => <option key={p} value={p}>{p}</option>)}
                <option value="-">Anyone (not assigned)</option>
              </select>
            )}
          </div>

          {view === 'day' && (
            <>
              <div className="mb-4 grid grid-cols-7 gap-1.5" role="tablist" aria-label="Day">
                {days.map((d) => {
                  const due = chores.filter((c) => isDue(c, d) && mine(c));
                  const left = due.filter((c) => !isDone(c, d)).length;
                  const on = d === day;
                  return (
                    <button key={d} type="button" role="tab" aria-selected={on} onClick={() => setDay(d)}
                      className={`flex min-h-[64px] flex-col items-center justify-center rounded-2xl border text-sm ${on ? 'border-clean bg-clean text-surface' : 'border-line bg-surface'} ${d === today && !on ? 'border-clean/60' : ''}`}>
                      <span className="text-[11px] font-semibold uppercase">{niceDate(d, { weekday: 'short' })}</span>
                      <span className="num font-display text-lg font-semibold leading-tight">{niceDate(d, { day: 'numeric' })}</span>
                      <span className={`text-[11px] ${on ? '' : 'text-muted'}`}>{due.length ? (left ? `${left} left` : '✓') : '–'}</span>
                    </button>
                  );
                })}
              </div>
              <DayList chores={chores.filter((c) => isDue(c, day) && mine(c))} day={day} isDone={isDone} onEdit={setEditing} />
            </>
          )}

          {view === 'all' && (
            <div className="space-y-4">
              {[...new Set(chores.map((c) => c.room))].map((room) => {
                const list = chores.filter((c) => c.room === room && mine(c));
                if (!list.length) return null;
                return (
                  <section key={room} className="card p-4 sm:p-5">
                    <h2 className="mb-1 flex items-center gap-2 text-xl"><span className="grid h-8 w-8 place-items-center rounded-full bg-clean-soft text-base" aria-hidden>{roomEmoji(room)}</span>{room}</h2>
                    <ul className="divide-y divide-line">
                      {(['daily', 'weekly', 'monthly'] as Freq[]).flatMap((f) => list.filter((c) => c.freq === f)).map((c) => (
                        <li key={c.id}>
                          <button type="button" onClick={() => setEditing(c)} className="flex min-h-tap w-full items-center gap-3 py-2 text-left">
                            <span className="min-w-0 flex-1"><span className="block">{c.title}</span><span className="text-xs text-muted">{freqLabel(c)} · {c.minutes} min</span></span>
                            <WhoPill who={c.who} />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </section>
                );
              })}
            </div>
          )}

          {view === 'chart' && <ChoreChart chores={chores} done={done} days={days} people={s.people} />}
        </>
      )}

      {editing && <ChoreSheet chore={editing} isNew={!chores.some((c) => c.id === editing.id)} rooms={[...new Set([...DEFAULT_ROOMS, ...chores.map((c) => c.room)])]} onClose={() => setEditing(null)} />}
    </div>
  );
}

function DayList({ chores, day, isDone, onEdit }: { chores: Chore[]; day: string; isDone: (c: Chore, d: string) => boolean; onEdit: (c: Chore) => void }) {
  const db = useDb();
  const rooms = [...new Set(chores.map((c) => c.room))];
  const mins = chores.filter((c) => !isDone(c, day)).reduce((n, c) => n + c.minutes, 0);
  return (
    <section className="card">
      <div className="mb-1 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-2xl">{day === todayStr() ? 'Today' : niceDate(day, { weekday: 'long', month: 'long', day: 'numeric' })}</h2>
        {chores.length > 0 && <span className="text-sm text-muted">{mins ? `about ${mins} min left` : 'all done'}</span>}
      </div>
      {!chores.length && <p className="text-muted">Nothing on the schedule this day.</p>}
      {rooms.map((room) => (
        <div key={room} className="mt-3">
          <h3 className="mb-1 font-sans text-xs font-semibold uppercase tracking-wider text-clean"><span aria-hidden>{roomEmoji(room)} </span>{room}</h3>
          <ul className="divide-y divide-line">
            {chores.filter((c) => c.room === room).map((c) => {
              const d = isDone(c, day);
              return (
                <li key={c.id} className="flex items-center gap-3 py-2">
                  <CheckButton checked={d} onToggle={() => void toggleDone(db, c, day, d)} label={`Done: ${c.title}`} />
                  <button type="button" className="min-w-0 flex-1 py-1 text-left" onClick={() => onEdit(c)}>
                    <span className={`block ${d ? 'text-muted line-through' : ''}`}>{c.title}</span>
                    <span className="text-xs text-muted">{freqLabel(c)} · {c.minutes} min</span>
                  </button>
                  <WhoPill who={c.who} />
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </section>
  );
}

/** Who did their part this week: one row per person, a star for every day they finished everything. */
function ChoreChart({ chores, done, days, people }: { chores: Chore[]; done: ChoreDone[]; days: string[]; people: string[] }) {
  const today = todayStr();
  const rows = [...people, ''];
  const doneSet = new Set(done.map((d) => d.id));
  if (!people.length) {
    return <p className="card text-muted">Add the people in your home in Settings, then give each task a person. The chart shows who finished their part each day.</p>;
  }
  return (
    <div className="card overflow-x-auto p-3 sm:p-5">
      <table className="w-full min-w-[520px] border-separate border-spacing-1 text-center text-sm">
        <thead>
          <tr>
            <th className="text-left font-sans text-xs font-semibold uppercase tracking-wider text-muted">Who</th>
            {days.map((d) => <th key={d} className={`font-sans text-xs font-semibold uppercase ${d === today ? 'text-clean' : 'text-muted'}`}>{niceDate(d, { weekday: 'short' })}</th>)}
            <th className="font-sans text-xs font-semibold uppercase text-muted">Stars</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((p) => {
            const theirs = chores.filter((c) => c.who === p);
            if (!theirs.length && !p) return null;
            let stars = 0;
            return (
              <tr key={p || '-'}>
                <th scope="row" className="py-1 pr-2 text-left font-medium">{p || 'Anyone'}</th>
                {days.map((d) => {
                  const due = theirs.filter((c) => isDue(c, d));
                  const n = due.filter((c) => doneSet.has(`${c.id}|${d}`)).length;
                  const all = due.length > 0 && n === due.length;
                  if (all) stars++;
                  return (
                    <td key={d} className={`h-11 rounded-xl ${all ? 'bg-clean text-surface' : n ? 'bg-clean-soft' : due.length ? 'border border-line' : ''}`}
                      aria-label={due.length ? `${niceDate(d, { weekday: 'long' })}: ${n} of ${due.length} done` : `${niceDate(d, { weekday: 'long' })}: nothing due`}>
                      {all ? <Star size={16} className="mx-auto fill-current" aria-hidden /> : due.length ? <span className="num">{n}/{due.length}</span> : <span className="text-muted">·</span>}
                    </td>
                  );
                })}
                <td className="num font-display text-lg font-semibold text-meal">{stars ? `★ ${stars}` : '–'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="mt-3 text-xs text-muted">A star for each day someone finishes every task given to them. Tick tasks off on the "By day" view or the Today page.</p>
    </div>
  );
}

function ChoreSheet({ chore, isNew, rooms, onClose }: { chore: Chore; isNew: boolean; rooms: string[]; onClose: () => void }) {
  const db = useDb();
  const s = useSettings();
  const [c, setC] = useState(chore);
  const [deleting, setDeleting] = useState(false);
  async function save() {
    if (!c.title.trim()) return;
    await db.chores.put({ ...c, title: c.title.trim(), room: c.room.trim() || 'Whole home', minutes: c.minutes || 5 });
    onClose();
  }
  async function remove() {
    await db.chores.delete(c.id);
    onClose();
    toast('Task deleted', { label: 'Undo', run: () => void db.chores.put(chore) });
  }
  return (
    <>
      <Sheet open={!deleting} onClose={onClose} title={isNew ? 'Add a cleaning task' : 'Edit task'} onSubmit={save}
        footer={<SheetFooter onCancel={onClose} onDelete={isNew ? undefined : () => setDeleting(true)} disabled={!c.title.trim()} />}>
        <Field label="Task">{(id) => <input id={id} className="input" autoFocus={isNew} value={c.title} onChange={(e) => setC({ ...c, title: e.target.value })} placeholder="Wipe the kitchen counters" />}</Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Room">{(id) => (
            <>
              <input id={id} className="input" list="rooms" value={c.room} onChange={(e) => setC({ ...c, room: e.target.value })} />
              <datalist id="rooms">{rooms.map((r) => <option key={r} value={r} />)}</datalist>
            </>
          )}</Field>
          <Field label="Minutes">{(id) => <input id={id} className="input" inputMode="numeric" value={c.minutes || ''} onChange={(e) => setC({ ...c, minutes: Math.min(240, Number(e.target.value.replace(/\D/g, '')) || 0) })} />}</Field>
        </div>
        <Field label="How often">{() => <Segmented label="How often" value={c.freq} onChange={(freq) => setC({ ...c, freq })} options={[{ value: 'daily', label: 'Daily' }, { value: 'weekly', label: 'Weekly' }, { value: 'monthly', label: 'Monthly' }]} />}</Field>
        {c.freq === 'weekly' && (
          <Field label="On">{(id) => (
            <select id={id} className="input" value={c.weekday} onChange={(e) => setC({ ...c, weekday: Number(e.target.value) })}>
              {[1, 2, 3, 4, 5, 6, 0].map((d) => <option key={d} value={d}>{WEEKDAYS[d]}</option>)}
            </select>
          )}</Field>
        )}
        {c.freq === 'monthly' && (
          <Field label="Day of the month" hint="Days past the end of a short month fall on its last day.">{(id) => (
            <select id={id} className="input" value={c.monthDay} onChange={(e) => setC({ ...c, monthDay: Number(e.target.value) })}>
              {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          )}</Field>
        )}
        <Field label="Who" hint={s.people.length ? undefined : 'Add the people in your home in Settings to share out tasks.'}>{(id) => (
          <select id={id} className="input" value={c.who} onChange={(e) => setC({ ...c, who: e.target.value })}>
            <option value="">Anyone</option>
            {[...new Set([...s.people, ...(c.who ? [c.who] : [])])].map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        )}</Field>
      </Sheet>
      <ConfirmSheet open={deleting} onClose={() => setDeleting(false)} title="Delete this task?" confirmLabel="Delete" danger onConfirm={() => void remove()}>
        <p>"{chore.title}" comes off the schedule.</p>
      </ConfirmSheet>
    </>
  );
}
