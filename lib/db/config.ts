// Database & session configuration.
//   DATABASE_URL   – Postgres connection string, e.g. postgres://pasari:pasari_dev_password@localhost:5432/pasari
//   SESSION_SECRET – Secret key for signing staff session cookies (min 32 chars in production).

export function dbEnv() {
  return {
    databaseUrl: process.env.DATABASE_URL || "",
    sessionSecret: process.env.SESSION_SECRET || (process.env.NODE_ENV !== "production" ? "pasari-dev-session-secret-change-in-prod" : ""),
  };
}

export function isDbConfigured(): boolean {
  return Boolean(dbEnv().databaseUrl);
}

/**
 * Without a database, development falls back to local mock data. Production never does so silently:
 * a CI/preview build without a database must opt in explicitly with PASARI_DEMO_MODE=1.
 */
export const allowsDemoMode = () => process.env.NODE_ENV !== "production" || process.env.PASARI_DEMO_MODE === "1";
