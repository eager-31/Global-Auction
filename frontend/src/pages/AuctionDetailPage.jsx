import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import BidPanel from '../components/BidPanel.jsx';
import Leaderboard from '../components/Leaderboard.jsx';
import LiveBadge from '../components/LiveBadge.jsx';
import ProductImage from '../components/ProductImage.jsx';
import FavoriteButton from '../components/FavoriteButton.jsx';
import ErrorState from '../components/ErrorState.jsx';
import LoadingState from '../components/LoadingState.jsx';
import { useAuctionSocket } from '../hooks/useAuctionSocket.js';
import { useFavorites } from '../hooks/useFavorites.js';
import { getAuction } from '../services/auctionService.js';
import { categoryLabel } from '../utils/productImage.js';
import { formatMoney, shortId } from '../utils/format.js';

export default function AuctionDetailPage() {
  const { id } = useParams();
  const [auction, setAuction] = useState(null);
  const [bidCount, setBidCount] = useState(0);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [winnerBanner, setWinnerBanner] = useState('');
  const { isFavorite, toggle } = useFavorites();

  useEffect(() => {
    let cancelled = false;
    setStatus('loading');
    setWinnerBanner('');
    getAuction(id)
      .then((data) => {
        if (cancelled) return;
        setAuction(data);
        setBidCount(data.bidCount ?? 0);
        setStatus('ready');
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.message);
        setStatus('error');
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  const applyState = useCallback(({ currentBid, leaderboard }) => {
    setAuction((prev) => (prev ? { ...prev, currentBid, leaderboard } : prev));
  }, []);

  const handleSocketBid = useCallback(
    (data) => {
      applyState(data);
      setBidCount((n) => n + 1);
    },
    [applyState],
  );

  const handleClosed = useCallback((payload) => {
    setAuction((prev) =>
      prev
        ? { ...prev, status: 'closed', currentBid: payload?.finalBid ?? prev.currentBid }
        : prev,
    );
    setWinnerBanner(
      payload?.winner
        ? `Sold to ${payload.winner.username} for ${formatMoney(payload.winner.amount)}.`
        : 'Auction closed with no bids.',
    );
  }, []);

  const markLocalClose = useCallback(() => {
    setAuction((prev) => (prev && prev.status !== 'closed' ? { ...prev, status: 'closed' } : prev));
  }, []);

  useAuctionSocket(id, { onBidUpdate: handleSocketBid, onClosed: handleClosed });

  if (status === 'loading') {
    return (
      <div className="shell py-11">
        <LoadingState label="Loading auction…" />
      </div>
    );
  }
  if (status === 'error') {
    return (
      <div className="shell py-11">
        <ErrorState message={`Could not load this auction: ${error}`} />
      </div>
    );
  }

  const ended =
    auction.status === 'closed' || new Date(auction.endTime).getTime() <= Date.now();

  return (
    <div className="shell pb-24 pt-11">
      <Link to="/" className="text-[13px] text-ink-dim hover:text-ink">
        &#8592; All lots
      </Link>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:gap-[52px]">
        <div className="relative aspect-square overflow-hidden rounded-2xl border border-hair shadow-lift">
          <ProductImage auction={auction} className="absolute inset-0 h-full w-full object-cover" />
          <span className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-b from-[rgba(8,6,4,0.32)] via-transparent to-[rgba(8,6,4,0.5)]" />
          <LiveBadge ended={ended} />
          <FavoriteButton
            active={isFavorite(auction._id)}
            onToggle={() => toggle(auction._id)}
          />
          <span className="absolute bottom-3 left-3 z-20 rounded-full border border-hair bg-[rgba(11,10,8,0.55)] px-2.5 py-1.5 text-[10px] uppercase tracking-[0.14em] backdrop-blur-sm">
            {categoryLabel(auction.title, auction.description)}
          </span>
        </div>

        <div>
          <div className="flex flex-wrap gap-x-3.5 gap-y-2 text-[11px] uppercase tracking-[0.15em] text-ink-mute">
            <span>Lot {shortId(auction._id)}</span>
            <span>Start {formatMoney(auction.startPrice)}</span>
            {auction.seller && <span>Seller {auction.seller}</span>}
          </div>
          <h1 className="mt-3.5 text-[clamp(2rem,4vw,3rem)] leading-tight">{auction.title}</h1>
          <p className="mb-6 mt-2.5 text-ink-dim">
            {auction.description || 'No description provided.'}
          </p>

          <BidPanel
            auction={auction}
            bidCount={bidCount}
            ended={ended}
            winnerBanner={winnerBanner}
            onBidPlaced={applyState}
            onEnded={markLocalClose}
          />

          <Leaderboard rows={auction.leaderboard || []} />
        </div>
      </div>
    </div>
  );
}
