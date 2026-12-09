import { BUILD_ENV } from './build-env';

export const environment = {
  /** Base URL of the NestJS Worker (no trailing slash). */
  apiUrl: BUILD_ENV.apiUrl.replace(/\/+$/, ''),
  /** local | preview | staging | production */
  name: BUILD_ENV.environment as string,
};
