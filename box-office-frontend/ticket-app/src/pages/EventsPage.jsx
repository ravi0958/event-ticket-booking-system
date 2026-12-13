import { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import api, { errorMessage } from '../api/client';
import BookingModal from '../components/BookingModal';
import EventCard from '../components/EventCard';
import EmptyState from '../components/EmptyState';
import PageHeader from '../components/PageHeader';
import { useNow } from '../utils/useNow';

const EMPTY = { name: '', venue: '', category: '', start_date: '', end_date: '', min_price: '', max_price: '' };

const rangeError = ({ start_date, end_date, min_price, max_price }) => {
  if (start_date && end_date && start_date > end_date) return 'Start date is after end date.';
  if (min_price && max_price && Number(min_price) > Number(max_price)) return 'Minimum price is above maximum price.';
  return '';
};

export default function EventsPage() {
  const now = useNow();
  const [filters, setFilters] = useState(EMPTY);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selection, setSelection] = useState(null);
  const [showMore, setShowMore] = useState(false);
  const request = useRef(null);

  const invalid = rangeError(filters);

  const load = useCallback(async () => {
    if (rangeError(filters)) return;
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;

    const params = Object.fromEntries(
      Object.entries(filters)
        .map(([key, value]) => [key, value.trim()])
        .filter(([, value]) => value !== ''),
    );
    const path = Object.keys(params).length ? '/api/events/search' : '/api/events';

    setLoading(true);
    try {
      const { data } = await api.get(path, { params, signal: controller.signal });
      setEvents(data);
      setError('');
    } catch (err) {
      if (controller.signal.aborted) return;
      setError(errorMessage(err));
    }
    setLoading(false);
  }, [filters]);

  // Debounced so typing does not fire a request per keystroke.
  useEffect(() => {
    const id = setTimeout(load, 300);
    return () => {
      clearTimeout(id);
      request.current?.abort();
    };
  }, [load]);

  const bind = (key) => ({
    className: 'input',
    value: filters[key],
    onChange: (e) => setFilters((current) => ({ ...current, [key]: e.target.value })),
  });

  // The snapshot keeps the modal open if a refresh no longer lists the event.
  const selected = selection && (events.find((event) => event.id === selection.id) ?? selection);

  const filtering = Object.values(filters).some((value) => value !== '');
  const moreCount = ['venue', 'start_date', 'end_date', 'min_price', 'max_price'].filter((key) => filters[key]).length;

  return (
    <>
      <PageHeader title="Upcoming events" description="Find something to go to and book your seats." />

      <form role="search" onSubmit={(e) => e.preventDefault()} className="card mb-6 p-3">
        <div className="flex flex-wrap items-center gap-3">
          <label className="relative min-w-[14rem] flex-1">
            <span className="sr-only">Name</span>
            <Search size={18} strokeWidth={1.5} className="pointer-events-none absolute left-3.5 top-[13px] text-muted" />
            <input {...bind('name')} className="input pl-10" placeholder="Search by event name" />
          </label>
          <div role="group" aria-label="Category" className="flex flex-wrap gap-1 rounded-xl bg-off-soft p-1">
            {['', 'concert', 'conference', 'sports', 'theatre'].map((category) => (
              <button
                key={category}
                type="button"
                aria-pressed={filters.category === category}
                onClick={() => setFilters((current) => ({ ...current, category }))}
                className="h-9 rounded-lg px-3 text-sm font-medium capitalize text-muted transition-colors hover:text-ink aria-pressed:bg-surface aria-pressed:text-ink aria-pressed:shadow-sm"
              >
                {category || 'All'}
              </button>
            ))}
          </div>
          <button type="button" className="btn-secondary" aria-expanded={showMore} onClick={() => setShowMore((open) => !open)}>
            <SlidersHorizontal size={16} strokeWidth={1.5} />
            Filters{moreCount > 0 && <span className="badge bg-accent-soft py-0.5 text-accent">{moreCount}</span>}
          </button>
          {filtering && (
            <button type="button" className="btn-secondary" onClick={() => setFilters(EMPTY)}>
              <RotateCcw size={16} strokeWidth={1.5} />
              Reset
            </button>
          )}
        </div>
        {showMore && (
          <div className="mt-3 grid grid-cols-2 gap-3 border-t border-line pt-3 md:grid-cols-5">
            <label className="col-span-2 md:col-span-1">
              <span className="label">Venue</span>
              <input {...bind('venue')} placeholder="Any venue" />
            </label>
            <label>
              <span className="label">From</span>
              <input {...bind('start_date')} type="date" />
            </label>
            <label>
              <span className="label">To</span>
              <input {...bind('end_date')} type="date" />
            </label>
            <label>
              <span className="label">Min price</span>
              <input {...bind('min_price')} type="number" min="0" max="10000000" />
            </label>
            <label>
              <span className="label">Max price</span>
              <input {...bind('max_price')} type="number" min="0" max="10000000" />
            </label>
          </div>
        )}
        {invalid && <p role="alert" className="alert mt-3">{invalid}</p>}
      </form>

      {error && (
        <div role="alert" className="alert mb-6 flex items-center justify-between gap-3">
          <span className="whitespace-pre-line">{error}</span>
          <button type="button" className="btn-secondary" onClick={load}>Retry</button>
        </div>
      )}

      <p aria-live="polite" className="mb-4 text-sm text-muted">
        {loading ? 'Loading events' : `${events.length} event${events.length === 1 ? '' : 's'}`}
      </p>

      {!loading && !error && events.length === 0 && (
        <EmptyState title="No events found">{filtering ? 'Try fewer filters, or reset them.' : 'New events will show up here.'}</EmptyState>
      )}

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {events.map((event) => (
          <EventCard key={event.id} event={event} now={now} onBook={setSelection} />
        ))}
      </div>

      {selected && (
        <BookingModal key={selected.id} event={selected} onClose={() => setSelection(null)} onBooked={load} onFailed={load} />
      )}
    </>
  );
}
