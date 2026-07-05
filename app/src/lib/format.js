export function fmt(n) {
  return Number(n || 0).toLocaleString('en-US') + ' ₭';
}

export function nf(n) {
  return Number(n || 0).toLocaleString('en-US');
}

export function pad2(n) {
  return String(n).padStart(2, '0');
}

export function nowDateTime() {
  return new Date().toLocaleString('en-GB').replace(',', '');
}

export function nowDate() {
  return new Date().toLocaleDateString('en-GB');
}

export function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export function isoToDMY(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return d + '/' + m + '/' + y;
}

export function currentMonthKey() {
  const d = new Date();
  return d.getFullYear() + '-' + pad2(d.getMonth() + 1);
}

// parses "DD/MM/YYYY HH:MM:SS" (nowDateTime format) into a Date
export function parseDMYDateTime(str) {
  if (!str) return null;
  const [datePart, timePart] = str.split(' ');
  const [d, m, y] = (datePart || '').split('/').map(Number);
  if (!d || !m || !y) return null;
  const [hh = 0, mm = 0, ss = 0] = (timePart || '').split(':').map(Number);
  return new Date(y, m - 1, d, hh, mm, ss);
}
