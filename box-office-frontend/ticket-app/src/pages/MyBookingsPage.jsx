import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errorMessage } from '../api/client';
import DateTile from '../components/DateTile';
import EmptyState from '../components/EmptyState';
import PageHeader from '../components/PageHeader';
import { useToast } from '../components/Toast';
import { formatDateTime, formatMoney, hasStarted, parseApiDate } from '../utils/format';
import { useNow } from '../utils/useNow';

export default function MyBookingsPage() {
  const notify = useToast();
  const now = useNow();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelling, setCancelling] = useState(() => new Set());

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/api/bookings/me');
      setBookings([...data].sort((a, b) => parseApiDate(b.booked_at) - parseApiDate(a.booked_at)));
      setError('');
    } catch (err) {
      setError(errorMessage(err));
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const cancel = async (id) => {
    setCancelling((set) => new Set(set).add(id));
    try {
      const { data } = await api.post(`/api/bookings/${id}/cancel`);
      setBookings((list) => list.map((booking) => (booking.id === id ? data : booking)));
      notify('Booking cancelled. The seats have been released.');
    } catch (err) {
      notify(errorMessage(err), 'error');
      load();
    }
    setCancelling((set) => {
      const next = new Set(set);
      next.delete(id);
      return next;
    });
  };

  const active = bookings.filter((b) => b.status === 'confirmed' && !hasStarted(b.event.date_time, now));
  const history = bookings.filter((b) => !active.includes(b));

  const renderTicket = (booking) => {
    const confirmed = booking.status === 'confirmed';
    const cancellable = confirmed && !hasStarted(booking.event.date_time, now);
    return (
      <li key={booking.id} className="card flex flex-col gap-5 p-5 md:flex-row md:items-center">
        <div className="flex min-w-0 flex-1 items-start gap-4">
          <DateTile value={booking.event.date_time} muted={!cancellable} />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="break-words text-lg font-semibold">{booking.event.name}</h3>
              <span className={`badge ${confirmed ? 'bg-accent-soft text-accent' : 'bg-off-soft text-off'}`}>{booking.status}</span>
            </div>
            <p className="mt-1 text-sm text-muted">{booking.event.venue}</p>
            <p className="text-sm text-muted">{formatDateTime(booking.event.date_time)}</p>
            <p className="mt-2 text-xs text-muted">
              Ticket #{String(booking.id).padStart(5, '0')}, {booking.event.event_code}, booked {formatDateTime(booking.booked_at)}
            </p>
          </div>
        </div>
        <div className="flex items-center justify-between gap-6 border-t border-line pt-4 md:border-t-0 md:pt-0">
          <div className="md:text-right">
            <p className={`text-xl font-bold ${confirmed ? '' : 'text-off line-through'}`}>{formatMoney(booking.total_price)}</p>
            <p className="text-xs text-muted">
              {booking.tickets} ticket{booking.tickets === 1 ? '' : 's'}
            </p>
          </div>
          <div className="flex justify-end md:w-40">
            {cancellable && (
              <button type="button" className="btn-secondary" disabled={cancelling.has(booking.id)} onClick={() => cancel(booking.id)}>
                {cancelling.has(booking.id) ? 'Cancelling...' : 'Cancel booking'}
              </button>
            )}
          </div>
        </div>
      </li>
    );
  };

  return (
    <>
      <PageHeader title="My bookings" description="Your tickets, past and upcoming." />

      {error && <p role="alert" className="alert mb-4 whitespace-pre-line">{error}</p>}
      {loading && bookings.length === 0 && <p className="text-sm text-muted">Loading bookings</p>}
      {!loading && !error && bookings.length === 0 && (
        <EmptyState title="No tickets yet">
          <Link to="/" className="btn-primary mt-3">Browse events</Link>
        </EmptyState>
      )}

      {[['Upcoming', active], ['Past and cancelled', history]].map(
        ([heading, list]) =>
          list.length > 0 && (
            <section key={heading} className="mb-8">
              <h2 className="mb-3 text-sm font-semibold text-muted">{heading}</h2>
              <ul className="space-y-3">{list.map(renderTicket)}</ul>
            </section>
          ),
      )}
    </>
  );
}
