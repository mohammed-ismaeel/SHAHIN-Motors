export default () => ({
  port: parseInt(process.env.PORT || '4000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  apiPrefix: process.env.API_PREFIX || '/api/v1',
  businessTimezone: process.env.BUSINESS_TIMEZONE || 'Asia/Damascus',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:3000,http://localhost:3001',
  adminCorsOrigin: process.env.ADMIN_CORS_ORIGIN || 'http://localhost:3001',
  jwt: {
    accessSecret:
      process.env.JWT_ACCESS_SECRET ||
      (process.env.NODE_ENV === 'production' ? '' : 'ztr_jwt_dev_access_secret_do_not_use_in_prod'),
    refreshSecret:
      process.env.JWT_REFRESH_SECRET ||
      (process.env.NODE_ENV === 'production'
        ? ''
        : 'ztr_jwt_dev_refresh_secret_do_not_use_in_prod'),
    accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  },
  cookieSecure: process.env.COOKIE_SECURE
    ? process.env.COOKIE_SECURE === 'true'
    : process.env.NODE_ENV === 'production',
  enableSwagger: process.env.ENABLE_SWAGGER
    ? process.env.ENABLE_SWAGGER === 'true'
    : process.env.NODE_ENV !== 'production',
  trustProxy: (() => {
    const val = process.env.TRUST_PROXY;
    if (!val || val === 'false') return false;
    if (val === 'true') return true;
    if (/^\d+$/.test(val)) return parseInt(val, 10);
    return val;
  })(),
  database: {
    url: process.env.DATABASE_URL,
  },
  media: {
    storagePath: process.env.MEDIA_STORAGE_PATH || 'uploads',
    publicUrlPrefix: process.env.MEDIA_PUBLIC_URL_PREFIX || 'http://localhost:4000/uploads',
    maxFileSize: parseInt(process.env.MEDIA_MAX_FILE_SIZE || '10485760', 10),
  },
});
