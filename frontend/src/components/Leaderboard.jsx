import { formatMoney } from '../utils/format.js';

export default function Leaderboard({ rows = [] }) {
  return (
    <div className="mt-10">
      <h3 className="mb-3.5 font-serif text-[1.3rem]">Leaderboard</h3>
      <ul className="list-none p-0">
        {rows.length === 0 ? (
          <li className="py-3.5 text-[13.5px] text-ink-mute">No bids yet — be the first.</li>
        ) : (
          rows.map((row, i) => (
            <li
              key={row.bidId ?? `${row.bidder}-${row.amount}`}
              className={`grid grid-cols-[28px_1fr_auto] items-center gap-3.5 border-b border-hair py-3.5 ${
                i === 0 ? 'text-accent' : ''
              }`}
            >
              <span className={`font-serif ${i === 0 ? 'text-accent' : 'text-ink-mute'}`}>
                {i + 1}
              </span>
              <span className={i === 0 ? 'text-ink' : 'text-ink-dim'}>{row.bidder}</span>
              <span
                className={`tabular-nums tracking-[0.03em] ${i === 0 ? 'font-semibold text-accent' : ''}`}
              >
                {formatMoney(row.amount)}
              </span>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
