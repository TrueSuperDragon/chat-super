import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service.js';

@Controller()
export class AppController {
  public constructor(private readonly appService: AppService) {}

  @Get('health')
  public getHealth(): { ok: boolean; service: string } {
    return this.appService.getHealth();
  }
}
