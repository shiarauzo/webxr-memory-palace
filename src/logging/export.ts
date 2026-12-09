import type { StudySession } from "../study/types";
import { LOCI, objectsFor } from "../study/stimuli";

export function downloadText(filename: string, text: string, mime: string): void {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function sessionJson(session: StudySession): string {
  return JSON.stringify(session, null, 2);
}

function csvEscape(value: unknown): string {
  const s = value == null ? "" : String(value);
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function row(values: unknown[]): string {
  return values.map(csvEscape).join(",");
}

export function metricsCsv(session: StudySession): string {
  const header = [
    "participant_code",
    "order_id",
    "order_label",
    "condition",
    "list_id",
    "condition_order",
    "day0_hits",
    "day0_locations",
    "day0_order_pairs",
    "day0_serial_position",
    "day7_hits",
    "day7_locations",
    "forgetting_hits",
    "forgetting_locations",
    "nasa_tlx_overall",
    "nasa_tlx_mental",
    "nasa_tlx_physical",
    "nasa_tlx_temporal",
    "nasa_tlx_performance",
    "nasa_tlx_effort",
    "nasa_tlx_frustration",
    "ssq_total",
    "ssq_nausea",
    "ssq_oculomotor",
    "ssq_disorientation",
    "encoding_started_after_xr_ready",
  ];

  const lines = [row(header)];
  (["first", "second"] as const).forEach((which, idx) => {
    const d0 = session.day0[which];
    if (!d0) return;
    const m = session.metrics[d0.condition];
    lines.push(
      row([
        session.participantCode,
        session.assignment.orderId,
        session.assignment.label,
        d0.condition,
        d0.listId,
        idx + 1,
        m.day0Hits,
        m.day0Locations,
        m.day0OrderPairs,
        d0.freeRecall?.serialPositionCorrect ?? "",
        m.day7Hits ?? "",
        m.day7Locations ?? "",
        m.forgettingHits ?? "",
        m.forgettingLocations ?? "",
        d0.nasaTlx?.overall ?? "",
        d0.nasaTlx?.mental ?? "",
        d0.nasaTlx?.physical ?? "",
        d0.nasaTlx?.temporal ?? "",
        d0.nasaTlx?.performance ?? "",
        d0.nasaTlx?.effort ?? "",
        d0.nasaTlx?.frustration ?? "",
        d0.ssq?.total ?? "",
        d0.ssq?.nausea ?? "",
        d0.ssq?.oculomotor ?? "",
        d0.ssq?.disorientation ?? "",
        d0.xr?.encodingStartedAfterReady ?? "",
      ]),
    );
  });
  return lines.join("\n") + "\n";
}

export function eventsCsv(session: StudySession): string {
  const header = ["participant_code", "t", "t_ms", "type", "detail"];
  const lines = [row(header)];
  for (const e of session.events) {
    const { t, tMs, type, ...rest } = e;
    lines.push(row([session.participantCode, t, tMs, type, JSON.stringify(rest)]));
  }
  return lines.join("\n") + "\n";
}

export function recallCsv(session: StudySession): string {
  const header = [
    "participant_code",
    "day",
    "condition",
    "list_id",
    "object_id",
    "object_name",
    "locus_id",
    "locus_name",
    "recalled",
    "recall_position",
    "location_assigned",
    "location_correct",
  ];
  const lines = [row(header)];

  const push = (
    day: string,
    condition: string,
    listId: "A" | "B",
    matchedIds: string[] | undefined,
    assignments: { objectId: string; locusId: string | null }[] | undefined,
  ) => {
    const list = objectsFor(listId);
    list.forEach((obj, i) => {
      const locus = LOCI[i]!;
      const recallPos = matchedIds ? matchedIds.indexOf(obj.id) : -1;
      const assigned = assignments?.find((a) => a.objectId === obj.id)?.locusId ?? "";
      lines.push(
        row([
          session.participantCode,
          day,
          condition,
          listId,
          obj.id,
          obj.name,
          locus.id,
          locus.name,
          recallPos >= 0 ? 1 : 0,
          recallPos >= 0 ? recallPos + 1 : "",
          assigned,
          assigned === locus.id ? 1 : 0,
        ]),
      );
    });
  };

  (["first", "second"] as const).forEach((which) => {
    const d0 = session.day0[which];
    if (d0) {
      push("day0", d0.condition, d0.listId, d0.freeRecall?.matchedIds, d0.locationRecall?.assignments);
    }
    const d7 = session.day7[which];
    if (d7) {
      push("day7", d7.condition, d7.listId, d7.freeRecall?.matchedIds, d7.locationRecall?.assignments);
    }
  });

  return lines.join("\n") + "\n";
}

export function stem(session: StudySession): string {
  return `${session.participantCode}_${session.study}`;
}
