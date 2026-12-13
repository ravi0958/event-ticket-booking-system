import { Clock, MapPin } from 'lucide-react';
import { formatDateTime, formatMoney, hasStarted } from '../utils/format';
import DateTile from './DateTile';

const LOW_SEATS = 10;

const seatStatus = (seats) => {
  if (seats === 0) return ['No seats left', 'text-off'];
  if (seats <= LOW_SEATS) return [`Only ${seats} left`, 'text-warn'];
  return [`${seats} seats left`, 'text-accent'];
};

export default function EventCard({ event, now, onBook }) {
  const started = hasStarted(event.date_time, now);
  const soldOut = event.seats_available === 0;
  const [seatText, seatStyle] = seatStatus(event.seats_available);
  const action = soldOut ? 'SOLD OUT' : started ? 'EVENT STARTED' : 'Book';

  return (
    <article className="card flex flex-col p-5 transition-shadow hover:shadow-lift">
      <div className="flex items-start justify-between gap-3">
        <DateTile value={event.date_time} muted={soldOut || started} />
        <span className="badge bg-off-soft text-off">{event.category}</span>
      </div>

      <h3 className="mt-4 line-clamp-2 break-words text-lg font-semibold leading-7" title={event.name}>
        {event.name}
      </h3>
      <ul className="mt-2 space-y-1.5 text-sm text-muted">
        <li className="flex items-center gap-2">
          <MapPin size={16} strokeWidth={1.5} className="shrink-0" />
          <span className="truncate">{event.venue}</span>
        </li>
        <li className="flex items-center gap-2">
          <Clock size={16} strokeWidth={1.5} className="shrink-0" />
          {formatDateTime(event.date_time)}
        </li>
      </ul>
      <p className="mb-4 mt-3 text-xs text-muted">{event.event_code}</p>

      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <div>
          <p className="text-xl font-bold">{formatMoney(event.ticket_price)}</p>
          <p className={`text-xs font-medium ${seatStyle}`}>{seatText}</p>
        </div>
        <button type="button" className="btn-primary min-w-[6.5rem]" disabled={soldOut || started} onClick={() => onBook(event)}>
          {action}
        </button>
      </div>
    </article>
  );
}
