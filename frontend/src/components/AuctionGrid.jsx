import AuctionCard from './AuctionCard.jsx';
import { useFavorites } from '../hooks/useFavorites.js';

export default function AuctionGrid({ auctions }) {
  const { isFavorite, toggle } = useFavorites();

  if (!auctions.length) {
    return (
      <div className="rounded-2xl border border-dashed border-hair-strong px-5 py-16 text-center text-ink-mute">
        No lots match this filter yet.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
      {auctions.map((auction, index) => (
        <AuctionCard
          key={auction._id}
          auction={auction}
          index={index}
          isFavorite={isFavorite(auction._id)}
          onToggleFavorite={() => toggle(auction._id)}
        />
      ))}
    </div>
  );
}
