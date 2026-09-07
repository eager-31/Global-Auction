import { useEffect, useMemo, useState } from 'react';

import Hero from '../components/Hero.jsx';
import StatsSection from '../components/StatsSection.jsx';
import CategoryFilter from '../components/CategoryFilter.jsx';
import AuctionGrid from '../components/AuctionGrid.jsx';
import ErrorState from '../components/ErrorState.jsx';
import { SkeletonGrid } from '../components/LoadingState.jsx';
import { getAuctions } from '../services/auctionService.js';
import { categoryKey } from '../utils/productImage.js';

export default function HomePage() {
  const [auctions, setAuctions] = useState([]);
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');

  const load = () => {
    setStatus('loading');
    getAuctions()
      .then((data) => {
        setAuctions(Array.isArray(data) ? data : []);
        setStatus('ready');
      })
      .catch((err) => {
        setError(err.message);
        setStatus('error');
      });
  };

  useEffect(load, []);

  const filtered = useMemo(() => {
    if (filter === 'all') return auctions;
    return auctions.filter((a) => categoryKey(a.title || '', a.description || '') === filter);
  }, [auctions, filter]);

  return (
    <>
      <Hero />
      <StatsSection auctions={auctions} />

      <section id="closing" className="shell py-12 sm:py-[70px]">
        <div className="mb-8 flex flex-col justify-between gap-6 border-b border-hair pb-5 sm:flex-row sm:items-end">
          <div>
            <span className="kicker">Curator&apos;s edit</span>
            <h2 className="mt-3 text-[clamp(1.8rem,3.4vw,2.6rem)]">Auctions closing soon</h2>
          </div>
          <CategoryFilter active={filter} onChange={setFilter} />
        </div>

        {status === 'loading' && <SkeletonGrid />}
        {status === 'error' && (
          <ErrorState message={`Could not load auctions: ${error}`} onRetry={load} />
        )}
        {status === 'ready' && <AuctionGrid auctions={filtered} />}
      </section>
    </>
  );
}
