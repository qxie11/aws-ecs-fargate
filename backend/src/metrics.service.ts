import { Injectable, OnModuleInit } from '@nestjs/common';
import { Registry, collectDefaultMetrics, Counter, Histogram } from 'prom-client';

@Injectable()
export class MetricsService implements OnModuleInit {
  public readonly registry: Registry;
  public readonly httpRequestsTotal: Counter<string>;
  public readonly httpRequestDurationSeconds: Histogram<string>;
  public readonly cacheHitsTotal: Counter<string>;
  public readonly cacheMissesTotal: Counter<string>;
  public readonly dbQueriesTotal: Counter<string>;
  public readonly dbQueryDurationSeconds: Histogram<string>;

  constructor() {
    this.registry = new Registry();

    this.httpRequestsTotal = new Counter({
      name: 'http_requests_total',
      help: 'Total number of HTTP requests processed',
      labelNames: ['method', 'route', 'status_code'],
      registers: [this.registry],
    });

    this.httpRequestDurationSeconds = new Histogram({
      name: 'http_request_duration_seconds',
      help: 'Duration of HTTP requests in seconds',
      labelNames: ['method', 'route', 'status_code'],
      buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5],
      registers: [this.registry],
    });

    this.cacheHitsTotal = new Counter({
      name: 'app_cache_hits_total',
      help: 'Total number of Redis cache hits',
      labelNames: ['cache'],
      registers: [this.registry],
    });

    this.cacheMissesTotal = new Counter({
      name: 'app_cache_misses_total',
      help: 'Total number of Redis cache misses',
      labelNames: ['cache'],
      registers: [this.registry],
    });

    this.dbQueriesTotal = new Counter({
      name: 'app_db_queries_total',
      help: 'Total number of database queries executed',
      labelNames: ['operation', 'table', 'status'],
      registers: [this.registry],
    });

    this.dbQueryDurationSeconds = new Histogram({
      name: 'app_db_query_duration_seconds',
      help: 'Duration of database queries in seconds',
      labelNames: ['operation', 'table'],
      buckets: [0.001, 0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1],
      registers: [this.registry],
    });
  }

  onModuleInit() {
    collectDefaultMetrics({ register: this.registry, prefix: 'nodejs_' });
  }

  async getMetrics(): Promise<string> {
    return this.registry.metrics();
  }

  getContentType(): string {
    return this.registry.contentType;
  }
}
