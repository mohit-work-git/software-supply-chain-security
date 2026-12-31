export const DEFAULT_PORT = 3001;
export const DEFAULT_BCRYPT_ROUNDS = 12;
export const MIN_BCRYPT_ROUNDS = 10;
export const MAX_BCRYPT_ROUNDS = 15;
export const MIN_JWT_SECRET_LENGTH = 16;
export const MIN_INVITE_SECRET_LENGTH = 16;
export const DEFAULT_JWT_EXPIRES_IN = "7d";
export const DEFAULT_RESCAN_INTERVAL_HOURS = 6;
export const DEFAULT_SMTP_PORT = 587;
export const DEFAULT_OSV_BASE_URL = "https://api.osv.dev";
export const DEFAULT_NPM_REGISTRY_URL = "https://registry.npmjs.org";
export const DEFAULT_CORS_ORIGIN = "http://localhost:5173";
export const DEFAULT_LOG_LEVEL = "info";

export const MIN_PASSWORD_LENGTH = 8;
export const OTP_LENGTH = 6;
export const OTP_TTL_MS = 10 * 60 * 1000;
export const MAX_OTP_ATTEMPTS = 5;
export const OTP_MIN = 0;
export const OTP_MAX = 1_000_000;

export const INVITE_KEY_BYTES = 16;
export const INVITE_KEY_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export const OSV_TIMEOUT_MS = 15_000;
export const OSV_MAX_QUERIES_PER_BATCH = 1000;
export const NPM_REGISTRY_TIMEOUT_MS = 10_000;

export const AUTH_RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
export const AUTH_RATE_LIMIT_MAX = 20;
export const AUTH_RATE_LIMIT_SWEEP_THRESHOLD = 1000;
export const JWT_ALGORITHM = "HS256";
export const DUMMY_PASSWORD_HASH =
  "$2b$12$kWtT5KunnWAJfYN8kJRMte5xrgwnFGMybFx6HHC2EXknGjWq4u1JW";

export const UNIQUE_CONSTRAINT_CODE = "P2002";
export const TEST_NODE_ENV = "test";
export const PRODUCTION_NODE_ENV = "production";

export const TRANSACTION_TIMEOUT_MS = 30_000;
export const HTTP_NOT_FOUND = 404;
export const NPM_SCOPED_PACKAGE_ENCODED_AT = "%40";
export const NPM_SCOPE_PREFIX = "@";
export const MIN_RESCAN_INTERVAL_HOURS = 1;

export const DEFAULT_PAGE = 1;
export const DEFAULT_PAGE_LIMIT = 50;
export const MAX_PAGE_LIMIT = 100;
export const OUTBOUND_CONCURRENCY = 8;
export const MAX_MANIFEST_DEPENDENCIES = 500;
export const MAX_NPM_PACKAGE_NAME_LENGTH = 214;

export const AI_RATE_LIMIT_WINDOW_MS = 60 * 1000;
export const AI_RATE_LIMIT_MAX = 10;
