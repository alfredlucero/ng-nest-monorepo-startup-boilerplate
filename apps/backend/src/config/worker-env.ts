import type { DeployEnvironment } from '@boilerplate/shared-types';

/**
 * Bindings and vars Cloudflare passes to the Worker (see wrangler.toml).
 * Add Hyperdrive / KV / secrets here as the app grows, e.g.:
 *   HYPERDRIVE: Hyperdrive;
 *   SUPABASE_SERVICE_ROLE_KEY: string;
 */
export interface WorkerEnv {
  ENVIRONMENT: DeployEnvironment;
  /** Git SHA injected at deploy time via `--var APP_VERSION:<sha>`. */
  APP_VERSION?: string;
  /** Comma-separated exact origins allowed by CORS. */
  CORS_ORIGINS?: string;
  /** Comma-separated origin regexes, e.g. Cloudflare Pages preview URLs. */
  CORS_ORIGIN_PATTERNS?: string;
}

/** Nest DI token for the Worker env object. */
export const WORKER_ENV = Symbol('WORKER_ENV');
