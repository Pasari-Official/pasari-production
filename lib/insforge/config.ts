// Environment contract (see .env.example).
//   NEXT_PUBLIC_INSFORGE_URL       – project URL, e.g. https://xxxx.insforge.app
//   NEXT_PUBLIC_INSFORGE_ANON_KEY  – public anon key (read-only catalog + user sessions)
//   INSFORGE_API_KEY               – project admin key. SERVER ONLY. Never prefix with NEXT_PUBLIC_.
// The two NEXT_PUBLIC_ names are what @insforge/sdk/ssr resolves by default.

export function insforgeEnv() {
  return {
    url: process.env.NEXT_PUBLIC_INSFORGE_URL?.replace(/\/$/, "") || "",
    anonKey: process.env.NEXT_PUBLIC_INSFORGE_ANON_KEY || "",
    apiKey: process.env.INSFORGE_API_KEY || "",
  };
}

/** Public configuration present (catalog reads, staff sign-in). */
export function isInsforgeConfigured(): boolean {
  const { url, anonKey } = insforgeEnv();
  return Boolean(url && anonKey);
}

/** Server-side writes (orders, approvals) additionally need the admin key. */
export function isInsforgeAdminConfigured(): boolean {
  return isInsforgeConfigured() && Boolean(insforgeEnv().apiKey);
}

/**
 * Without a backend, development falls back to local mock data. Production never does so silently:
 * a CI/preview build without a backend must opt in explicitly with PASARI_DEMO_MODE=1.
 */
export const allowsDemoMode = () => process.env.NODE_ENV !== "production" || process.env.PASARI_DEMO_MODE === "1";
