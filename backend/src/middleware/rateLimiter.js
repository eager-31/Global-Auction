import rateLimit from 'express-rate-limit';

const common = {
  windowMs: 60 * 1000,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
};

// Tight limit on the credential-guessing surface.
export const authLimiter = rateLimit({
  ...common,
  limit: 5,
  message: { error: 'too many auth attempts, try again in a minute' },
});

// Caps per-client bid volume; the Redis lock already serialises per auction.
export const bidLimiter = rateLimit({
  ...common,
  limit: 20,
  message: { error: 'too many bids, slow down' },
});
