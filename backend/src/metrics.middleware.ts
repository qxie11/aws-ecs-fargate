import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { MetricsService } from './metrics.service';

@Injectable()
export class MetricsMiddleware implements NestMiddleware {
  constructor(private readonly metricsService: MetricsService) {}

  use(req: Request, res: Response, next: NextFunction) {
    if (req.path === '/metrics' || req.originalUrl === '/metrics') {
      return next();
    }

    const start = process.hrtime();

    res.on('finish', () => {
      const diff = process.hrtime(start);
      const durationInSeconds = diff[0] + diff[1] / 1e9;
      const route = req.baseUrl || req.route?.path || req.path || 'unknown';
      const statusCode = res.statusCode.toString();

      this.metricsService.httpRequestsTotal.inc({
        method: req.method,
        route,
        status_code: statusCode,
      });

      this.metricsService.httpRequestDurationSeconds.observe(
        {
          method: req.method,
          route,
          status_code: statusCode,
        },
        durationInSeconds,
      );
    });

    next();
  }
}
