const currency = import.meta.env.VITE_CURRENCY || 'INR';
const money = new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
  style: 'currency',
  currency,
  trailingZeroDisplay: 'stripIfInteger',
});

const HAS_ZONE = /(Z|[+-]\d{2}:?\d{2})$/i;

/**
 * API timestamps without a zone are read as UTC (the usual FastAPI + SQLite case).
 * If your backend stores local time instead, remove the appended "Z".
 */
export const parseApiDate = (value) => new Date(HAS_ZONE.test(value) ? value : `${value}Z`);

export const formatMoney = (value) => money.format(value);

export const formatDateTime = (value) =>
  parseApiDate(value).toLocaleString('en-GB', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

export const hasStarted = (value, now = Date.now()) => parseApiDate(value).getTime() <= now;

/** API timestamp -> value for <input type="datetime-local"> in the viewer's time zone. */
export const toInputDateTime = (value) => {
  const date = parseApiDate(value);
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
};

export const dayAndMonth = (value) => {
  const date = parseApiDate(value);
  return { day: date.getDate(), month: date.toLocaleString('en-GB', { month: 'short' }) };
};
