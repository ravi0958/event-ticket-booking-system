import { dayAndMonth } from '../utils/format';

export default function DateTile({ value, muted = false }) {
  const { day, month } = dayAndMonth(value);
  return (
    <div aria-hidden="true" className={`flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl ${muted ? 'bg-off-soft text-off' : 'bg-accent-soft text-accent'}`}>
      <span className="text-xl font-bold leading-none">{day}</span>
      <span className="mt-1 text-xs font-semibold">{month}</span>
    </div>
  );
}
