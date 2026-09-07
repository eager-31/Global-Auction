import { formatMoney } from '../utils/format.js';

function Stat({ value, label, first }) {
  return (
    <div className={`border-hair px-0 py-7 sm:px-6 ${first ? '' : 'sm:border-l'}`}>
      <div className="font-serif text-[1.9rem] font-medium">{value}</div>
      <div className="mt-1 text-[10.5px] uppercase tracking-[0.16em] text-ink-mute">{label}</div>
    </div>
  );
}

export default function StatsSection({ auctions }) {
  const live = auctions.length;
  const value = auctions.reduce((sum, a) => sum + (a.currentBid || 0), 0);

  return (
    <section className="shell">
      <div className="grid grid-cols-2 border-y border-hair sm:grid-cols-4">
        <Stat first value={live} label="Lots live now" />
        <Stat value={formatMoney(value)} label="Value in bidding" />
        <Stat value="Live" label="Real-time updates" />
        <Stat value="Global" label="Open to everyone" />
      </div>
    </section>
  );
}
