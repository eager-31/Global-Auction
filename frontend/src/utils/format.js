export function formatMoney(amount) {
  return '$' + Number(amount || 0).toLocaleString('en-US');
}

// ms -> "01h 42m" / "12m 05s" / "42s" / "Closed"
export function formatRemaining(ms) {
  if (ms <= 0) return 'Closed';
  const total = Math.floor(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n) => String(n).padStart(2, '0');
  if (h > 0) return `${pad(h)}h ${pad(m)}m`;
  if (m > 0) return `${pad(m)}m ${pad(s)}s`;
  return `${pad(s)}s`;
}

export function shortId(id = '') {
  return String(id).slice(-4).toUpperCase();
}
