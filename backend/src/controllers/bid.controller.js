import mongoose from 'mongoose';

import { placeBid } from '../services/bidService.js';
import { emitBidUpdate } from '../sockets/auctionSocket.js';

export async function createBid(req, res) {
  const { auctionId, amount } = req.body ?? {};

  if (!mongoose.isValidObjectId(auctionId)) {
    return res.status(400).json({ error: 'valid auctionId is required' });
  }

  const value = Number(amount);
  if (!Number.isFinite(value) || value <= 0) {
    return res.status(400).json({ error: 'amount must be a positive number' });
  }

  const { auction, leaderboard } = await placeBid(auctionId, req.userId, value);

  // Other viewers get the update over the socket; the bidder also gets this response.
  emitBidUpdate(String(auction._id), auction.currentBid, leaderboard);

  return res.status(201).json({
    auctionId: auction._id,
    currentBid: auction.currentBid,
    leaderboard,
  });
}
