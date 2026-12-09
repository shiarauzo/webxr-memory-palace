import { mergeSessions } from "../study/session";
import type { StudySession } from "../study/types";
import { persistRemote } from "./supabase";

const PREFIX = "wmp.session.";
const LAST_KEY = "wmp.lastParticipant";

function key(code: string): string {
  return PREFIX + code;
}

export function saveLocal(session: StudySession): void {
  try {
    localStorage.setItem(key(session.participantCode), JSON.stringify(session));
    localStorage.setItem(LAST_KEY, session.participantCode);
  } catch {
    // Private mode or quota. Downloads still work.
  }
}

export function loadLocal(code: string): StudySession | null {
  try {
    const raw = localStorage.getItem(key(code));
    if (!raw) return null;
    return JSON.parse(raw) as StudySession;
  } catch {
    return null;
  }
}

export function lastParticipant(): string | null {
  try {
    return localStorage.getItem(LAST_KEY);
  } catch {
    return null;
  }
}

export async function persist(session: StudySession): Promise<void> {
  saveLocal(session);
  await persistRemote(session);
}

export function importJson(local: StudySession | null, incoming: StudySession): StudySession {
  if (!local || local.participantCode !== incoming.participantCode) return incoming;
  return mergeSessions(local, incoming);
}

export function listLocalCodes(): string[] {
  const codes: string[] = [];
  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const k = localStorage.key(i);
      if (k && k.startsWith(PREFIX)) codes.push(k.slice(PREFIX.length));
    }
  } catch {
    return [];
  }
  return codes.sort();
}
