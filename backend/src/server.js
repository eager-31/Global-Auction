import 'dotenv/config';
import http from 'http';
import fs from 'node:fs';

import express from 'express';
import helmet from 'helmet';
import cors from 'cors';

import connectDB from './config/db.js';
import { initSocket } from './sockets/auctionSocket.js';
import { UPLOAD_DIR } from './services/imageStore.js';
import { authLimiter, bidLimiter } from './middleware/rateLimiter.js';
import authRoutes from './routes/auth.routes.js';
import auctionRoutes from './routes/auction.routes.js';
import bidRoutes from './routes/bid.routes.js';

const allowedOrigins = (process.env.FRONTEND_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

const app = express();

// Render (and most hosts) sit behind one reverse proxy; needed for correct
// client IPs and for express-rate-limit.
app.set('trust proxy', 1);

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com'],
        imgSrc: ["'self'", 'data:', 'https:'],
        connectSrc: ["'self'", 'ws:', 'wss:'],
        objectSrc: ["'none'"],
        upgradeInsecureRequests: null,
      },
    },
    // Uploaded images are embedded by the frontend on another origin.
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    crossOriginEmbedderPolicy: false,
  }),
);

app.use(cors({ origin: allowedOrigins, credentials: true }));

// Larger limit for the one route that can carry a base64 photo. Running
// first for /api/auctions sets req._body so the default parser skips it.
app.use('/api/auctions', express.json({ limit: '5mb' }));
app.use(express.json());

fs.mkdirSync(UPLOAD_DIR, { recursive: true });
app.use('/uploads', express.static(UPLOAD_DIR));

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/auctions', auctionRoutes);
app.use('/api/bids', bidLimiter, bidRoutes);

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'invalid JSON in request body' });
  }
  const status = err.status || 500;
  if (status < 500) {
    return res.status(status).json({ error: err.message });
  }
  console.error(err);
  return res.status(500).json({ error: 'internal server error' });
});

const PORT = process.env.PORT || 5000;

// Express and Socket.io share one HTTP server.
const server = http.createServer(app);
initSocket(server, allowedOrigins);

await connectDB();

server.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
