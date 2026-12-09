import { Controller, Get, Query } from '@nestjs/common';
import type {
  HealthResponseDto,
  HelloResponseDto,
} from '@boilerplate/shared-types';
import { AppService } from './app.service';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get('hello')
  getHello(@Query('name') name?: string): HelloResponseDto {
    return this.appService.getHello(name);
  }

  @Get('health')
  getHealth(): HealthResponseDto {
    return this.appService.getHealth();
  }
}
