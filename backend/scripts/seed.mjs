// Demo data: a few auctions with photos and bids, plus the accounts behind
// them. Re-running replaces the seeded lots (matched by title). `npm run seed`.
import 'dotenv/config';

import bcrypt from 'bcrypt';

import connectDB from '../src/config/db.js';
import User from '../src/models/User.js';
import Auction from '../src/models/Auction.js';
import Bid from '../src/models/Bid.js';
import { scheduleAuctionClose } from '../src/jobs/auctionCloseQueue.js';

const PASSWORD = 'demo1234';

const SELLER = { username: 'atelier', email: 'atelier@globalauction.demo' };
const BIDDERS = [
  { username: 'mila', email: 'mila@globalauction.demo' },
  { username: 'theo', email: 'theo@globalauction.demo' },
  { username: 'noor', email: 'noor@globalauction.demo' },
  { username: 'kenji', email: 'kenji@globalauction.demo' },
];

const HOUR = 60 * 60 * 1000;

const LOTS = [
  {
    title: 'Aurelia GMT Chronometer, 1968',
    description: 'Automatic, stainless steel, 39mm. Box, archive papers and a recent full service.',
    startPrice: 2200,
    endsInHours: 3,
    photo: 'wristwatch,watch',
    bidCount: 5,
  },
  {
    title: 'Halcyon M3 Rangefinder, 1957',
    description: '50mm Summicron collapsible lens, original leather case, shutter recently recalibrated.',
    startPrice: 1800,
    endsInHours: 5,
    photo: 'camera,rangefinder',
    bidCount: 4,
  },
  {
    title: 'Meridian Fold Laptop 14"',
    description: 'Titanium chassis, 3K OLED, 32GB / 1TB. Light use, original charger and sleeve.',
    startPrice: 900,
    endsInHours: 8,
    photo: 'laptop',
    bidCount: 6,
  },
  {
    title: "Vantablack Air 1 'Ateneo'",
    description: 'Deadstock, US 10. OG box, spare laces, never worn outdoors.',
    startPrice: 400,
    endsInHours: 2,
    photo: 'sneakers,shoes',
    bidCount: 7,
  },
  {
    title: 'Cassini Lounge Chair, 1962',
    description: 'Brazilian rosewood frame, cognac aniline leather, professionally restored.',
    startPrice: 3200,
    endsInHours: 12,
    photo: 'furniture,chair',
    bidCount: 3,
  },
  {
    title: 'Solstice Pendant, 2.1ct',
    description: 'Old-European cut diamond in a platinum bezel, on an 18" chain. GIA report included.',
    startPrice: 5400,
    endsInHours: 6,
    photo: 'jewelry,diamond',
    bidCount: 4,
  },
];

function photoUrl(seed, keywords) {
  return `https://loremflickr.com/800/600/${keywords}?lock=${seed}`;
}

async function upsertUser({ username, email }) {
  const existing = await User.findOne({ email });
  if (existing) return existing;
  const passwordHash = await bcrypt.hash(PASSWORD, 10);
  return User.create({ username, email, passwordHash });
}

async function run() {
  await connectDB();

  const seller = await upsertUser(SELLER);
  const bidders = await Promise.all(BIDDERS.map(upsertUser));

  const titles = LOTS.map((l) => l.title);
  const stale = await Auction.find({ title: { $in: titles } }, '_id').lean();
  if (stale.length) {
    const ids = stale.map((a) => a._id);
    await Bid.deleteMany({ auctionId: { $in: ids } });
    await Auction.deleteMany({ _id: { $in: ids } });
    console.log(`Removed ${stale.length} previously seeded lot(s).`);
  }

  for (let i = 0; i < LOTS.length; i += 1) {
    const lot = LOTS[i];
    const endTime = new Date(Date.now() + lot.endsInHours * HOUR);

    const auction = new Auction({
      title: lot.title,
      description: lot.description,
      sellerId: seller._id,
      startPrice: lot.startPrice,
      currentBid: lot.startPrice,
      endTime,
      imageUrl: photoUrl(1000 + i, lot.photo),
    });

    // Build a rising sequence of bids from random (non-seller) bidders.
    let amount = lot.startPrice;
    const bidDocs = [];
    for (let b = 0; b < lot.bidCount; b += 1) {
      amount += Math.round((lot.startPrice * (0.03 + Math.random() * 0.06)) / 10) * 10 || 10;
      const bidder = bidders[Math.floor(Math.random() * bidders.length)];
      bidDocs.push({
        auctionId: auction._id,
        bidderId: bidder._id,
        amount,
        createdAt: new Date(Date.now() - (lot.bidCount - b) * 7 * 60 * 1000),
      });
    }
    auction.currentBid = amount;

    await auction.save();
    if (bidDocs.length) await Bid.insertMany(bidDocs);

    try {
      await scheduleAuctionClose(auction._id, auction.endTime);
    } catch (err) {
      console.warn(`  (close job not scheduled for "${lot.title}": ${err.message})`);
    }

    console.log(`Seeded: ${lot.title} — ${lot.bidCount} bids, current $${amount}`);
  }

  console.log('\nDemo accounts (password for all: %s):', PASSWORD);
  console.log(`  seller  ${SELLER.email}`);
  BIDDERS.forEach((b) => console.log(`  bidder  ${b.email}`));

  process.exit(0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
