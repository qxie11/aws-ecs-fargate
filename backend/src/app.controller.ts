import { Controller, Get, Post, Body, Query, Res } from '@nestjs/common';
import { Response } from 'express';
import { AppService } from './app.service';
import { MetricsService } from './metrics.service';

@Controller()
export class AppController {
  constructor(
    private readonly appService: AppService,
    private readonly metricsService: MetricsService,
  ) {}

  @Get('metrics')
  async getMetrics(@Res() res: Response) {
    res.setHeader('Content-Type', this.metricsService.getContentType());
    res.send(await this.metricsService.getMetrics());
  }

  @Get()
  async getRoot() {
    return {
      service: 'NestJS Backend',
      status: 'online',
      message: this.appService.getHello(),
    };
  }

  @Get('api/hello')
  getHello(): { message: string } {
    return { message: this.appService.getHello() };
  }

  @Get('api/status')
  async getStatus() {
    return this.appService.getStatus();
  }

  @Get('api/items')
  async getItems(@Query('skipCache') skipCache?: string) {
    return this.appService.getItems(skipCache === 'true');
  }

  @Post('api/items')
  async addItem(@Body() body: { title: string }) {
    return this.appService.addItem(body.title);
  }

  @Post('api/cache/clear')
  async clearCache() {
    return this.appService.clearCache();
  }
}
