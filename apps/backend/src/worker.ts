import 'reflect-metadata';
import type { INestApplication } from '@nestjs/common';
import { handleAsNodeRequest } from 'cloudflare:node';
import { createNestApp } from './bootstrap';
import type { WorkerEnv } from './config/worker-env';
import { CronService } from './cron/cron.service';

/**
 * Cloudflare Workers entry point (fetch + scheduled handlers).
 *
 * Nest runs on its Express adapter. `app.listen()` binds a *virtual* port inside
 * the isolate (Workers' node:http server support, enabled by `nodejs_compat`),
 * and `handleAsNodeRequest()` feeds each incoming Request to that server.
 * The app is created once per isolate and reused across requests.
 *
 * Fastify is not used because its router compiles code with `new Function`,
 * which the Workers runtime forbids.
 */
const VIRTUAL_PORT = 8080;

let appPromise: Promise<INestApplication> | undefined;

function getApp(env: WorkerEnv): Promise<INestApplication> {
  appPromise ??= (async () => {
    const app = await createNestApp(env);
    await app.listen(VIRTUAL_PORT);
    return app;
  })().catch((err) => {
    appPromise = undefined; // let the next request retry
    throw err;
  });
  return appPromise;
}

export default {
  async fetch(request, env, ctx) {
    await getApp(env);
    return handleAsNodeRequest(VIRTUAL_PORT, request, env, ctx);
  },

  async scheduled(controller, env, ctx) {
    const app = await getApp(env);
    ctx.waitUntil(
      app.get(CronService).handle(controller.cron, controller.scheduledTime),
    );
  },
} satisfies ExportedHandler<WorkerEnv>;
