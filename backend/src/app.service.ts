import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { Pool } from 'pg';
import Redis from 'ioredis';
import { MetricsService } from './metrics.service';

@Injectable()
export class AppService implements OnModuleInit, OnModuleDestroy {
  private readonly startTime = Date.now();
  private pool: Pool | null = null;
  private redis: Redis | null = null;
  private dbConnected = false;
  private redisConnected = false;

  constructor(private readonly metricsService: MetricsService) {}

  async onModuleInit() {
    // 1. Initialize PostgreSQL
    this.pool = new Pool({
      host: process.env.DB_HOST || 'postgres',
      port: Number(process.env.DB_PORT || 5432),
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || 'postgres_password',
      database: process.env.DB_NAME || 'docker_training',
      connectionTimeoutMillis: 5000,
    });

    try {
      await this.pool.query('SELECT 1');
      this.dbConnected = true;
      console.log('✅ Connected to PostgreSQL database');

      // Create table if not exists
      await this.pool.query(`
        CREATE TABLE IF NOT EXISTS notes (
          id SERIAL PRIMARY KEY,
          title VARCHAR(255) NOT NULL,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );
      `);

      // Seed initial data if table is empty
      const countRes = await this.pool.query('SELECT COUNT(*) FROM notes');
      if (parseInt(countRes.rows[0].count, 10) === 0) {
        await this.pool.query(`
          INSERT INTO notes (title) VALUES
            ('🚀 Docker Compose setup complete'),
            ('🐘 PostgreSQL 16 running and persistent'),
            ('🔴 Redis 7 in-memory cache active'),
            ('🦁 NestJS backend connected to all services'),
            ('⚛️ React frontend interacting with full stack');
        `);
        console.log('✅ Seeded initial database records');
      }
    } catch (err: any) {
      console.error('❌ Failed to connect to PostgreSQL:', err?.message || err);
      this.dbConnected = false;
    }

    // 2. Initialize Redis
    try {
      this.redis = new Redis({
        host: process.env.REDIS_HOST || 'redis',
        port: Number(process.env.REDIS_PORT || 6379),
        lazyConnect: true,
        maxRetriesPerRequest: 2,
        connectTimeout: 5000,
      });

      this.redis.on('connect', () => {
        this.redisConnected = true;
        console.log('✅ Connected to Redis cache');
      });

      this.redis.on('error', (err) => {
        console.warn('⚠️ Redis connection error:', err?.message);
        this.redisConnected = false;
      });

      await this.redis.connect();
      this.redisConnected = true;
    } catch (err: any) {
      console.error('❌ Failed to connect to Redis:', err?.message || err);
      this.redisConnected = false;
    }
  }

  async onModuleDestroy() {
    if (this.pool) {
      await this.pool.end();
    }
    if (this.redis) {
      await this.redis.quit();
    }
  }

  getHello(): string {
    return 'Hello from NestJS backend inside Docker!';
  }

  async recordHit(): Promise<number> {
    if (this.redis && this.redisConnected) {
      try {
        return await this.redis.incr('metrics:hits');
      } catch {
        return 0;
      }
    }
    return 0;
  }

  async getStatus() {
    const hits = await this.recordHit();

    let dbStatus = {
      connected: this.dbConnected,
      host: process.env.DB_HOST || 'postgres',
      port: Number(process.env.DB_PORT || 5432),
      database: process.env.DB_NAME || 'docker_training',
      version: 'unknown',
    };

    if (this.pool && this.dbConnected) {
      try {
        const versionRes = await this.pool.query('SELECT version()');
        dbStatus.version = versionRes.rows[0].version.split(' on ')[0];
      } catch {
        dbStatus.connected = false;
      }
    }

    let redisStatus = {
      connected: this.redisConnected,
      host: process.env.REDIS_HOST || 'redis',
      port: Number(process.env.REDIS_PORT || 6379),
      hits,
      cachedKeys: 0,
      version: 'unknown',
    };

    if (this.redis && this.redisConnected) {
      try {
        const info = await this.redis.info('server');
        const vMatch = info.match(/redis_version:([^\r\n]+)/);
        if (vMatch) redisStatus.version = `Redis ${vMatch[1]}`;
        const dbsize = await this.redis.dbsize();
        redisStatus.cachedKeys = dbsize;
      } catch {
        redisStatus.connected = false;
      }
    }

    return {
      status: 'healthy',
      service: 'nestjs-backend',
      container: process.env.HOSTNAME || 'docker-container',
      uptimeSeconds: Math.floor((Date.now() - this.startTime) / 1000),
      timestamp: new Date().toISOString(),
      nodeVersion: process.version,
      database: dbStatus,
      redis: redisStatus,
    };
  }

  async getItems(skipCache = false) {
    await this.recordHit();

    // Check Redis cache first if not skipping cache
    if (!skipCache && this.redis && this.redisConnected) {
      try {
        const cached = await this.redis.get('cache:notes');
        if (cached) {
          this.metricsService.cacheHitsTotal.inc({ cache: 'redis' });
          return {
            source: 'Redis (Cache HIT)',
            cacheHit: true,
            ttlRemaining: await this.redis.ttl('cache:notes'),
            items: JSON.parse(cached),
          };
        }
      } catch (err: any) {
        console.warn('Redis cache read failed, falling back to DB:', err?.message);
      }
    }

    this.metricsService.cacheMissesTotal.inc({ cache: 'redis' });

    // Fallback or Cache Miss: Fetch from PostgreSQL
    if (!this.pool || !this.dbConnected) {
      return {
        source: 'memory-fallback',
        cacheHit: false,
        items: [{ id: 1, title: 'Database not connected (memory fallback)', created_at: new Date() }],
      };
    }

    const start = process.hrtime();
    try {
      const res = await this.pool.query('SELECT * FROM notes ORDER BY id ASC');
      const diff = process.hrtime(start);
      this.metricsService.dbQueryDurationSeconds.observe({ operation: 'SELECT', table: 'notes' }, diff[0] + diff[1] / 1e9);
      this.metricsService.dbQueriesTotal.inc({ operation: 'SELECT', table: 'notes', status: 'success' });
      const items = res.rows;

      // Store in Redis with TTL 60 seconds
      if (this.redis && this.redisConnected) {
        try {
          await this.redis.set('cache:notes', JSON.stringify(items), 'EX', 60);
        } catch (err: any) {
          console.warn('Failed to cache in Redis:', err?.message);
        }
      }

      return {
        source: 'PostgreSQL (Cache MISS -> saved to Redis for 60s)',
        cacheHit: false,
        ttlRemaining: 60,
        items,
      };
    } catch (err: any) {
      this.metricsService.dbQueriesTotal.inc({ operation: 'SELECT', table: 'notes', status: 'error' });
      return {
        source: 'error',
        cacheHit: false,
        error: err.message,
        items: [],
      };
    }
  }

  async addItem(title: string) {
    if (!this.pool || !this.dbConnected) {
      throw new Error('PostgreSQL database is not connected');
    }
    const cleanTitle = (title || '').trim();
    if (!cleanTitle) {
      throw new Error('Title cannot be empty');
    }

    // 1. Insert to PostgreSQL
    const start = process.hrtime();
    try {
      const res = await this.pool.query(
        'INSERT INTO notes (title) VALUES ($1) RETURNING *',
        [cleanTitle],
      );
      const diff = process.hrtime(start);
      this.metricsService.dbQueryDurationSeconds.observe({ operation: 'INSERT', table: 'notes' }, diff[0] + diff[1] / 1e9);
      this.metricsService.dbQueriesTotal.inc({ operation: 'INSERT', table: 'notes', status: 'success' });

      // 2. Invalidate Redis cache so subsequent reads get fresh data
      if (this.redis && this.redisConnected) {
        try {
          await this.redis.del('cache:notes');
        } catch (err: any) {
          console.warn('Failed to invalidate Redis cache:', err?.message);
        }
      }

      return res.rows[0];
    } catch (err: any) {
      this.metricsService.dbQueriesTotal.inc({ operation: 'INSERT', table: 'notes', status: 'error' });
      throw err;
    }
  }

  async clearCache() {
    if (this.redis && this.redisConnected) {
      await this.redis.del('cache:notes');
      return { message: 'Redis notes cache cleared successfully' };
    }
    return { message: 'Redis is not connected' };
  }
}

