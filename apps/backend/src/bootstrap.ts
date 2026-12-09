import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app/app.module';
import type { WorkerEnv } from './config/worker-env';

export const GLOBAL_PREFIX = 'api';

function splitList(value?: string): string[] {
  return (value ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export function isOriginAllowed(origin: string, env: WorkerEnv): boolean {
  if (splitList(env.CORS_ORIGINS).includes(origin)) return true;
  return splitList(env.CORS_ORIGIN_PATTERNS).some((p) =>
    new RegExp(p).test(origin),
  );
}

/** Builds the Nest app (Express adapter) with routing, CORS and prefix applied. */
export async function createNestApp(
  env: WorkerEnv,
): Promise<NestExpressApplication> {
  const app = await NestFactory.create<NestExpressApplication>(
    AppModule.forRoot(env),
    { logger: ['error', 'warn', 'log'] },
  );
  app.disable('x-powered-by');
  app.setGlobalPrefix(GLOBAL_PREFIX);
  app.enableCors({
    origin: (origin, cb) => cb(null, !origin || isOriginAllowed(origin, env)),
  });
  return app;
}
