import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

import CountdownTimer from './CountdownTimer.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { placeBid } from '../services/bidService.js';
import { formatMoney } from '../utils/format.js';

function Banner({ children }) {
  return (
    <div className="mt-4 rounded-lg border border-accent-line bg-accent-soft px-4 py-3.5 text-[13.5px]">
      {children}
    </div>
  );
}

export default function BidPanel({ auction, bidCount, ended, onBidPlaced, onEnded, winnerBanner }) {
  const { user, isAuthenticated } = useAuth();
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState(null); // { type: 'error' | 'ok', text }
  const [submitting, setSubmitting] = useState(false);

  const priceRef = useRef(null);
  const prevBid = useRef(auction.currentBid);

  useEffect(() => {
    if (auction.currentBid !== prevBid.current && priceRef.current) {
      const el = priceRef.current;
      el.classList.remove('animate-flash');
      void el.offsetWidth;
      el.classList.add('animate-flash');
    }
    prevBid.current = auction.currentBid;
  }, [auction.currentBid]);

  const isSeller = user && String(user.id) === String(auction.sellerId);
  const minBid = auction.currentBid + 1;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setNote(null);
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= auction.currentBid) {
      setNote({ type: 'error', text: `Enter more than ${formatMoney(auction.currentBid)}.` });
      return;
    }
    setSubmitting(true);
    try {
      const result = await placeBid(auction._id, value);
      onBidPlaced({ currentBid: result.currentBid, leaderboard: result.leaderboard });
      setNote({ type: 'ok', text: 'Bid placed.' });
      setAmount('');
    } catch (err) {
      setNote({ type: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mt-2 rounded-2xl border border-hair bg-surface p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div ref={priceRef} className="font-serif text-[2.4rem] leading-none">
            {formatMoney(auction.currentBid)}
          </div>
          <div className="mt-1.5 text-[12px] tracking-[0.04em] text-ink-mute">
            {bidCount} {bidCount === 1 ? 'bid' : 'bids'} placed
          </div>
        </div>
        <div className="text-right">
          <div className="text-[10.5px] uppercase tracking-[0.13em] text-ink-mute">
            {ended ? 'Status' : 'Closes in'}
          </div>
          <CountdownTimer
            endTime={auction.endTime}
            closed={ended}
            onEnd={onEnded}
            className="mt-0.5 block text-ink"
          />
        </div>
      </div>

      {ended ? (
        <Banner>
          {winnerBanner ||
            `This auction has closed. Final price ${formatMoney(auction.currentBid)}.`}
        </Banner>
      ) : !isAuthenticated ? (
        <Link to="/account" className="btn btn-solid btn-block mt-5">
          Sign in to bid
        </Link>
      ) : isSeller ? (
        <Banner>You listed this lot, so you can&apos;t bid on it.</Banner>
      ) : (
        <>
          <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-2.5 sm:flex-row">
            <label className="flex flex-1 items-center gap-2 rounded-lg border border-hair bg-elevated px-3.5 focus-within:border-accent-line">
              <span className="text-ink-mute">$</span>
              <input
                name="amount"
                type="number"
                min={minBid}
                step="1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder={`${minBid.toLocaleString('en-US')} or more`}
                required
                className="w-full bg-transparent py-3 tabular-nums text-ink outline-none"
              />
            </label>
            <button type="submit" disabled={submitting} className="btn btn-solid">
              {submitting ? 'Placing…' : 'Place bid ↗'}
            </button>
          </form>
          {note && (
            <div
              className={`mt-3 min-h-[18px] text-[12.5px] ${
                note.type === 'error' ? 'text-danger' : 'text-ok'
              }`}
            >
              {note.text}
            </div>
          )}
        </>
      )}
    </div>
  );
}
