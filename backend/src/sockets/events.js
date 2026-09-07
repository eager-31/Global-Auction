import redis from '../config/redis.js';

// The BullMQ worker runs in its own process with no Socket.io instance, so
// it publishes here and the web process (auctionSocket.js) re-emits to the
// room. Reuses the existing Redis connection instead of a cluster adapter.
export const AUCTION_EVENTS_CHANNEL = 'auction:events';

export function publishAuctionEvent(event, auctionId, payload) {
  return redis.publish(
    AUCTION_EVENTS_CHANNEL,
    JSON.stringify({ event, auctionId: String(auctionId), payload }),
  );
}
