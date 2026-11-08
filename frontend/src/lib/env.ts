import { z } from 'zod';

const isProduction = process.env.NODE_ENV === 'production';

// In production builds, NEXT_PUBLIC_API_URL must be explicitly configured and cannot fall back to localhost.
// In development and test environments, a localhost default is preserved for developer ergonomics.
const apiUrlSchema = isProduction
  ? z
      .string({
        required_error:
          'CRITICAL CONFIGURATION ERROR: NEXT_PUBLIC_API_URL is mandatory in production builds.',
      })
      .url('NEXT_PUBLIC_API_URL must be a valid absolute URL.')
  : z.string().url().default('http://localhost:4000/api/v1');

export const envSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.string().url().default('http://localhost:3000'),
  NEXT_PUBLIC_API_URL: apiUrlSchema,
  NEXT_PUBLIC_DEFAULT_LOCALE: z.enum(['en', 'ar']).default('en'),
});

const parseResult = envSchema.safeParse({
  NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
  NEXT_PUBLIC_DEFAULT_LOCALE: process.env.NEXT_PUBLIC_DEFAULT_LOCALE,
});

if (!parseResult.success) {
  const errorDetails = parseResult.error.issues
    .map((issue) => ` - [${issue.path.join('.') || 'root'}]: ${issue.message}`)
    .join('\n');
  throw new Error(
    `\n=======================================================\n` +
      `[CRITICAL ENVIRONMENT VALIDATION FAILURE]\n` +
      `Invalid or missing environment variables:\n` +
      `${errorDetails}\n` +
      `=======================================================\n`,
  );
}

export const env = parseResult.data;
