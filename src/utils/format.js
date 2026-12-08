export function formatRupiah(amount) {
  return 'Rp ' + amount.toLocaleString('id-ID');
}

export function parseDate(isoString) {
  const [y, m, d] = isoString.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function formatDate(date) {
  return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
}