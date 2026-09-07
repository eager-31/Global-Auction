import 'dotenv/config';
import mongoose from 'mongoose';

import redis from '../src/config/redis.js';
import User from '../src/models/User.js';
import Auction from '../src/models/Auction.js';
import Bid from '../src/models/Bid.js';
import { placeBid } from '../src/services/bidService.js';

// Same Atlas cluster, dedicated database wiped before and after the run.
function toTestUri(uri) {
  const u = new URL(uri);
  u.pathname = '/globalauction_test';
  return u.toString();
}

const uniq = () => `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

async function makeUser(name) {
  return User.create({
    username: `${name}_${uniq()}`,
    email: `${name}_${uniq()}@test.local`,
    passwordHash: 'not-a-real-hash',
  });
}

async function makeAuction(sellerId, startPrice = 100) {
  return Auction.create({
    title: `lot_${uniq()}`,
    sellerId,
    startPrice,
    currentBid: startPrice,
    endTime: new Date(Date.now() + 60_000),
  });
}

async function wipe() {
  await Promise.all([User.deleteMany({}), Auction.deleteMany({}), Bid.deleteMany({})]);
}

beforeAll(async () => {
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI is not set');
  await mongoose.connect(toTestUri(process.env.MONGO_URI));
  if (!mongoose.connection.name.includes('test')) {
    throw new Error(`refusing to run against non-test database "${mongoose.connection.name}"`);
  }
  await wipe();
});

afterAll(async () => {
  if (mongoose.connection.name.includes('test')) await wipe();
  await mongoose.connection.close();
  await redis.quit();
});

describe('placeBid – validation', () => {
  test('rejects a bid from the seller on their own auction', async () => {
    const seller = await makeUser('seller');
    const auction = await makeAuction(seller._id);
    await expect(placeBid(auction._id.toString(), seller._id.toString(), 200)).rejects.toMatchObject({
      status: 403,
    });
  });

  test('rejects a bid that does not beat the current bid', async () => {
    const [seller, bidder] = await Promise.all([makeUser('seller'), makeUser('bidder')]);
    const auction = await makeAuction(seller._id, 100);
    await expect(placeBid(auction._id.toString(), bidder._id.toString(), 100)).rejects.toMatchObject({
      status: 400,
    });
  });
});

describe('placeBid – concurrency', () => {
  test('two concurrent bids never lose an update', async () => {
    const [seller, a, b] = await Promise.all([makeUser('seller'), makeUser('a'), makeUser('b')]);
    const auction = await makeAuction(seller._id, 100);

    const results = await Promise.allSettled([
      placeBid(auction._id.toString(), a._id.toString(), 150),
      placeBid(auction._id.toString(), b._id.toString(), 120),
    ]);

    const accepted = results.filter((r) => r.status === 'fulfilled');
    expect(accepted.length).toBeGreaterThanOrEqual(1);

    const bidAmounts = (await Bid.find({ auctionId: auction._id }).sort({ createdAt: 1 })).map(
      (x) => x.amount,
    );
    const fresh = await Auction.findById(auction._id);

    // one Bid document per successful call — no phantom or lost writes
    expect(bidAmounts.length).toBe(accepted.length);

    // accepted bids strictly increase above the start price
    let prev = 100;
    for (const amount of bidAmounts) {
      expect(amount).toBeGreaterThan(prev);
      prev = amount;
    }

    // final currentBid is exactly the highest accepted bid
    expect(fresh.currentBid).toBe(Math.max(100, ...bidAmounts));
    // and the losing lower bid never overwrote it
    expect(fresh.currentBid).toBeGreaterThanOrEqual(120);
  });

  test('five concurrent increasing bids settle on the highest', async () => {
    const seller = await makeUser('seller');
    const bidders = await Promise.all([1, 2, 3, 4, 5].map(() => makeUser('bidder')));
    const auction = await makeAuction(seller._id, 100);

    const amounts = [110, 130, 160, 200, 250];
    const results = await Promise.allSettled(
      amounts.map((amount, i) =>
        placeBid(auction._id.toString(), bidders[i]._id.toString(), amount),
      ),
    );

    const accepted = results.filter((r) => r.status === 'fulfilled');
    const bidAmounts = (await Bid.find({ auctionId: auction._id }).sort({ createdAt: 1 })).map(
      (x) => x.amount,
    );
    const fresh = await Auction.findById(auction._id);

    expect(bidAmounts.length).toBe(accepted.length);

    let prev = 100;
    for (const amount of bidAmounts) {
      expect(amount).toBeGreaterThan(prev);
      prev = amount;
    }
    expect(fresh.currentBid).toBe(Math.max(100, ...bidAmounts));
  });
});
