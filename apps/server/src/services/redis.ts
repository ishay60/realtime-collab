import { Redis } from 'ioredis';

// Create Redis client
const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379';

export const redis = new Redis(REDIS_URL, {
  maxRetriesPerRequest: 3,
  retryStrategy(times) {
    const delay = Math.min(times * 50, 2000);
    return delay;
  },
  lazyConnect: true,
});

// Create subscriber instance for pub/sub
export const redisSubscriber = new Redis(REDIS_URL, {
  maxRetriesPerRequest: 3,
  retryStrategy(times) {
    const delay = Math.min(times * 50, 2000);
    return delay;
  },
  lazyConnect: true,
});

// Error handling
redis.on('error', (err) => {
  console.error('Redis Client Error:', err);
});

redisSubscriber.on('error', (err) => {
  console.error('Redis Subscriber Error:', err);
});

// Connection events
redis.on('connect', () => {
  console.log('Redis client connected');
});

redis.on('ready', () => {
  console.log('Redis client ready');
});

// Helper functions for document state caching
export async function cacheDocumentState(
  documentId: string,
  state: Buffer
): Promise<void> {
  await redis.set(`doc:${documentId}:state`, state, 'EX', 3600); // 1 hour TTL
}

export async function getCachedDocumentState(
  documentId: string
): Promise<Buffer | null> {
  const state = await redis.getBuffer(`doc:${documentId}:state`);
  return state;
}

export async function invalidateDocumentCache(
  documentId: string
): Promise<void> {
  await redis.del(`doc:${documentId}:state`);
}

// Pub/Sub helpers for cross-instance communication
export async function publishDocumentUpdate(
  documentId: string,
  update: Buffer
): Promise<void> {
  await redis.publish(`doc:${documentId}:updates`, update.toString('base64'));
}

export async function subscribeToDocumentUpdates(
  documentId: string,
  callback: (update: Buffer) => void
): Promise<void> {
  await redisSubscriber.subscribe(`doc:${documentId}:updates`);
  redisSubscriber.on('message', (channel, message) => {
    if (channel === `doc:${documentId}:updates`) {
      callback(Buffer.from(message, 'base64'));
    }
  });
}

export async function unsubscribeFromDocumentUpdates(
  documentId: string
): Promise<void> {
  await redisSubscriber.unsubscribe(`doc:${documentId}:updates`);
}

// Check Redis connection
export async function checkRedisConnection(): Promise<boolean> {
  try {
    await redis.ping();
    return true;
  } catch (error) {
    console.error('Redis connection failed:', error);
    return false;
  }
}
