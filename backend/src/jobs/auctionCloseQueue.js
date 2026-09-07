import 'dotenv/config';
import { pathToFileURL } from 'node:url';

import { Queue, Worker } from 'bullmq';
import IORedis from 'ioredis';

import connectDB from '../config/db.js';
import Auction from '../models/Auction.js';
import Bid from '../models/Bid.js';
import { publishAuctionEvent } from '../sockets/events.js';

const QUEUE_NAME = 'auction-close';

// BullMQ requires maxRetriesPerRequest: null (it uses blocking commands).
const connection = new IORedis(process.env.REDIS_URL, { maxRetriesPerRequest: null });

// The web process imports the queue to enqueue; the worker only runs when
// this file is executed directly (npm run worker).
export const auctionCloseQueue = new Queue(QUEUE_NAME, { connection });

// One close job per auction: jobId comes from the id so a retried create
// can't double-schedule. BullMQ reserves ":" in job ids, hence "-".
export async function scheduleAuctionClose(auctionId, endTime) {
  const delay = Math.max(0, new Date(endTime).getTime() - Date.now());
  await auctionCloseQueue.add(
    'close',
    { auctionId: String(auctionId) },
    {
      delay,
      jobId: `close-${auctionId}`,
      removeOnComplete: true,
      removeOnFail: 100,
    },
  );
}

async function processClose(job) {
  const { auctionId } = job.data;

  const auction = await Auction.findById(auctionId);
  if (!auction) {
    console.warn(`[auction-close] auction ${auctionId} not found, skipping`);
    return;
  }
  if (auction.status === 'closed') {
    return;
  }

  auction.status = 'closed';
  await auction.save();

  const topBid = await Bid.findOne({ auctionId })
    .sort({ amount: -1, createdAt: 1 })
    .populate('bidderId', 'username email')
    .lean();

  const winner = topBid
    ? { userId: topBid.bidderId._id, username: topBid.bidderId.username, amount: topBid.amount }
    : null;

  await publishAuctionEvent('auction_closed', auctionId, {
    auctionId: String(auctionId),
    status: 'closed',
    finalBid: auction.currentBid,
    winner,
  });

  if (winner) {
    // stub: no email integration
    console.log(
      `[auction-close] would notify winner via email: ${topBid.bidderId.email} ` +
        `won auction ${auctionId} at ${winner.amount}`,
    );
  } else {
    console.log(`[auction-close] auction ${auctionId} closed with no bids`);
  }
}

const runDirectly = import.meta.url === pathToFileURL(process.argv[1]).href;

if (runDirectly) {
  await connectDB();

  const worker = new Worker(QUEUE_NAME, processClose, {
    connection: connection.duplicate(),
  });

  worker.on('completed', (job) => console.log(`[auction-close] job ${job.id} completed`));
  worker.on('failed', (job, err) =>
    console.error(`[auction-close] job ${job?.id} failed:`, err.message),
  );

  console.log('[auction-close] worker started, waiting for jobs');
}
