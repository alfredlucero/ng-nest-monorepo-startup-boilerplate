import { Injectable, Logger } from '@nestjs/common';

/**
 * Entry point for Cloudflare Cron Triggers (see `[env.*.triggers]` in wrangler.toml).
 * Dispatch on the cron expression to run ingestion jobs, clock sweepers, etc.
 */
@Injectable()
export class CronService {
  private readonly logger = new Logger(CronService.name);

  async handle(cron: string, scheduledTime: number): Promise<void> {
    this.logger.log(
      `Cron "${cron}" fired for ${new Date(scheduledTime).toISOString()}`,
    );
    // switch (cron) { case '0 3 * * *': return this.someSync.run(); }
  }
}
