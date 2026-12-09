/**
 * Optional Supabase sync.
 * Leave both fields empty to run fully offline (localStorage + file download).
 * Put only the Project URL and the anon (public) key here — never service_role.
 * Environment variables VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY override these.
 */
export const supabaseConfig = {
  url: "",
  anonKey: "",
};

export const STUDY = {
  name: "webxr-memory-palace",
  version: "1.1.0",
  encodingMs: 10_000,
  fadeMs: 700,
  xrReadyFrames: 5,
  locusCount: 12,
} as const;

export function encodingDurationMs(): number {
  const params = new URLSearchParams(window.location.search);
  if (params.has("fast")) return 1200;
  return STUDY.encodingMs;
}

export function resolvedSupabase(): { url: string; anonKey: string } {
  const url = (import.meta.env.VITE_SUPABASE_URL || supabaseConfig.url).trim();
  const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || supabaseConfig.anonKey).trim();
  return { url, anonKey };
}

export function supabaseEnabled(): boolean {
  const { url, anonKey } = resolvedSupabase();
  return Boolean(url && anonKey);
}
