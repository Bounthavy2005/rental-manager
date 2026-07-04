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
