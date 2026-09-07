import mongoose from 'mongoose';

import Auction from '../models/Auction.js';
import Bid from '../models/Bid.js';
import { getLeaderboard } from '../services/bidService.js';
import { saveDataUriImage } from '../services/imageStore.js';
import { scheduleAuctionClose } from '../jobs/auctionCloseQueue.js';

export async function createAuction(req, res) {
  const { title, description, startPrice, endTime, imageData, imageUrl } = req.body ?? {};

  if (title == null || startPrice == null || endTime == null) {
    return res.status(400).json({ error: 'title, startPrice and endTime are required' });
  }

  const price = Number(startPrice);
  if (!Number.isFinite(price) || price < 0) {
    return res.status(400).json({ error: 'startPrice must be a non-negative number' });
  }

  const end = new Date(endTime);
  if (Number.isNaN(end.getTime()) || end.getTime() <= Date.now()) {
    return res.status(400).json({ error: 'endTime must be a valid date in the future' });
  }

  // Build first so we have an _id to name the image file with.
  const auction = new Auction({
    title,
    description: description ?? '',
    sellerId: req.userId, // from the token, not the body
    startPrice: price,
    currentBid: price, // first bid must beat the asking price
    endTime: end,
  });

  // Uploaded photo (base64 -> disk) or a pasted URL. A bad payload is ignored.
  if (typeof imageData === 'string' && imageData.startsWith('data:image/')) {
    const stored = await saveDataUriImage(imageData, String(auction._id));
    if (stored) auction.imageUrl = stored;
  } else if (typeof imageUrl === 'string' && /^https?:\/\/\S+$/i.test(imageUrl)) {
    auction.imageUrl = imageUrl.trim().slice(0, 500);
  }

  await auction.save();

  // The auction exists even if the queue is down; log so it can be chased.
  try {
    await scheduleAuctionClose(auction._id, auction.endTime);
  } catch (err) {
    console.error(`Failed to schedule close job for auction ${auction._id}:`, err.message);
  }

  return res.status(201).json(auction);
}

export async function listAuctions(req, res) {
  const auctions = await Auction.find({ status: 'active', endTime: { $gt: new Date() } })
    .sort({ endTime: 1 })
    .populate('sellerId', 'username')
    .lean();

  const counts = await Bid.aggregate([
    { $match: { auctionId: { $in: auctions.map((a) => a._id) } } },
    { $group: { _id: '$auctionId', n: { $sum: 1 } } },
  ]);
  const countByAuction = new Map(counts.map((c) => [String(c._id), c.n]));

  // sellerId stays an id string; seller and bidCount are extra fields.
  const payload = auctions.map((a) => ({
    ...a,
    sellerId: a.sellerId?._id ?? a.sellerId,
    seller: a.sellerId?.username ?? null,
    bidCount: countByAuction.get(String(a._id)) ?? 0,
  }));

  return res.json(payload);
}

export async function getAuction(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ error: 'auction not found' });
  }

  const auction = await Auction.findById(req.params.id)
    .populate('sellerId', 'username')
    .lean();
  if (!auction) {
    return res.status(404).json({ error: 'auction not found' });
  }

  const seller = auction.sellerId?.username ?? null;
  auction.sellerId = auction.sellerId?._id ?? auction.sellerId;

  // leaderboard has the same shape as the bid_update socket payload.
  const [history, leaderboard, bidCount] = await Promise.all([
    Bid.find({ auctionId: auction._id })
      .sort({ createdAt: -1 })
      .limit(20)
      .populate('bidderId', 'username')
      .lean(),
    getLeaderboard(auction._id),
    Bid.countDocuments({ auctionId: auction._id }),
  ]);

  const bids = history.map((b) => ({
    bidId: b._id,
    amount: b.amount,
    bidder: b.bidderId?.username ?? 'unknown',
    createdAt: b.createdAt,
  }));

  return res.json({ ...auction, seller, bidCount, bids, leaderboard });
}
