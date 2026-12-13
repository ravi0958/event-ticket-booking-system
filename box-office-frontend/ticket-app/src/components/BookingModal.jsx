import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CircleCheck, Minus, Plus } from 'lucide-react';
import api, { errorMessage } from '../api/client';
import { formatDateTime, formatMoney, hasStarted } from '../utils/format';
import DateTile from './DateTile';
import Modal from './Modal';

function Summary({ event, children }) {
  return (
    <div className="rounded-xl bg-canvas p-4">
      <div className="flex items-center gap-3">
        <DateTile value={event.date_time} />
        <div className="min-w-0">
          <p className="break-words font-semibold">{event.name}</p>
          <p className="truncate text-sm text-muted">{event.venue}</p>
          <p className="text-xs text-muted">{formatDateTime(event.date_time)}</p>
        </div>
      </div>
      <dl className="mt-4 space-y-1 border-t border-line pt-3 text-sm">{children}</dl>
    </div>
  );
}

const Row = ({ label, value, strong }) => (
  <div className="flex items-baseline justify-between gap-4">
    <dt className="text-muted">{label}</dt>
    <dd className={strong ? 'text-xl font-bold' : 'font-medium'}>{value}</dd>
  </div>
);

export default function BookingModal({ event, onClose, onBooked, onFailed }) {
  const [quantity, setQuantity] = useState(1);
  const [booking, setBooking] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const max = event.seats_available;
  // Availability can drop after a refresh, so clamp on every render.
  const tickets = Math.min(Math.max(quantity, 1), Math.max(max, 1));
  const unavailable = max === 0 || hasStarted(event.date_time);

  const confirm = async () => {
    setBusy(true);
    setError('');
    try {
      const { data } = await api.post(`/api/events/${event.id}/book`, { tickets });
      setBooking(data);
      onBooked(data);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
      onFailed();
    }
  };

  if (booking) {
    return (
      <Modal title="You are booked" onClose={onClose}>
        <Summary event={event}>
          <Row label="Ticket" value={`Ticket #${String(booking.id).padStart(5, '0')}`} />
          <Row label="Tickets" value={booking.tickets} />
          <Row label="Total paid" value={formatMoney(booking.total_price)} strong />
        </Summary>
        <p className="mt-4 flex items-start gap-2 text-sm text-muted">
          <CircleCheck size={18} strokeWidth={1.5} className="shrink-0 text-accent" />
          Saved to My Bookings. You can cancel it until the event starts.
        </p>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <button type="button" className="btn-secondary" onClick={onClose}>Keep browsing</button>
          <Link to="/bookings" className="btn-primary">View my bookings</Link>
        </div>
      </Modal>
    );
  }

  return (
    <Modal title="Book tickets" onClose={onClose}>
      <Summary event={event}>
        <Row label="Price per ticket" value={formatMoney(event.ticket_price)} />
        <Row label="Total" value={formatMoney(event.ticket_price * tickets)} strong />
      </Summary>

      <div className="mt-5 flex items-center justify-between gap-4">
        <div>
          <p className="text-sm font-semibold">Tickets</p>
          <p className="text-xs text-muted">{max} available</p>
        </div>
        <div className="flex items-center gap-1">
          <button type="button" className="btn-icon" aria-label="Remove a ticket" disabled={tickets <= 1} onClick={() => setQuantity(tickets - 1)}>
            <Minus size={16} strokeWidth={1.5} />
          </button>
          <output aria-live="polite" className="w-12 text-center text-lg font-bold">{tickets}</output>
          <button type="button" className="btn-icon" aria-label="Add a ticket" disabled={tickets >= max} onClick={() => setQuantity(tickets + 1)}>
            <Plus size={16} strokeWidth={1.5} />
          </button>
        </div>
      </div>

      {error && <p role="alert" className="alert mt-4 whitespace-pre-line">{error}</p>}
      <button type="button" className="btn-primary mt-6 w-full" disabled={busy || unavailable} onClick={confirm}>
        {busy ? 'Booking...' : 'Confirm booking'}
      </button>
    </Modal>
  );
}
