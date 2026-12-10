import { Check, ChevronLeft, ChevronRight } from 'lucide-react';
import type { MealSlot } from '@/db/types';
import { weekLabel } from '@/lib/format';
import { useWeek } from '@/hooks/useWeek';

export const SLOT_LABEL: Record<MealSlot, string> = { breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner', snack: 'Snack' };

/** A round tick box: big enough to hit with a thumb in the shop. */
export function CheckButton({ checked, onToggle, label }: { checked: boolean; onToggle: () => void; label: string }) {
  return (
    <button type="button" role="checkbox" aria-checked={checked} aria-label={label} onClick={onToggle}
      className="-m-2 grid min-h-tap min-w-tap shrink-0 place-items-center rounded-full">
      <span className="check" aria-checked={checked}>{checked && <Check size={16} strokeWidth={3} aria-hidden />}</span>
    </button>
  );
}

export function WeekNav() {
  const { start, offset, setOffset } = useWeek();
  return (
    <div className="no-print flex items-center gap-1 rounded-full border border-line bg-surface p-1">
      <button type="button" className="btn-ghost min-w-tap px-2" aria-label="Previous week" onClick={() => setOffset(offset - 1)}><ChevronLeft size={18} aria-hidden /></button>
      <button type="button" className="min-w-[132px] px-1 text-center text-sm font-medium" onClick={() => setOffset(0)} title="Back to this week">
        {offset === 0 ? 'This week' : offset === 1 ? 'Next week' : offset === -1 ? 'Last week' : weekLabel(start)}
        {Math.abs(offset) <= 1 && <span className="block text-xs font-normal text-muted">{weekLabel(start)}</span>}
      </button>
      <button type="button" className="btn-ghost min-w-tap px-2" aria-label="Next week" onClick={() => setOffset(offset + 1)}><ChevronRight size={18} aria-hidden /></button>
    </div>
  );
}

export function WhoPill({ who }: { who: string }) {
  if (!who) return null;
  return <span className="shrink-0 rounded-full bg-soft px-2 py-0.5 text-xs font-medium text-primary">{who}</span>;
}
