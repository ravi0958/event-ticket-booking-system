import { useCallback, useEffect, useState } from 'react';
import { Armchair, Pencil, Plus, Trash2 } from 'lucide-react';
import api, { errorMessage } from '../api/client';
import AdminEventModal from '../components/AdminEventModal';
import Modal from '../components/Modal';
import PageHeader from '../components/PageHeader';
import { useToast } from '../components/Toast';
import { formatDateTime, formatMoney } from '../utils/format';

function AddSeatsModal({ event, onClose, onSaved }) {
  const [seats, setSeats] = useState('1');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api.post(`/api/events/${event.id}/add-seats`, { seats: Number(seats) });
      onSaved(`Added ${seats} seat(s) to ${event.name}.`);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <Modal title="Add seats" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <p className="text-sm text-muted">
          {event.name}: <span>{event.seats_available}</span> seats available now.
        </p>
        {error && <p role="alert" className="alert whitespace-pre-line">{error}</p>}
        <label className="block">
          <span className="label">Seats to add</span>
          <input className="input" type="number" min="1" max="1000000" step="1" required autoFocus value={seats} onChange={(e) => setSeats(e.target.value)} />
        </label>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={busy}>Add seats</button>
        </div>
      </form>
    </Modal>
  );
}

function DeleteModal({ event, onClose, onSaved }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const remove = async () => {
    setBusy(true);
    setError('');
    try {
      await api.delete(`/api/events/${event.id}`);
      onSaved('Event deleted.');
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <Modal title="Delete event" onClose={onClose}>
      <p className="text-sm">
        Delete <strong>{event.name}</strong> (<span>{event.event_code}</span>)? This cannot be undone.
      </p>
      {error && <p role="alert" className="alert mt-4 whitespace-pre-line">{error}</p>}
      <div className="mt-5 flex justify-end gap-2">
        <button type="button" className="btn-secondary" onClick={onClose}>Keep event</button>
        <button type="button" className="btn-danger" disabled={busy} onClick={remove}>Delete event</button>
      </div>
    </Modal>
  );
}

const DIALOGS = { create: AdminEventModal, edit: AdminEventModal, seats: AddSeatsModal, delete: DeleteModal };

export default function AdminPage() {
  const notify = useToast();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dialog, setDialog] = useState(null); // { type, event }

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/api/events');
      setEvents(data);
      setError('');
    } catch (err) {
      setError(errorMessage(err));
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const saved = (message) => {
    setDialog(null);
    notify(message);
    load();
  };

  const actions = [
    { type: 'edit', label: 'Edit', icon: Pencil },
    { type: 'seats', label: 'Add seats', icon: Armchair },
    { type: 'delete', label: 'Delete', icon: Trash2 },
  ];
  const Dialog = dialog && DIALOGS[dialog.type];

  return (
    <>
      <PageHeader
        title="Admin console"
        description="Create and manage events."
        action={
          <button type="button" className="btn-primary" onClick={() => setDialog({ type: 'create' })}>
            <Plus size={16} strokeWidth={1.5} />
            Create event
          </button>
        }
      />

      {error && <p role="alert" className="alert mb-4 whitespace-pre-line">{error}</p>}

      <dl className="mb-5 grid grid-cols-3 gap-3 sm:gap-5">
        {[
          ['Events listed', events.length],
          ['Seats open', events.reduce((sum, event) => sum + event.seats_available, 0)],
          ['Sold out', events.filter((event) => event.seats_available === 0).length],
        ].map(([label, value]) => (
          <div key={label} className="card p-4 sm:p-5">
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="mt-1 text-2xl font-bold">{loading && events.length === 0 ? '-' : value}</dd>
          </div>
        ))}
      </dl>

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[52rem] text-left text-sm">
          <thead>
            <tr className="border-b border-line bg-canvas text-xs text-muted">
              {['Code', 'Event', 'Category', 'Date', 'Price', 'Seats', 'Actions'].map((heading) => (
                <th key={heading} scope="col" className="px-4 py-3 font-semibold">{heading}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {events.map((event) => (
              <tr key={event.id} className="border-b border-line last:border-0 hover:bg-canvas/60">
                <td className="px-4 py-3 text-muted">{event.event_code}</td>
                <td className="px-4 py-3">
                  <p className="font-semibold">{event.name}</p>
                  <p className="text-xs text-muted">{event.venue}</p>
                </td>
                <td className="px-4 py-3 capitalize">{event.category}</td>
                <td className="px-4 py-3 text-muted">{formatDateTime(event.date_time)}</td>
                <td className="px-4 py-3">{formatMoney(event.ticket_price)}</td>
                <td className="px-4 py-3">{event.seats_available}</td>
                <td className="px-4 py-3">
                  <div className="flex gap-1">
                    {actions.map(({ type, label, icon: Icon }) => (
                      <button key={type} type="button" className="btn-icon" title={label} aria-label={`${label}: ${event.name}`} onClick={() => setDialog({ type, event })}>
                        <Icon size={16} strokeWidth={1.5} />
                      </button>
                    ))}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {events.length === 0 && (
          <p className="p-8 text-center text-muted">{loading ? 'Loading events' : 'No upcoming events.'}</p>
        )}
      </div>

      {Dialog && <Dialog event={dialog.event} onClose={() => setDialog(null)} onSaved={saved} />}
    </>
  );
}
