// Fires 10 concurrent bids at one auction to check the locking holds:
//   node scripts/concurrentBids.mjs <auctionId>
// Final currentBid should equal the highest accepted bid, with no lost updates.
const BASE = 'http://localhost:5000';
const auctionId = process.argv[2];

if (!auctionId) {
  console.error('usage: node scripts/concurrentBids.mjs <auctionId>');
  process.exit(1);
}

async function tokenFor(user) {
  await fetch(`${BASE}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(user),
  }).catch(() => {});

  const res = await fetch(`${BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: user.email, password: user.password }),
  });
  const data = await res.json();
  if (!data.token) throw new Error(`login failed: ${JSON.stringify(data)}`);
  return data.token;
}

const token = await tokenFor({ username: 'bob', email: 'bob@test.com', password: 'secret123' });

const amounts = Array.from({ length: 10 }, (_, i) => 1100 + i * 100);

const results = await Promise.all(
  amounts.map(async (amount) => {
    const res = await fetch(`${BASE}/api/bids`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ auctionId, amount }),
    });
    return { amount, status: res.status, body: await res.json() };
  }),
);

for (const r of results.sort((a, b) => a.amount - b.amount)) {
  console.log(String(r.status).padEnd(4), `amount ${r.amount}`.padEnd(16), JSON.stringify(r.body));
}

const accepted = results.filter((r) => r.status === 201);
const final = await (await fetch(`${BASE}/api/auctions/${auctionId}`)).json();

console.log(`\n${accepted.length} accepted, ${results.length - accepted.length} rejected`);
console.log('highest accepted amount:', Math.max(...accepted.map((r) => r.amount), 0));
console.log('auction.currentBid now :', final.currentBid);
