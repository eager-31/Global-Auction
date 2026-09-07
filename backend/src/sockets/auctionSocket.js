import { Server } from 'socket.io';

import redis from '../config/redis.js';
import { AUCTION_EVENTS_CHANNEL } from './events.js';

let io = null;

// Re-emit events published by other processes (the worker) to their room.
// A subscriber connection can't run other commands, so duplicate().
function bridgeRedisEvents() {
  const subscriber = redis.duplicate();

  subscriber.subscribe(AUCTION_EVENTS_CHANNEL, (err) => {
    if (err) console.error('Failed to subscribe to auction events:', err.message);
  });

  subscriber.on('message', (channel, raw) => {
    if (channel !== AUCTION_EVENTS_CHANNEL) return;
    try {
      const { event, auctionId, payload } = JSON.parse(raw);
      io.to(auctionId).emit(event, payload);
    } catch (err) {
      console.error('Bad auction event payload:', err.message);
    }
  });
}

export function initSocket(httpServer, allowedOrigins) {
  io = new Server(httpServer, {
    cors: { origin: allowedOrigins },
  });

  io.on('connection', (socket) => {
    socket.on('join_auction', (auctionId) => {
      if (typeof auctionId === 'string' && auctionId.length > 0) {
        socket.join(auctionId);
      }
    });

    socket.on('leave_auction', (auctionId) => {
      if (typeof auctionId === 'string' && auctionId.length > 0) {
        socket.leave(auctionId);
      }
    });
  });

  bridgeRedisEvents();

  return io;
}

export function getIO() {
  if (!io) {
    throw new Error('Socket.io has not been initialized');
  }
  return io;
}

export function emitBidUpdate(auctionId, currentBid, leaderboard) {
  getIO().to(auctionId).emit('bid_update', { auctionId, currentBid, leaderboard });
}
