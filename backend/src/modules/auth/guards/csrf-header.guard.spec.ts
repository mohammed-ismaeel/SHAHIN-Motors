import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CsrfHeaderGuard } from './csrf-header.guard';

describe('CsrfHeaderGuard', () => {
  let guard: CsrfHeaderGuard;
  let configService: ConfigService;

  beforeEach(() => {
    configService = {
      get: jest.fn().mockImplementation((key: string, defaultValue?: unknown) => {
        if (key === 'corsOrigin') return 'http://localhost:3000,http://localhost:3001';
        if (key === 'adminCorsOrigin') return 'http://localhost:3001';
        if (key === 'nodeEnv') return 'test';
        return defaultValue;
      }),
    } as unknown as ConfigService;

    guard = new CsrfHeaderGuard(configService);
  });

  function createMockContext(
    method = 'GET',
    headers: Record<string, string> = {},
  ): ExecutionContext {
    return {
      switchToHttp: () => ({
        getRequest: () => ({
          method,
          headers,
          url: '/api/v1/admin/vehicles',
        }),
      }),
    } as unknown as ExecutionContext;
  }

  it('should allow idempotent GET, HEAD, OPTIONS requests without header checks', () => {
    expect(guard.canActivate(createMockContext('GET'))).toBe(true);
    expect(guard.canActivate(createMockContext('HEAD'))).toBe(true);
    expect(guard.canActivate(createMockContext('OPTIONS'))).toBe(true);
  });

  it('should allow mutating POST when X-Requested-With: XMLHttpRequest is present', () => {
    const context = createMockContext('POST', {
      'x-requested-with': 'XMLHttpRequest',
    });
    expect(guard.canActivate(context)).toBe(true);
  });

  it('should allow mutating POST when Origin matches allowed origins', () => {
    const context = createMockContext('POST', {
      origin: 'http://localhost:3001',
    });
    expect(guard.canActivate(context)).toBe(true);
  });

  it('should allow mutating PATCH when Referer matches allowed origins', () => {
    const context = createMockContext('PATCH', {
      referer: 'http://localhost:3000/vehicles/manage',
    });
    expect(guard.canActivate(context)).toBe(true);
  });

  it('should reject mutating POST from untrusted cross-origin', () => {
    const context = createMockContext('POST', {
      origin: 'https://malicious-phishing-site.com',
    });
    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });

  it('should reject mutating POST from untrusted origin even when X-Requested-With header is present', () => {
    const context = createMockContext('POST', {
      origin: 'https://malicious-phishing-site.com',
      'x-requested-with': 'XMLHttpRequest',
    });
    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });

  it('should reject mutating DELETE from untrusted referer', () => {
    const context = createMockContext('DELETE', {
      referer: 'https://evil-hacker.com/attack',
    });
    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });

  it('should reject mutating POST in production when all headers and origins are missing', () => {
    (configService.get as jest.Mock).mockImplementation((key: string, defaultValue?: unknown) => {
      if (key === 'nodeEnv') return 'production';
      if (key === 'corsOrigin') return 'http://localhost:3000';
      if (key === 'adminCorsOrigin') return 'http://localhost:3001';
      return defaultValue;
    });

    const context = createMockContext('POST', {});
    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });
});
