import { useEffect, useRef } from 'react';

import { getSocket } from '../services/socket.js';

// Joins the auction's room and forwards bid_update / auction_closed for that
// auction only. Listeners are removed and the room is left on unmount, so
// there are no duplicate listeners or stale updates.
export function useAuctionSocket(auctionId, { onBidUpdate, onClosed } = {}) {
  const handlers = useRef({ onBidUpdate, onClosed });
  handlers.current = { onBidUpdate, onClosed };

  useEffect(() => {
    if (!auctionId) return undefined;
    const socket = getSocket();
    const id = String(auctionId);

    const join = () => socket.emit('join_auction', id);
    const handleBid = (data) => {
      if (String(data?.auctionId) === id) handlers.current.onBidUpdate?.(data);
    };
    const handleClosed = (data) => {
      if (String(data?.auctionId) === id) handlers.current.onClosed?.(data);
    };

    socket.on('connect', join);
    socket.on('bid_update', handleBid);
    socket.on('auction_closed', handleClosed);
    if (socket.connected) join();

    return () => {
      socket.emit('leave_auction', id);
      socket.off('connect', join);
      socket.off('bid_update', handleBid);
      socket.off('auction_closed', handleClosed);
    };
  }, [auctionId]);
}
