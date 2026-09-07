import redis from '../config/redis.js';
import Auction from '../models/Auction.js';
import Bid from '../models/Bid.js';

const LOCK_TTL_MS = 3000;

// Error carrying an HTTP status the error handler maps.
function fail(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

async function getLeaderboard(auctionId) {
  const bids = await Bid.find({ auctionId })
    .sort({ amount: -1, createdAt: 1 })
    .limit(5)
    .populate('bidderId', 'username')
    .lean();

  return bids.map((b) => ({
    bidId: b._id,
    amount: b.amount,
    bidder: b.bidderId?.username ?? 'unknown',
    bidderId: b.bidderId?._id ?? b.bidderId,
    createdAt: b.createdAt,
  }));
}

// Concurrency: two bids on one auction can race a plain read-modify-write
// into a lost update. Two guards:
//   1. Redis lock (SET NX PX) serialises bids per auction across processes.
//   2. findOneAndUpdate filters on the currentBid we read, so if the lock
//      TTL expires mid-request the stale write fails instead of clobbering
//      the higher bid.
export async function placeBid(auctionId, userId, amount) {
  const lockKey = `lock:auction:${auctionId}`;

  const locked = await redis.set(lockKey, '1', 'NX', 'PX', LOCK_TTL_MS);
  if (locked !== 'OK') {
    throw fail(409, 'another bid is being processed for this auction, retry');
  }

  try {
    const auction = await Auction.findById(auctionId);
    if (!auction) {
      throw fail(404, 'auction not found');
    }

    if (auction.isOwnedBy(userId)) {
      throw fail(403, 'you cannot bid on your own auction');
    }

    if (auction.status !== 'active' || auction.endTime.getTime() <= Date.now()) {
      throw fail(409, 'auction is not open for bidding');
    }

    if (amount <= auction.currentBid) {
      throw fail(400, `bid must be greater than the current bid of ${auction.currentBid}`);
    }

    const updated = await Auction.findOneAndUpdate(
      { _id: auctionId, currentBid: auction.currentBid, status: 'active' },
      { $set: { currentBid: amount } },
      { new: true },
    );

    if (!updated) {
      throw fail(409, 'the current bid changed, retry');
    }

    await Bid.create({ auctionId, bidderId: userId, amount });

    const leaderboard = await getLeaderboard(auctionId);
    return { auction: updated.toObject(), leaderboard };
  } finally {
    await redis.del(lockKey);
  }
}

export { getLeaderboard };
