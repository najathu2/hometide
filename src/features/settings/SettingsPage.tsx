import { SyncBadge } from '@/app/AppShell';
import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Copy, Download, LogOut, RefreshCw, Share2, UserMinus } from 'lucide-react';
import { useDb, useDbCtx } from '@/app/DbProvider';
import { useSettings } from '@/hooks/useData';
import { Field, PageHeader, Segmented } from '@/components/ui/Controls';
import { ConfirmSheet } from '@/components/ui/Sheet';
import { inviteLink, useAccount, type Member } from '@/features/auth/account';
import { supabase } from '@/lib/supabase';
import { toast } from '@/app/toastStore';
import { store } from '@/lib/storage';
import { SLOT_LABEL } from '@/components/ui/Home';
import { ALL_SLOTS, SYNCED_TABLES, type MealSlot } from '@/db/types';
import { splitNames } from '@/features/overview/Onboarding';
import { download, todayStr } from '@/lib/format';

function Section({ title, children, desc }: { title: string; desc?: ReactNode; children: ReactNode }) {
  return (
    <section className="card">
      <h2 className="text-xl font-semibold">{title}</h2>
      {desc && <p className="mt-0.5 text-sm text-muted">{desc}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

async function copy(text: string, what: string) {
  try { await navigator.clipboard.writeText(text); toast(`${what} copied`); } catch { toast('Couldn\'t copy. Select it and copy by hand.'); }
}

function HomeDetails() {
  const db = useDb();
  const s = useSettings();
  const [household, setHousehold] = useState(s.household);
  const [people, setPeople] = useState(s.people.join(', '));
  const [weekStart, setWeekStart] = useState<'1' | '0'>(String(s.weekStart) as '1' | '0');
  const [slots, setSlots] = useState<MealSlot[]>(s.slots);
  useEffect(() => { setHousehold(s.household); setPeople(s.people.join(', ')); setWeekStart(String(s.weekStart) as '1' | '0'); setSlots(s.slots); }, [s]);
  const next = { ...s, household: household.trim(), people: splitNames(people), weekStart: (weekStart === '1' ? 1 : 0) as 0 | 1, slots: ALL_SLOTS.filter((x) => slots.includes(x)) };
  const dirty = JSON.stringify(next) !== JSON.stringify(s);
  return (
    <Section title="Your home">
      <form onSubmit={async (e) => { e.preventDefault(); if (!next.slots.length) return; await db.settings.put(next); toast('Saved'); }}>
        <Field label="Name of your home">{(id) => <input id={id} className="input" value={household} onChange={(e) => setHousehold(e.target.value)} />}</Field>
        <Field label="People at home" hint="Separate with commas. Used for the chore chart.">{(id) => <input id={id} className="input" value={people} onChange={(e) => setPeople(e.target.value)} />}</Field>
        <Field label="Week starts on">{() => <Segmented label="Week starts on" value={weekStart} onChange={setWeekStart} options={[{ value: '1', label: 'Monday' }, { value: '0', label: 'Sunday' }]} />}</Field>
        <Field label="Meals in the plan">{() => (
          <div className="flex flex-wrap gap-2">
            {ALL_SLOTS.map((x) => {
              const on = slots.includes(x);
              return <button key={x} type="button" role="checkbox" aria-checked={on} className={`chip ${on ? 'border-primary bg-primary text-on-primary' : ''}`}
                onClick={() => setSlots(on ? slots.filter((y) => y !== x) : [...slots, x])}>{SLOT_LABEL[x]}</button>;
            })}
          </div>
        )}</Field>
        <button type="submit" className="btn-primary" disabled={!dirty || !next.slots.length}>Save</button>
      </form>
    </Section>
  );
}

function Backup() {
  const db = useDb();
  async function save() {
    const data: Record<string, unknown[]> = {};
    for (const t of SYNCED_TABLES) data[t] = await db.table(t).toArray();
    download(`hometide-backup-${todayStr()}.json`, JSON.stringify({ app: 'hometide', version: 1, exportedAt: new Date().toISOString(), data }, null, 1), 'application/json');
  }
  return (
    <Section title="Backup" desc="Download everything (recipes, meal plans, lists and chores) as a file you keep.">
      <button type="button" className="btn-soft" onClick={() => void save()}><Download size={16} aria-hidden /> Download backup</button>
    </Section>
  );
}

function Sharing() {
  const account = useAccount();
  const [removing, setRemoving] = useState<Member | null>(null);
  const [leaving, setLeaving] = useState(false);
  if (!account) {
    // the demo shows what sharing looks like, with made-up people
    const sample = [{ email: 'sam@example.com', role: 'Owner', you: true }, { email: 'alex@example.com', role: 'Member', you: false }];
    return (
      <Section title="Plan together" desc="Send your private link to the people you live with. They create their own login with it and join your home. Up to 4 people.">
        <div className="rounded-2xl bg-soft p-3">
          <p className="break-all font-mono text-sm">{window.location.origin}/?join=JOIN-DEMO-LINK</p>
          <p className="mt-2 text-sm text-muted">In your own planner, this is your real invite link, with Copy and Share buttons.</p>
        </div>
        <h3 className="mb-2 mt-5 font-sans text-sm font-semibold text-muted">People in this planner</h3>
        <ul className="divide-y divide-line">
          {sample.map((m) => (
            <li key={m.email} className="flex items-center gap-3 py-2">
              <span className="grid h-9 w-9 place-items-center rounded-full border border-line font-display text-lg" aria-hidden>{m.email[0].toUpperCase()}</span>
              <span className="min-w-0 flex-1"><span className="block truncate">{m.email}{m.you && <span className="text-muted"> (you)</span>}</span><span className="text-xs text-muted">{m.role}</span></span>
            </li>
          ))}
        </ul>
      </Section>
    );
  }
  const link = inviteLink(account.inviteCode);
  const isOwner = account.role === 'owner';
  const call = async (fn: string, args: Record<string, unknown>, done: string) => {
    const { error } = await supabase().rpc(fn, args);
    if (error) toast('That didn\'t work. Check your connection and try again.');
    else { toast(done); await account.refresh(); }
  };
  return (
    <Section title="Plan together" desc="Send this private link to the people you live with. They create their own login with it and share the same meals, list and chores. Up to 4 people.">
      <div className="rounded-2xl bg-soft p-3">
        <p className="break-all font-mono text-sm">{link}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className="btn-primary px-4" onClick={() => copy(link, 'Invite link')}><Copy size={16} aria-hidden /> Copy link</button>
          {'share' in navigator && (
            <button type="button" className="btn-soft bg-surface px-4" onClick={() => navigator.share({ title: 'Join our home planner', text: `Join our home planner on Hometide. Your invite code: ${account.inviteCode}`, url: link }).catch(() => {})}>
              <Share2 size={16} aria-hidden /> Share
            </button>
          )}
        </div>
        <p className="mt-3 text-sm text-muted">Invite code: <strong className="font-mono text-ink">{account.inviteCode}</strong></p>
      </div>
      <h3 className="mb-2 mt-5 font-sans text-sm font-semibold text-muted">People in this planner</h3>
      <ul className="divide-y divide-line">
        {account.members.map((m) => (
          <li key={m.user_id} className="flex items-center gap-3 py-2">
            <span className="grid h-9 w-9 place-items-center rounded-full border border-line font-display text-lg" aria-hidden>{m.email[0]?.toUpperCase()}</span>
            <span className="min-w-0 flex-1"><span className="block truncate">{m.email}{m.me && <span className="text-muted"> (you)</span>}</span><span className="text-xs text-muted">{m.role === 'owner' ? 'Owner' : 'Member'}</span></span>
            {isOwner && !m.me && <button type="button" className="btn-ghost px-3 text-sm" onClick={() => setRemoving(m)}><UserMinus size={16} aria-hidden /> Remove</button>}
          </li>
        ))}
      </ul>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="btn-ghost px-3 text-sm" onClick={() => call('new_invite_code', { w: account.weddingId }, 'New link made. The old one no longer works.')}><RefreshCw size={16} aria-hidden /> Make a new link</button>
        {!isOwner && <button type="button" className="btn-ghost px-3 text-sm text-warn" onClick={() => setLeaving(true)}>Leave this planner</button>}
      </div>
      <ConfirmSheet open={!!removing} onClose={() => setRemoving(null)} title="Remove from planner?" confirmLabel="Remove" danger
        onConfirm={async () => { const m = removing!; setRemoving(null); await call('remove_member', { w: account.weddingId, member: m.user_id }, 'Removed'); await call('new_invite_code', { w: account.weddingId }, 'Removed, and a new invite link was made'); }}>
        <p>{removing?.email} won't see or change this planner any more. We'll also make a new invite link so the old one stops working.</p>
      </ConfirmSheet>
      <ConfirmSheet open={leaving} onClose={() => setLeaving(false)} title="Leave this planner?" confirmLabel="Leave" danger
        onConfirm={async () => { setLeaving(false); await call('leave_wedding', { w: account.weddingId }, 'You left the planner'); }}>
        <p>You'll lose access to this plan. The others keep it. You can rejoin with a new invite link.</p>
      </ConfirmSheet>
    </Section>
  );
}

function Appearance() {
  const [theme, setTheme] = useState<'auto' | 'light' | 'dark'>(() => (store.get('hometide-theme') as 'auto' | 'dark') || 'light');
  useEffect(() => {
    if (theme === 'light') store.remove('hometide-theme'); else store.set('hometide-theme', theme);
    const dark = theme === 'dark' || (theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.classList.toggle('dark', dark);
  }, [theme]);
  return (
    <Section title="Appearance">
      <Segmented label="Theme" value={theme} onChange={setTheme} options={[{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }, { value: 'auto', label: 'Match phone' }]} />
    </Section>
  );
}

export function SettingsPage() {
  const account = useAccount();
  const { isDemo } = useDbCtx();
  return (
    <div>
      <PageHeader eyebrow="Settings" title="Settings & sharing"><span className="lg:hidden"><SyncBadge /></span></PageHeader>
      <div className="space-y-5">
        <Sharing />
        <HomeDetails />
        <Backup />
        <Appearance />
        {account && (
          <Section title="Account">
            <p className="mb-3 text-sm">Signed in as <strong className="break-all">{account.email}</strong></p>
            <button type="button" className="btn-soft" onClick={() => account.signOut()}><LogOut size={16} aria-hidden /> Sign out</button>
          </Section>
        )}
        <p className="text-center text-sm text-muted">
          {isDemo && <><Link to="/" className="font-medium text-primary underline underline-offset-4">Sign in to your own planner</Link> · </>}
          <Link to="/privacy" className="underline underline-offset-4">Privacy</Link> · Hometide v1.0
        </p>
      </div>
    </div>
  );
}
