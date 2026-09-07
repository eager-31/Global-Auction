import { Link } from 'react-router-dom';

import CountdownTimer from './CountdownTimer.jsx';
import FavoriteButton from './FavoriteButton.jsx';
import LiveBadge from './LiveBadge.jsx';
import ProductImage from './ProductImage.jsx';
import { categoryLabel } from '../utils/productImage.js';
import { formatMoney, shortId } from '../utils/format.js';

export default function AuctionCard({ auction, index = 0, isFavorite, onToggleFavorite }) {
  const ended =
    auction.status === 'closed' || new Date(auction.endTime).getTime() <= Date.now();
  const href = `/auction/${auction._id}`;
  const category = categoryLabel(auction.title, auction.description);

  const tags = [
    `Start ${formatMoney(auction.startPrice)}`,
    Number.isFinite(auction.bidCount)
      ? `${auction.bidCount} ${auction.bidCount === 1 ? 'bid' : 'bids'}`
      : null,
    auction.seller ? `Seller ${auction.seller}` : null,
  ].filter(Boolean);

  return (
    <article
      className="group flex animate-rise flex-col overflow-hidden rounded-2xl border border-hair bg-surface shadow-[0_1px_2px_rgba(0,0,0,0.4)] transition-all duration-300 hover:-translate-y-1 hover:border-hair-strong hover:shadow-lift"
      style={{ animationDelay: `${Math.min(index * 55, 400)}ms` }}
    >
      <Link to={href} className="relative block aspect-[4/3] overflow-hidden border-b border-hair">
        <ProductImage
          auction={auction}
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.045]"
        />
        <span className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-b from-[rgba(8,6,4,0.32)] via-transparent to-[rgba(8,6,4,0.5)]" />
        <LiveBadge ended={ended} />
        <FavoriteButton active={isFavorite} onToggle={onToggleFavorite} />
        <span className="absolute bottom-3 left-3 z-20 rounded-full border border-hair bg-[rgba(11,10,8,0.55)] px-2.5 py-1.5 text-[10px] uppercase tracking-[0.14em] backdrop-blur-sm">
          {category}
        </span>
      </Link>

      <div className="flex-1 px-5 pt-5">
        <div className="flex justify-between text-[10.5px] uppercase tracking-[0.15em] text-ink-mute">
          <span>Lot {shortId(auction._id)}</span>
          <span>{ended ? 'Closed' : 'Live auction'}</span>
        </div>
        <Link to={href} className="mt-3 block font-serif text-[1.28rem] font-medium">
          {auction.title}
        </Link>
        <p className="mt-1.5 line-clamp-2 min-h-[20px] text-[13px] text-ink-dim">
          {auction.description || 'No description provided.'}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[11px] text-ink-mute">
          {tags.map((tag, i) => (
            <span key={tag} className="inline-flex items-center">
              {i > 0 && <span className="mr-2.5 h-[3px] w-[3px] rounded-full bg-hair-strong" />}
              {tag}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-4 flex items-end justify-between border-t border-hair px-5 py-4">
        <div>
          <div className="text-[10.5px] uppercase tracking-[0.13em] text-ink-mute">Current bid</div>
          <div className="mt-0.5 font-serif text-[1.3rem]">{formatMoney(auction.currentBid)}</div>
        </div>
        <div className="text-right">
          <div className="text-[10.5px] uppercase tracking-[0.13em] text-ink-mute">
            {ended ? 'Auction' : 'Closes in'}
          </div>
          <CountdownTimer endTime={auction.endTime} closed={ended} className="mt-0.5 block text-ink" />
        </div>
      </div>

      <Link to={href} className="btn btn-solid btn-block mx-5 mb-5">
        {ended ? 'View result' : 'Bid now'} &#8599;
      </Link>
    </article>
  );
}
