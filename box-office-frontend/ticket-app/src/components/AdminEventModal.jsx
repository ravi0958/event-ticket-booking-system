import { useState } from 'react';
import api, { errorMessage } from '../api/client';
import { toInputDateTime } from '../utils/format';
import Modal from './Modal';

const CATEGORIES = ['concert', 'conference', 'sports', 'theatre'];

const toForm = (event) => ({
  event_code: event?.event_code ?? '',
  name: event?.name ?? '',
  venue: event?.venue ?? '',
  category: event?.category ?? CATEGORIES[0],
  date_time: event ? toInputDateTime(event.date_time) : '',
  ticket_price: event ? String(event.ticket_price) : '',
  seats_available: event ? String(event.seats_available) : '',
});

const serialise = (key, value) => {
  if (key === 'date_time') return new Date(value).toISOString();
  if (key === 'ticket_price' || key === 'seats_available') return Number(value);
  return value.trim();
};

/** Creates an event, or edits one when `event` is given. */
export default function AdminEventModal({ event, onClose, onSaved }) {
  const [initial] = useState(() => toForm(event));
  const [form, setForm] = useState(initial);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Keeps a category that exists on the event but is not one of the presets.
  const categories = CATEGORIES.includes(initial.category) ? CATEGORIES : [...CATEGORIES, initial.category];

  const field = (name) => ({
    id: name,
    name,
    required: true,
    className: 'input',
    value: form[name],
    onChange: (e) => setForm((current) => ({ ...current, [name]: e.target.value })),
  });

  const submit = async (e) => {
    e.preventDefault();
    // On edit, send only changed fields so seats sold in the meantime are not overwritten.
    const keys = Object.keys(form).filter((key) => !event || form[key] !== initial[key]);
    if (keys.length === 0) return onClose();
    setBusy(true);
    setError('');
    try {
      const body = Object.fromEntries(keys.map((key) => [key, serialise(key, form[key])]));
      if (event) await api.put(`/api/events/${event.id}`, body);
      else await api.post('/api/events', body);
      onSaved(event ? 'Event updated.' : 'Event created.');
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <Modal title={event ? 'Edit event' : 'Create event'} onClose={onClose}>
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        {error && <p role="alert" className="alert whitespace-pre-line sm:col-span-2">{error}</p>}
        <label>
          <span className="label">Event code</span>
          <input {...field('event_code')} maxLength={50} />
        </label>
        <label>
          <span className="label">Category</span>
          <select {...field('category')}>
            {categories.map((category) => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>
        </label>
        <label className="sm:col-span-2">
          <span className="label">Name</span>
          <input {...field('name')} maxLength={200} />
        </label>
        <label className="sm:col-span-2">
          <span className="label">Venue</span>
          <input {...field('venue')} maxLength={200} />
        </label>
        <label className="sm:col-span-2">
          <span className="label">Date and time</span>
          <input {...field('date_time')} type="datetime-local" />
        </label>
        <label>
          <span className="label">Ticket price</span>
          <input {...field('ticket_price')} type="number" min="0" step="0.01" />
        </label>
        <label>
          <span className="label">Seats available</span>
          <input {...field('seats_available')} type="number" min="0" max="1000000" step="1" />
        </label>
        <div className="flex justify-end gap-2 sm:col-span-2">
          <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={busy}>
            {busy ? 'Saving...' : event ? 'Save changes' : 'Create event'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
