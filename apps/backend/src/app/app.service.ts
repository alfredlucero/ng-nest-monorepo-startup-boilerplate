import { Inject, Injectable } from '@nestjs/common';
import {
  buildHelloMessage,
  type HealthResponseDto,
  type HelloResponseDto,
} from '@boilerplate/shared-types';
import { WORKER_ENV, type WorkerEnv } from '../config/worker-env';

@Injectable()
export class AppService {
  // Captured on first construction (inside a request), not at module scope:
  // Workers freeze Date.now() at 0 during global evaluation.
  private readonly startedAt = Date.now();

  constructor(@Inject(WORKER_ENV) private readonly env: WorkerEnv) {}

  getHello(name?: string): HelloResponseDto {
    return {
      message: buildHelloMessage(name),
      environment: this.env.ENVIRONMENT,
      version: this.env.APP_VERSION ?? 'dev',
      timestamp: new Date().toISOString(),
    };
  }

  getHealth(): HealthResponseDto {
    return { status: 'ok', uptimeMs: Date.now() - this.startedAt };
  }
}
