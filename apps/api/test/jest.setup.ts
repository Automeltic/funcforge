process.env.NODE_ENV = process.env.NODE_ENV || 'test';
process.env.DATABASE_URL = process.env.DATABASE_URL || 'file:./test.db';
process.env.REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-key-for-jest-only';
process.env.JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1h';
process.env.ENCRYPTION_KEY =
  process.env.ENCRYPTION_KEY ||
  '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
process.env.METRICS_POLL_INTERVAL_MS = process.env.METRICS_POLL_INTERVAL_MS || '60000';
process.env.WORKER_CONCURRENCY = process.env.WORKER_CONCURRENCY || '2';
process.env.CORS_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:3000';