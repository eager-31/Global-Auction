# GlobalAuction

[![CI](https://github.com/eager-31/Global-Auction/actions/workflows/ci.yml/badge.svg)](https://github.com/eager-31/Global-Auction/actions/workflows/ci.yml)

**A real-time auction marketplace where multiple users bid concurrently on live lots — built to solve the hard part: keeping bids consistent under race conditions without losing an update.**

| | |
|---|---|
| **Live demo** | https://frontend-ochre-five-32.vercel.app |
| **API** | https://globalauction-api.onrender.com · [`/health`](https://globalauction-api.onrender.com/health) |
| **Stack** | Node · Express · MongoDB · Redis · Socket.IO · BullMQ · React · Vite · Docker |

> The Render backend is on the free plan and sleeps after ~15 min of inactivity — the first request may take 30–60s to wake it.

---

## Overview

Users register, list items for auction, and bid against each other in real time.
Every viewer of a lot sees the current bid, the top-5 leaderboard, and a
countdown update live over WebSockets. When a lot's end time is reached it is
closed automatically and the winner is announced on the same socket connection.

The interesting engineering problem is **concurrent bidding**: two people can
click "Place bid" on the same lot in the same millisecond. A naïve
read-check-write loses one of those bids. GlobalAuction prevents that with a
Redis distributed lock plus an atomic, conditional MongoDB update — belt and
braces, so a bid can never overwrite a higher one even if the lock expires
mid-request.

---

## Key features

- **JWT authentication** — register / login, bcrypt-hashed passwords, stateless
  `Bearer` tokens, protected routes on both API and SPA.
- **Auction lifecycle** — create a lot (with an uploaded photo or an image URL),
  browse open lots, view a lot with bid history and leaderboard.
- **Concurrent bidding** — Redis lock + atomic conditional update; validated,
  rate-limited, and covered by a Jest concurrency suite.
- **Real-time updates** — `bid_update` and `auction_closed` events pushed to a
  per-auction Socket.IO room; the React client cleans up listeners on unmount so
  there are no duplicates.
- **Live countdown** — recalculated every second from `endTime`, stops at zero.
- **Automatic auction close** — a BullMQ delayed job (scheduled at creation for
  `endTime − now`) flips the lot to `closed` and publishes the winner.
- **Hardening** — Zod request validation, `express-rate-limit`, Helmet headers,
  strict CORS allow-list, image magic-byte verification.
- **Image uploads with no extra service** — the browser resizes the photo on a
  `<canvas>` and posts it as a data URI; the server verifies and writes it to
  disk. No `multer`, no S3.

---

## Tech stack

| Layer | Choice | Role |
|---|---|---|
| Frontend | React 18, Vite, React Router 6, Tailwind CSS | SPA, routing, styling |
| Realtime (client) | socket.io-client | live bid / close events |
| API | Node 22, Express 4 (ESM) | REST + Socket.IO server |
| Database | MongoDB Atlas + Mongoose 8 | users, auctions, bids |
| Cache / lock / pub-sub | Redis Cloud + ioredis | bid lock, cross-process events |
| Queue | BullMQ | delayed auction-close jobs |
| Auth | jsonwebtoken, bcrypt | stateless sessions |
| Validation | Zod | request-body schemas |
| Security | Helmet, cors, express-rate-limit | headers, origin lock, throttling |
| Tests | Jest | bidding concurrency suite |
| Deploy | Docker, Render, Vercel | containers + hosting |

---

## Architecture

```
                         ┌──────────────────────────┐
   Browser ──── HTTPS ───▶│  Vercel — React SPA      │
                         └───────────┬──────────────┘
                                     │  fetch /api/*  +  WSS /socket.io
                         ┌───────────▼──────────────┐
                         │  Render — Express API     │
                         │  (Docker web service)     │
                         │  routes → controllers →   │
                         │  services  +  Socket.IO   │
                         └──────┬─────────────┬──────┘
                                │             │
                    ┌───────────▼──┐   ┌──────▼───────────────┐
                    │ MongoDB Atlas│   │ Redis Cloud          │
                    │ users        │   │ • bid lock (SET NX)  │
                    │ auctions     │   │ • BullMQ queue       │
                    │ bids         │   │ • auction:events     │
                    └──────────────┘   │   pub/sub channel    │
                                       └──────┬───────────────┘
                                              │  (delayed jobs)
                              ┌───────────────▼────────────────┐
                              │ BullMQ worker                  │
                              │ npm run worker                 │
                              │ — closes auctions on schedule  │
                              │ — implemented & tested;        │
                              │   not deployed (Render free    │
                              │   plan has no worker service)  │
                              └────────────────────────────────┘
```

**Cross-process events:** the worker has no Socket.IO instance, so it
`PUBLISH`es `auction_closed` on a Redis channel; the API process `SUBSCRIBE`s
and re-emits it to the right socket room. Same pattern would let the API scale
to multiple instances.

---

## Engineering highlights

### Concurrent bidding — the core problem

`placeBid()` in [`backend/src/services/bidService.js`](backend/src/services/bidService.js):

1. **Acquire a lock:** `redis.set('lock:auction:<id>', '1', 'NX', 'PX', 3000)`.
   `NX` = only if absent, `PX 3000` = auto-expire after 3s so a crashed request
   can't lock a lot forever. If the key already exists the caller gets
   `409 retry`.
2. **Inside `try / finally`:** re-read the auction, reject if the bidder owns
   it (`403`), if it's closed / past `endTime` (`409`), or if the amount doesn't
   beat `currentBid` (`400`).
3. **Atomic conditional write:**
   ```js
   Auction.findOneAndUpdate(
     { _id, currentBid: <value we just read>, status: 'active' },
     { $set: { currentBid: amount } },
     { new: true },
   )
   ```
   This only updates if `currentBid` is *still* what we read. If another bid
   slipped in (e.g. the lock TTL expired under load) the filter matches
   nothing and this bid is rejected with `409` instead of clobbering the
   higher value.
4. **`finally`:** `redis.del(lockKey)` — the lock is always released.

The lock serialises the common case; the conditional update is the
correctness guarantee. Verified by
[`backend/tests/bidService.test.js`](backend/tests/bidService.test.js), which
fires 2 and 5 concurrent bids with `Promise.allSettled` and asserts there is
exactly one `Bid` document per accepted call, the accepted amounts strictly
increase, and `currentBid` always equals the highest accepted bid.

### Redis — three jobs from one instance

- **Distributed lock** for bidding (above).
- **BullMQ backing store** — the auction-close queue and its delayed jobs.
- **Pub/sub bridge** — `auction:events` channel carries `auction_closed` from
  the worker process to the API process so it can be socketed to clients.

### Socket.IO — no duplicate updates

`useAuctionSocket(auctionId, { onBidUpdate, onClosed })` runs one effect keyed
on the auction id: it joins the room, attaches listeners that filter by
`auctionId`, and on unmount removes every listener and leaves the room. The bid
count is incremented **only** from the `bid_update` event, never also from the
REST response, so the bidder's own bid isn't counted twice.

### BullMQ — why not `setTimeout`

Auctions can run for hours or days. A `setTimeout` lives in one process's
memory and is lost on every deploy or crash. A BullMQ **delayed job** is
persisted in Redis (`delay = endTime − now`), survives restarts, is picked up
by any worker, and is idempotent — `jobId` is derived from the auction id so a
retried create can't schedule two closes.

---

## Authentication & security

- Passwords hashed with **bcrypt** (10 salt rounds); only the hash is stored.
- **JWT** payload is just `{ userId }`, signed with `JWT_SECRET`, 7-day expiry.
  `auth.middleware.js` verifies the `Authorization: Bearer` header and sets
  `req.userId`.
- Login returns the same generic `401 invalid credentials` whether the email is
  unknown or the password is wrong (no user enumeration).
- **Zod** schemas validate every write body and strip unknown keys, so a client
  can't inject `sellerId` or `status` into a create request.
- **express-rate-limit** — 5 req/min on `/api/auth/*`, 20 req/min on `/api/bids`.
- **Helmet** security headers incl. a tuned CSP; **CORS** locked to an explicit
  origin allow-list (`FRONTEND_ORIGIN`).
- Uploaded images are checked by **magic bytes**, not the declared MIME type,
  and capped at 4 MB.

---

## Testing

[`backend/tests/bidService.test.js`](backend/tests/bidService.test.js) — Jest,
run with `npm test`. Connects to a dedicated `globalauction_test` database
(name-guarded, wiped before and after), so the real data is never touched.

| Test | Asserts |
|---|---|
| seller bids on own auction | rejected `403` |
| bid ≤ current bid | rejected `400` |
| 2 concurrent bids | no lost update; `currentBid` = highest accepted |
| 5 concurrent bids | one `Bid` per accepted call; amounts strictly increasing |

---

## Deployment architecture

| Piece | Where | Notes |
|---|---|---|
| Frontend | **Vercel** | Vite build, SPA rewrites (`vercel.json`), `VITE_API_BASE_URL` set at build |
| API | **Render** Web Service (Docker) | builds `backend/Dockerfile`; `/health` check; free plan (sleeps when idle) |
| Auction-close worker | **implemented & tested, not deployed** | Render's free plan has no background-worker service; runs locally with `npm run worker` |
| Database | **MongoDB Atlas** | free M0 cluster |
| Redis | **Redis Cloud** | free 30 MB; used for lock + queue + pub/sub |

Docker: multi-stage `backend/Dockerfile` (`node:22-slim`, prod deps only,
non-root user), `frontend/Dockerfile` (Vite build → nginx), and a
`docker-compose.yml` that runs the whole stack locally (Redis in a container,
MongoDB still Atlas). Docker Desktop isn't required to deploy — Render and
Vercel build the images/bundles themselves.

Full step-by-step: [DEPLOYMENT.md](DEPLOYMENT.md).

---

## Project structure

```
backend/
  src/
    config/        db.js, redis.js               connections
    models/        User.js, Auction.js, Bid.js   Mongoose schemas
    routes/        auth · auctions · bids        route tables
    controllers/   request → response glue
    services/      bidService.js                 Redis lock + atomic update
                   imageStore.js                 base64 → verified file
    sockets/       auctionSocket.js              Socket.IO server + Redis bridge
                   events.js                     publishAuctionEvent()
    jobs/          auctionCloseQueue.js          BullMQ queue + worker
    middleware/    auth · validate · rateLimiter · asyncHandler
    validators.js  Zod schemas
    server.js      app assembly, middleware order, listen
  tests/           bidService.test.js
  scripts/         seed.mjs, concurrentBids.mjs
  Dockerfile
frontend/
  src/
    pages/         HomePage · AuctionDetailPage · AccountPage · SellPage · NotFoundPage
    components/    AuctionCard/Grid · BidPanel · Leaderboard · CountdownTimer ·
                   CategoryFilter · Navbar · Footer · ProtectedRoute · ...
    layouts/       MainLayout.jsx
    hooks/         useAuctionSocket · useCountdown · useFavorites
    services/      apiClient · authService · auctionService · bidService · socket
    context/       AuthContext.jsx
    utils/         format · image (canvas resize) · productImage (category + SVG)
    App.jsx  main.jsx  config.js
  Dockerfile  nginx.conf  vercel.json
render.yaml
docker-compose.yml
DEPLOYMENT.md
```

---

## API

| Method | Path | Auth | Body |
|---|---|---|---|
| `POST` | `/api/auth/register` | — | `username, email, password` |
| `POST` | `/api/auth/login` | — | `email, password` |
| `GET` | `/api/auctions` | — | — (open lots, newest-closing first, with `seller` + `bidCount`) |
| `GET` | `/api/auctions/:id` | — | — (lot + `bids` history + top-5 `leaderboard`) |
| `POST` | `/api/auctions` | Bearer | `title, startPrice, endTime, description?, imageData? / imageUrl?` |
| `POST` | `/api/bids` | Bearer | `auctionId, amount` |
| `GET` | `/health` | — | — |

**Socket.IO** — client emits `join_auction` / `leave_auction` (auction id);
server emits `bid_update` `{ auctionId, currentBid, leaderboard }` and
`auction_closed` `{ auctionId, status, finalBid, winner }`.

---

## Environment variables

*Names only — real values live in Render / Vercel / local `.env` files, never in the repo.*

**Backend**

| Name | Purpose |
|---|---|
| `MONGO_URI` | MongoDB Atlas connection string (includes db name) |
| `REDIS_URL` | Redis Cloud connection string |
| `JWT_SECRET` | secret for signing JWTs |
| `FRONTEND_ORIGIN` | comma-separated CORS / Socket.IO origin allow-list |
| `PORT` | API port (set automatically by Render) |
| `NODE_ENV` | `production` in deployment |

**Frontend (build-time)**

| Name | Purpose |
|---|---|
| `VITE_API_BASE_URL` | base URL of the deployed API |
| `VITE_DEV_BACKEND` | *(optional)* point the dev proxy at a non-default backend |

---

## Run locally

```bash
# backend
cd backend && cp .env.example .env      # fill MONGO_URI, REDIS_URL, JWT_SECRET
npm install
npm run dev                             # API on :5000
npm run worker                          # auction-close worker (separate terminal)
npm run seed                            # optional demo data (password: demo1234)

# frontend
cd frontend && npm install
npm run dev                             # http://localhost:5173
```

```bash
cd backend && npm test                  # bidding concurrency suite
```

---

## Future improvements

- Deploy the auction-close worker (paid Render worker, or fold it into the API
  process, or a scheduled function) so auctions close without a machine running
  `npm run worker`.
- Move `REDIS_URL` eviction policy to `noeviction` (see `DEPLOYMENT.md`) so
  BullMQ jobs and locks aren't dropped under memory pressure.
- Object storage (S3 / R2) for uploads — Render's disk is wiped on each deploy.
- Socket.IO Redis adapter + multiple API instances behind a load balancer.
- Refresh tokens / token rotation; per-auction bid history pagination.
- Optimistic-lock retry on the client so a `409` auto-retries instead of asking
  the user to bid again.

---

## Author

**Deepak Birajee**
