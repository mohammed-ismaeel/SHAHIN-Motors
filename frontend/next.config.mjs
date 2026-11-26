import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const defaultPatterns = [
  {
    protocol: 'https',
    hostname: 'images.unsplash.com',
  },
  {
    protocol: 'http',
    hostname: 'localhost',
  },
  {
    protocol: 'http',
    hostname: 'localhost',
    port: '4000',
  },
  {
    protocol: 'http',
    hostname: '127.0.0.1',
  },
  {
    protocol: 'http',
    hostname: '127.0.0.1',
    port: '4000',
  },
  {
    protocol: 'https',
    hostname: 'ztrmotors.com',
  },
  {
    protocol: 'https',
    hostname: '*.ztrmotors.com',
  },
];

// Dynamically permit production API URL host if set in environment
const apiUrl = process.env.NEXT_PUBLIC_API_URL;
if (apiUrl) {
  try {
    const parsed = new URL(apiUrl);
    defaultPatterns.push({
      protocol: parsed.protocol.replace(':', ''),
      hostname: parsed.hostname,
      port: parsed.port || undefined,
      pathname: '/uploads/**',
    });
  } catch {}
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  reactStrictMode: true,
  images: {
    remotePatterns: defaultPatterns,
    formats: ['image/webp'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    imageSizes: [48, 64, 96, 128, 256, 384],
    minimumCacheTTL: 86400,
  },
};

export default withNextIntl(nextConfig);
