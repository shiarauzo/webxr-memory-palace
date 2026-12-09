import { resolvedSupabase, supabaseEnabled } from "../config";
import type { StudySession } from "../study/types";

export type SyncStatus = "off" | "ok" | "error";

let lastError = "";

export function getLastSyncError(): string {
  return lastError;
}

export async function persistRemote(session: StudySession): Promise<SyncStatus> {
  if (!supabaseEnabled()) return "off";
  const { url, anonKey } = resolvedSupabase();
  try {
    const res = await fetch(`${url.replace(/\/$/, "")}/rest/v1/sessions`, {
      method: "POST",
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${anonKey}`,
        "Content-Type": "application/json",
        Prefer: "resolution=merge-duplicates,return=minimal",
      },
      body: JSON.stringify({
        participant_code: session.participantCode,
        payload: session,
        updated_at: session.updatedAt,
      }),
    });
    if (!res.ok) {
      lastError = `Supabase ${res.status}: ${await res.text()}`;
      return "error";
    }
    lastError = "";
    return "ok";
  } catch (err) {
    lastError = err instanceof Error ? err.message : String(err);
    return "error";
  }
}

export async function fetchRemote(code: string): Promise<StudySession | null> {
  if (!supabaseEnabled()) return null;
  const { url, anonKey } = resolvedSupabase();
  try {
    const endpoint = `${url.replace(/\/$/, "")}/rest/v1/sessions?participant_code=eq.${encodeURIComponent(code)}&select=payload`;
    const res = await fetch(endpoint, {
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${anonKey}`,
      },
    });
    if (!res.ok) return null;
    const rows = (await res.json()) as { payload: StudySession }[];
    return rows[0]?.payload ?? null;
  } catch {
    return null;
  }
}
