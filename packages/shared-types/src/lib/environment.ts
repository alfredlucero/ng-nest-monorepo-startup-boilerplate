/** Deployment tiers shared by the frontend (Cloudflare Pages) and backend (Cloudflare Workers). */
export const DEPLOY_ENVIRONMENTS = [
  'local',
  'preview',
  'staging',
  'production',
] as const;

export type DeployEnvironment = (typeof DEPLOY_ENVIRONMENTS)[number];

export function isDeployEnvironment(
  value: unknown,
): value is DeployEnvironment {
  return (
    typeof value === 'string' &&
    (DEPLOY_ENVIRONMENTS as readonly string[]).includes(value)
  );
}
