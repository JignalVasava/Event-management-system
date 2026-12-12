export function formatCurrencyINR(amount) {
  const num = Number(amount ?? 0);
  if (num === 0) return 'Free';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: Number.isInteger(num) ? 0 : 2,
  }).format(num);
}

export function formatEventDateTime(isoString) {
  if (!isoString) return 'TBA';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return 'TBA';
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function formatEventDateShort(isoString) {
  if (!isoString) return 'TBA';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return 'TBA';
  return new Intl.DateTimeFormat(undefined, {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function isEventStarted(isoString, now = new Date()) {
  if (!isoString) return false;
  const eventMs = Date.parse(isoString);
  if (Number.isNaN(eventMs)) return false;
  return now.getTime() >= eventMs;
}

export function toLocalDateTimeInputValue(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  const offsetMs = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

export function getApiErrorMessage(err, fallback = 'Something went wrong. Please try again.') {
  const data = err?.response?.data;
  if (data?.error?.details?.length) {
    return data.error.details.map((d) => d.message).join('. ');
  }
  if (data?.error?.message) {
    return data.error.message;
  }
  if (err?.message) {
    return err.message;
  }
  return fallback;
}
