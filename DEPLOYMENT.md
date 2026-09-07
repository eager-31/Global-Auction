# Deployment

```
                    ┌─────────────┐
   users ──────────▶│   Vercel    │  React SPA (frontend/)
                    └──────┬──────┘
                           │ HTTPS + WSS  (VITE_API_BASE_URL)
                    ┌──────▼──────────────────┐
                    │  Render – web service   │  Express API (backend/)
                    │  Render – worker        │  BullMQ auction-close worker
                    └───┬───────────────┬─────┘
                        │               │
              ┌─────────▼───┐   ┌───────▼────────┐
              │ MongoDB     │   │ Redis Cloud    │
              │ Atlas       │   │ (lock + queue) │
              └─────────────┘   └────────────────┘
```

The frontend and backend are deployed independently and talk over HTTPS/WSS.
Nothing is served cross-stitched; the API is CORS-locked to the frontend origin.

---

## 1. MongoDB Atlas

Already provisioned. Just make sure the cluster accepts connections from Render:

- Atlas → **Network Access** → add `0.0.0.0/0` (Render does not publish fixed
  egress IPs on the free/standard plans).
- Copy the SRV connection string, including the database name:
  `mongodb+srv://<user>:<pass>@<cluster>.mongodb.net/globalauction?retryWrites=true&w=majority`

## 2. Redis Cloud

- Create a free database at <https://redis.com/try-free/> (30 MB is plenty).
- Under **Configuration**, set the data eviction policy to **noeviction**
  (BullMQ requires it).
- Copy the connection string:
  `redis://default:<password>@<host>:<port>`

## 3. Push to GitHub

```bash
git add .
git commit -m "Add production Docker + deploy config"
git branch -M main
git remote add origin git@github.com:<you>/global-auction.git
git push -u origin main
```

`.env` files are git-ignored — set every secret in the Render / Vercel
dashboards, never in the repo.

## 4. Backend + worker → Render

The repo ships a Blueprint (`render.yaml`) that defines both services.

1. Render → **New → Blueprint** → pick the repo. It reads `render.yaml` and
   creates `globalauction-api` (web) and `globalauction-worker`.
2. Fill the env var group **globalauction-shared**:
   - `MONGO_URI` – the Atlas string from step 1
   - `REDIS_URL` – the Redis Cloud string from step 2
3. `JWT_SECRET` is generated automatically on the API service. `NODE_ENV`
   is set to `production`. `PORT` is injected by Render.
4. Leave `FRONTEND_ORIGIN` empty for now — it's set in step 6.
5. Deploy. When the API is live, note its URL, e.g.
   `https://globalauction-api.onrender.com`. `GET /health` should return
   `{"status":"ok"}`.

Both services build from `backend/Dockerfile` (`dockerContext: ./backend`).
The worker overrides the container command to
`node src/jobs/auctionCloseQueue.js`.

> **Render plans.** The web service runs on the free plan (it sleeps after
> ~15 min idle and cold-starts on the next request). Render background
> workers require a paid instance (Starter and up) — `render.yaml` sets the
> worker to `starter`. If you want to stay fully free, drop the worker
> service and run it elsewhere (a local machine, a Railway/Fly worker, or a
> scheduled job); auctions only auto-close while it's running.

## 5. Frontend → Vercel

1. Vercel → **Add New → Project** → import the repo.
2. Set **Root Directory** to `frontend`. Framework auto-detects as Vite;
   `vercel.json` covers the build command, output dir and SPA rewrites.
3. Add an environment variable (all environments):
   - `VITE_API_BASE_URL` = the Render API URL from step 4
     (e.g. `https://globalauction-api.onrender.com`, no trailing slash)
4. Deploy. Note the production URL, e.g. `https://global-auction.vercel.app`.

## 6. Connect the origins

Back on Render → `globalauction-api` → **Environment**:

- `FRONTEND_ORIGIN` = your Vercel URL, e.g. `https://global-auction.vercel.app`
  (comma-separate extra origins, e.g. a preview domain, if needed)

Save — Render redeploys. CORS and the Socket.io handshake now accept the
frontend.

## 7. Verify

Open the Vercel URL and check:

- home page lists live auctions with images and countdowns
- register / login, then the navbar shows the account
- create an auction (a photo upload or an image URL both work)
- open the auction in two browsers, bid from one → the other updates the
  current bid and leaderboard live (Socket.io)
- let a short auction run out → the worker closes it and the "sold" banner
  appears
- logout clears the session; `/sell` redirects to `/account` when signed out
- browser console is clean apart from the odd `loremflickr.com` image
  timeout (the placeholder falls back to an inline SVG)

---

## Notes

- **Uploads are ephemeral.** Photos are written to the container filesystem,
  which Render wipes on every deploy/restart. Fine for a demo; for
  persistence attach a Render disk or switch `imageStore` to object storage.
- **Cold starts.** The first request after the free web service sleeps takes
  ~30–60s. The frontend just shows its loading state until the API responds.

## Local production build (Docker)

`docker-compose.yml` runs the whole stack locally (Redis in a container,
MongoDB still Atlas):

```bash
cp backend/.env.example backend/.env   # fill MONGO_URI, REDIS_URL, JWT_SECRET
docker compose up --build
# frontend  http://localhost:8080
# api       http://localhost:5000
```
