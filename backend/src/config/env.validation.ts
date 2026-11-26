import { z } from 'zod';

export const envSchema = z
  .object({
    PORT: z.string().default('4000').transform(Number),
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    API_PREFIX: z.string().default('/api/v1'),
    BUSINESS_TIMEZONE: z
      .string()
      .default('Asia/Damascus')
      .refine(
        (tz) => {
          try {
            Intl.DateTimeFormat(undefined, { timeZone: tz });
            return true;
          } catch {
            return false;
          }
        },
        { message: 'BUSINESS_TIMEZONE must be a valid IANA timezone identifier' },
      ),
    CORS_ORIGIN: z.string().default('http://localhost:3000,http://localhost:3001'),
    ADMIN_CORS_ORIGIN: z.string().default('http://localhost:3001'),
    JWT_ACCESS_SECRET: z.string().default('ztr_jwt_dev_access_secret_do_not_use_in_prod'),
    JWT_REFRESH_SECRET: z.string().default('ztr_jwt_dev_refresh_secret_do_not_use_in_prod'),
    JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
    JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
    COOKIE_SECURE: z.string().optional(),
    ENABLE_SWAGGER: z.string().optional(),
    TRUST_PROXY: z.string().optional(),
    DATABASE_URL: z
      .string()
      .url()
      .optional()
      .default('postgresql://ztr_user:ztr_secret_password@localhost:5432/ztr_motors?schema=public'),
    MEDIA_STORAGE_PATH: z.string().default('uploads'),
    MEDIA_PUBLIC_URL_PREFIX: z.string().default('http://localhost:4000/uploads'),
    MEDIA_MAX_FILE_SIZE: z.string().default('10485760').transform(Number),
  })
  .superRefine((data, ctx) => {
    const isProd = data.NODE_ENV === 'production';
    if (isProd) {
      if (
        !data.JWT_ACCESS_SECRET ||
        data.JWT_ACCESS_SECRET === 'ztr_jwt_dev_access_secret_do_not_use_in_prod' ||
        data.JWT_ACCESS_SECRET.trim().length < 16
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['JWT_ACCESS_SECRET'],
          message:
            'JWT_ACCESS_SECRET is mandatory in production, must be at least 16 characters, and cannot use the development default',
        });
      }
      if (
        !data.JWT_REFRESH_SECRET ||
        data.JWT_REFRESH_SECRET === 'ztr_jwt_dev_refresh_secret_do_not_use_in_prod' ||
        data.JWT_REFRESH_SECRET.trim().length < 16
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['JWT_REFRESH_SECRET'],
          message:
            'JWT_REFRESH_SECRET is mandatory in production, must be at least 16 characters, and cannot use the development default',
        });
      }
      if (
        data.JWT_ACCESS_SECRET &&
        data.JWT_REFRESH_SECRET &&
        data.JWT_ACCESS_SECRET === data.JWT_REFRESH_SECRET
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['JWT_REFRESH_SECRET'],
          message: 'JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be distinct secrets',
        });
      }
      if (
        !data.DATABASE_URL ||
        data.DATABASE_URL ===
          'postgresql://ztr_user:ztr_secret_password@localhost:5432/ztr_motors?schema=public'
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['DATABASE_URL'],
          message: 'A production DATABASE_URL is mandatory and cannot use the development default',
        });
      }
    }
  });

export type EnvConfig = z.infer<typeof envSchema>;

export function validateEnv(config: Record<string, unknown>) {
  const result = envSchema.safeParse(config);
  if (!result.success) {
    throw new Error(`Environment validation failed: ${JSON.stringify(result.error.format())}`);
  }
  return result.data;
}
