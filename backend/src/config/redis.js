import Redis from 'ioredis';

const url = process.env.REDIS_URL;
if (!url) {
  console.error('REDIS_URL is not set');
  process.exit(1);
}

// Shared connection for locks and pub/sub. BullMQ opens its own.
const redis = new Redis(url);

redis.on('connect', () => console.log('Redis connected'));
redis.on('error', (err) => console.error('Redis error:', err.message));

export default redis;
