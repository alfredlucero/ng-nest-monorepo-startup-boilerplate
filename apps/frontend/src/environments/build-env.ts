// Local-development defaults. In CI this file is overwritten by
// apps/frontend/scripts/write-build-env.mjs from NG_APP_* environment variables
// before `nx build frontend` runs. Do not import secrets here: it ships to browsers.
export const BUILD_ENV = {
  apiUrl: 'http://localhost:8787',
  environment: 'local',
} as const;
