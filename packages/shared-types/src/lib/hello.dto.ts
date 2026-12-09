import type { DeployEnvironment } from './environment';

/** Response contract for `GET /api/hello`, consumed by the Angular app. */
export interface HelloResponseDto {
  message: string;
  environment: DeployEnvironment;
  /** Git SHA the backend was built from (injected at deploy time). */
  version: string;
  timestamp: string;
}

/** Response contract for `GET /api/health`. */
export interface HealthResponseDto {
  status: 'ok';
  uptimeMs: number;
}

export function buildHelloMessage(name?: string): string {
  const who = name?.trim() || 'world';
  return `Hello, ${who}!`;
}
