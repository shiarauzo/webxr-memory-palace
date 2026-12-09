import type { LogEvent, StudySession } from "../study/types";
import { touch } from "../study/session";

export function log(session: StudySession, type: string, extra: Record<string, unknown> = {}): LogEvent {
  const now = new Date();
  const event: LogEvent = {
    t: now.toISOString(),
    tMs: now.getTime(),
    type,
    ...extra,
  };
  session.events.push(event);
  touch(session);
  return event;
}
