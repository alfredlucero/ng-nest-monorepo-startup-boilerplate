import { isOriginAllowed } from './bootstrap';

describe('isOriginAllowed', () => {
  const env = {
    ENVIRONMENT: 'preview' as const,
    CORS_ORIGINS: 'http://localhost:4200',
    CORS_ORIGIN_PATTERNS:
      '^https://[a-z0-9-]+\\.boilerplate-web\\.pages\\.dev$',
  };

  it('allows exact origins', () => {
    expect(isOriginAllowed('http://localhost:4200', env)).toBe(true);
  });

  it('allows Pages preview origins by pattern', () => {
    expect(
      isOriginAllowed('https://pr-12.boilerplate-web.pages.dev', env),
    ).toBe(true);
  });

  it('rejects everything else', () => {
    expect(isOriginAllowed('https://evil.pages.dev', env)).toBe(false);
    expect(
      isOriginAllowed('https://pr-12.boilerplate-web.pages.dev.evil.com', env),
    ).toBe(false);
  });
});
