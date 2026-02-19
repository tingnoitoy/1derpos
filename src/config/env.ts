// Environment configuration with validation
export const env = {
  // Database
  DATABASE_URL: process.env.DATABASE_URL || 'postgresql://postgres:password@localhost:5432/1derland_pos',

  // JWT
  JWT_SECRET: process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-this-in-production',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '24h',

  // Server
  PORT: parseInt(process.env.PORT || '3000'),
  NODE_ENV: process.env.NODE_ENV || 'development',

  // Business Logic
  TIMEZONE: process.env.TIMEZONE || 'Asia/Bangkok',
  CREDIT_EXPIRY_HOURS: parseInt(process.env.CREDIT_EXPIRY_HOURS || '24'),

  // Feature Flags
  ENABLE_SWAGGER: process.env.ENABLE_SWAGGER === 'true' || true,
  ENABLE_CORS: process.env.ENABLE_CORS === 'true' || true,

  // Helpers
  isDevelopment: () => process.env.NODE_ENV === 'development',
  isProduction: () => process.env.NODE_ENV === 'production',
};

// Validate required environment variables
export function validateEnv() {
  const required = ['DATABASE_URL', 'JWT_SECRET'];
  const missing = required.filter(key => !process.env[key as keyof typeof process.env]);

  if (missing.length > 0 && env.isProduction()) {
    console.warn(`⚠️  Missing required environment variables: ${missing.join(', ')}`);
    console.warn('⚠️  Using default values - NOT RECOMMENDED FOR PRODUCTION');
  }
}

export default env;
