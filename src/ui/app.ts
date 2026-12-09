import "../styles.css";
import { supabaseEnabled } from "../config";
import { eventsCsv, metricsCsv, recallCsv, downloadText, sessionJson, stem } from "../logging/export";
import { log } from "../logging/logger";
import { fetchRemote } from "../logging/supabase";
import {
  importJson,
  lastParticipant,
  listLocalCodes,
  loadLocal,
  persist,
} from "../logging/storage";
import { currentRoute, type Route } from "../router";
import { StudyScene } from "../scene/studyScene";
import { isValidCode, normalizeCode } from "../study/assignment";
import { NASA_TLX_ITEMS, scoreNasaTlx, scoreSsq, SSQ_ITEMS, SSQ_SCALE } from "../study/questionnaires";
import { scoreFreeRecall, scoreLocationRecall } from "../study/scoring";
import {
  conditionSlot,
  createSession,
  day0Complete,
  day7Complete,
  day7Slot,
  recomputeMetrics,
} from "../study/session";
import { LOCI, objectsFor } from "../study/stimuli";
import type { StudySession } from "../study/types";
import { locationMap } from "./map";

type Slot = "first" | "second";
type Day0Screen =
  | "code"
  | "consent"
  | "brief"
  | "intro"
  | "encoding"
  | "recall"
  | "location"
  | "tlx"
  | "ssq"
  | "between"
  | "done";
type Day7Screen = "code" | "intro" | "recall" | "location" | "between" | "done";

const root = document.getElementById("app")!;
let route: Route = currentRoute();
let session: StudySession | null = null;
let slot: Slot = "first";
let day0: Day0Screen = "code";
let day7: Day7Screen = "code";
let scene: StudyScene | null = null;
let statusText = "";
let codeDraft = lastParticipant() ?? "";
let error = "";

window.addEventListener("popstate", () => {
  route = currentRoute();
  render();
});
window.addEventListener("app:route", () => {
  route = currentRoute();
  render();
});

export function startApp() {
  route = currentRoute();
  render();
}

function flash(msg: string) {
  error = msg;
  render();
}

async function save() {
  if (!session) return;
  recomputeMetrics(session);
  await persist(session);
}

function downloads(s: StudySession) {
  const base = stem(s);
  const bar = document.createElement("div");
  bar.className = "top-actions";
  bar.append(
    btn("JSON", "btn-outline", () => downloadText(`${base}.json`, sessionJson(s), "application/json")),
    btn("Metrics CSV", "btn-outline", () => downloadText(`${base}_metrics.csv`, metricsCsv(s), "text/csv")),
    btn("Events CSV", "btn-outline", () => downloadText(`${base}_events.csv`, eventsCsv(s), "text/csv")),
    btn("Recall CSV", "btn-outline", () => downloadText(`${base}_recall.csv`, recallCsv(s), "text/csv")),
  );
  return bar;
}

function btn(label: string, className: string, onClick: () => void) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = className;
  b.textContent = label;
  b.addEventListener("click", onClick);
  return b;
}

function brand() {
  const el = document.createElement("div");
  el.className = "brand";
  el.innerHTML = `<img src="/favicon.svg" alt="" /><span>Memory palace study</span>`;
  return el;
}

function shell(wide = false) {
  const el = document.createElement("div");
  el.className = wide ? "shell wide" : "shell";
  el.appendChild(brand());
  return el;
}

function title(text: string, lede?: string) {
  const box = document.createElement("div");
  const h = document.createElement("h1");
  h.textContent = text;
  box.appendChild(h);
  if (lede) {
    const p = document.createElement("p");
    p.className = "lede";
    p.textContent = lede;
    box.appendChild(p);
  }
  return box;
}

function render() {
  scene?.dispose();
  scene = null;
  root.replaceChildren();
  window.scrollTo(0, 0);
  if (route === "day7") {
    renderDay7();
    return;
  }
  if (route === "data") {
    renderData();
    return;
  }
  renderDay0();
}

function renderDay0() {
  if (day0 === "encoding" && session) {
    renderEncoding();
    return;
  }
  const page = shell();
  if (error) {
    const n = document.createElement("p");
    n.className = "notice";
    n.textContent = error;
    page.appendChild(n);
  }
  if (day0 === "code") page.appendChild(codeScreen(false));
  else if (day0 === "consent") page.appendChild(consentScreen());
  else if (day0 === "brief") page.appendChild(briefScreen());
  else if (day0 === "intro") page.appendChild(introScreen());
  else if (day0 === "recall") page.appendChild(recallScreen("day0"));
  else if (day0 === "location") page.appendChild(locationScreen("day0"));
  else if (day0 === "tlx") page.appendChild(tlxScreen());
  else if (day0 === "ssq") page.appendChild(ssqScreen());
  else if (day0 === "between") page.appendChild(betweenScreen());
  else if (day0 === "done") page.appendChild(doneScreen());
  root.appendChild(page);
}

function codeScreen(forDay7: boolean) {
  const wrap = document.createElement("div");
  wrap.appendChild(
    title(
      forDay7 ? "Memory test" : "Memory palace study",
      forDay7
        ? "Enter the same participant code you used before."
        : "Enter the participant code from the researcher.",
    ),
  );
  const field = document.createElement("div");
  field.className = "field";
  field.innerHTML = `<label for="code">Participant code</label>`;
  const input = document.createElement("input");
  input.id = "code";
  input.type = "text";
  input.autocomplete = "off";
  input.value = codeDraft;
  input.addEventListener("input", () => {
    codeDraft = input.value;
  });
  field.appendChild(input);
  wrap.appendChild(field);

  const importRow = document.createElement("div");
  importRow.className = "field";
  const file = document.createElement("input");
  file.type = "file";
  file.accept = "application/json";
  file.hidden = true;
  file.addEventListener("change", async () => {
    const f = file.files?.[0];
    if (!f) return;
    try {
      const incoming = JSON.parse(await f.text()) as StudySession;
      const local = loadLocal(incoming.participantCode);
      session = importJson(local, incoming);
      codeDraft = session.participantCode;
      await save();
      error = "";
      render();
    } catch {
      flash("Could not read that JSON file.");
    }
  });
  const lab = document.createElement("button");
  lab.type = "button";
  lab.className = "btn-ghost";
  lab.textContent = "Import a saved session";
  lab.addEventListener("click", () => file.click());
  file.id = "import";
  importRow.append(lab, file);
  wrap.appendChild(importRow);

  const actions = document.createElement("div");
  actions.className = "actions";
  actions.appendChild(
    btn("Continue", "btn-primary", async () => {
      if (!isValidCode(codeDraft)) {
        flash("Use a code with at least two characters.");
        return;
      }
      const code = normalizeCode(codeDraft);
      const local = loadLocal(code);
      const remote = await fetchRemote(code);
      session = local ?? remote ?? createSession(code);
      if (local && remote) session = importJson(local, remote);
      else if (!local && remote) session = remote;
      log(session, forDay7 ? "day7_code_entered" : "code_entered", {
        orderId: session.assignment.orderId,
      });
      await save();
      error = "";
      if (forDay7) {
        day7 = "intro";
      } else {
        day0 = "consent";
      }
      render();
    }),
  );
  wrap.appendChild(actions);
  return wrap;
}

function consentScreen() {
  const wrap = document.createElement("div");
  wrap.appendChild(
    title(
      "Consent",
      "This is a memory study. You will learn everyday objects in a room, once in immersive VR on a Quest headset and once on a computer screen. You can stop at any time.",
    ),
  );
  const p = document.createElement("p");
  p.className = "consent";
  p.textContent =
    "Risk is low: tiredness, or in VR some people feel nausea. Take the headset off if that happens. Data are stored under your anonymous code. You must be 18 or older.";
  wrap.appendChild(p);

  const a = check("I am 18 or older and I agree to take part.");
  const b = check("I do not currently have strong nausea, migraine, or illness that would make a headset unsafe.");
  wrap.append(a.el, b.el);

  const actions = document.createElement("div");
  actions.className = "actions";
  const next = btn("Start", "btn-primary", async () => {
    if (!a.input.checked || !b.input.checked) {
      flash("Tick both boxes to continue.");
      return;
    }
    if (!session) return;
    session.consentAt = new Date().toISOString();
    log(session, "consent");
    await save();
    error = "";
    day0 = "brief";
    render();
  });
  actions.appendChild(next);
  wrap.appendChild(actions);
  return wrap;
}

function check(label: string) {
  const el = document.createElement("label");
  el.className = "check";
  const input = document.createElement("input");
  input.type = "checkbox";
  const span = document.createElement("span");
  span.textContent = label;
  el.append(input, span);
  return { el, input };
}

function briefScreen() {
  if (!session) return document.createElement("div");
  const first = session.assignment.first;
  const wrap = document.createElement("div");
  wrap.appendChild(
    title(
      "What you will do",
      "You will visit 12 spots in the same room, in a fixed order. Touch or click each glowing spot to show an object for about 10 seconds. Remember the object and where it was.",
    ),
  );
  const n = document.createElement("p");
  n.className = "notice";
  n.textContent =
    first.condition === "vr"
      ? "First condition: immersive VR on a Meta Quest. Open this same address in the Quest Browser if you are not already there."
      : "First condition: the 3D room on this screen, with mouse and keyboard.";
  wrap.appendChild(n);
  const actions = document.createElement("div");
  actions.className = "actions";
  actions.appendChild(
    btn("Continue", "btn-primary", async () => {
      slot = "first";
      log(session!, "brief_shown", { first: first.condition, list: first.listId });
      await save();
      day0 = "intro";
      render();
    }),
  );
  wrap.appendChild(actions);
  return wrap;
}

function introScreen() {
  if (!session) return document.createElement("div");
  const data = conditionSlot(session, slot);
  const wrap = document.createElement("div");
  const which = slot === "first" ? "First room" : "Second room";
  wrap.appendChild(
    title(
      which,
      data.condition === "vr"
        ? "Put the headset on. Enter VR, wait until the room is visible, then confirm Ready in the headset. Walk to each glowing spot and touch it. Point and press the trigger to teleport if you cannot reach it. Encoding does not start on the menu screen."
        : "You will see the same living room on this screen. Walk with W A S D and look by dragging the mouse. Click each numbered spot to show the object.",
    ),
  );
  if (data.condition === "vr") {
    const n = document.createElement("p");
    n.className = "notice";
    n.textContent =
      "On a Quest, the next screen shows Enter VR. Wait until the room is visible, then press Ready in the headset. On a laptop, open this same address in the Quest Browser over HTTPS.";
    wrap.appendChild(n);
  }
  const actions = document.createElement("div");
  actions.className = "actions";
  actions.appendChild(
    btn(data.condition === "vr" ? "Open the VR room" : "Open the room", "btn-primary", async () => {
      log(session!, "condition_intro", { slot, condition: data.condition, listId: data.listId });
      await save();
      day0 = "encoding";
      render();
    }),
  );
  wrap.appendChild(actions);
  return wrap;
}

function renderEncoding() {
  if (!session) return;
  const data = conditionSlot(session, slot);
  const stage = document.createElement("div");
  stage.className = "stage";
  const hud = document.createElement("div");
  hud.className = "hud";
  const p = document.createElement("p");
  p.textContent = statusText || "Preparing the room.";
  hud.appendChild(p);
  let readyBtn: HTMLButtonElement | null = null;
  if (data.condition === "desktop") {
    readyBtn = btn("Ready", "btn-primary", () => scene?.confirmDesktopReady());
    hud.appendChild(readyBtn);
  }
  stage.appendChild(hud);
  root.appendChild(stage);
  scene = new StudyScene(stage);
  scene.startEncoding(session, data, {
    onStatus: (text) => {
      statusText = text;
      p.textContent = text;
      if (readyBtn && text.startsWith("Spot")) readyBtn.remove();
    },
    onFinished: async () => {
      statusText = "";
      log(session!, "encoding_ui_finished", { slot });
      await save();
      day0 = "recall";
      render();
    },
  });
}

function recallScreen(day: "day0" | "day7") {
  if (!session) return document.createElement("div");
  const listId = (day === "day0" ? conditionSlot(session, slot) : day7Slot(session, slot)).listId;
  const wrap = document.createElement("div");
  wrap.appendChild(
    title(
      "Write the objects you remember",
      "One name per line. Guessing is fine. Do not look anything up.",
    ),
  );
  const area = document.createElement("textarea");
  area.setAttribute("aria-label", "Objects you remember");
  wrap.appendChild(area);
  const actions = document.createElement("div");
  actions.className = "actions";
  actions.appendChild(
    btn("Continue", "btn-primary", async () => {
      const scored = scoreFreeRecall(area.value, objectsFor(listId));
      if (day === "day0") {
        conditionSlot(session!, slot).freeRecall = scored;
      } else {
        day7Slot(session!, slot).freeRecall = scored;
      }
      log(session!, "free_recall_submit", { day, slot, hits: scored.hits });
      await save();
      if (day === "day0") day0 = "location";
      else day7 = "location";
      render();
    }),
  );
  wrap.appendChild(actions);
  return wrap;
}

function locationScreen(day: "day0" | "day7") {
  if (!session) return document.createElement("div");
  const listId = (day === "day0" ? conditionSlot(session, slot) : day7Slot(session, slot)).listId;
  const wrap = document.createElement("div");
  wrap.appendChild(
    title("Place each object on the map", "Use the numbered spots. Leave an object unplaced if you do not know."),
  );
  const map = locationMap(objectsFor(listId));
  wrap.appendChild(map.el);
  const actions = document.createElement("div");
  actions.className = "actions";
  actions.appendChild(
    btn("Continue", "btn-primary", async () => {
      const scored = scoreLocationRecall(
        map.getAssignments(),
        objectsFor(listId),
        LOCI.map((l) => l.id),
      );
      if (day === "day0") conditionSlot(session!, slot).locationRecall = scored;
      else day7Slot(session!, slot).locationRecall = scored;
      log(session!, "location_recall_submit", { day, slot, correct: scored.correct });
      await save();
      if (day === "day0") day0 = "tlx";
      else {
        if (slot === "first") {
          slot = "second";
          day7 = "between";
        } else {
          session!.day7.completedAt = new Date().toISOString();
          day7 = "done";
        }
      }
      render();
    }),
  );
  wrap.appendChild(actions);
  return wrap;
}

function tlxScreen() {
  const wrap = document.createElement("div");
  wrap.appendChild(
    title(
      "Workload",
      "NASA-TLX. Mark how the room you just studied felt. For performance, Perfect is 0 and Failure is 100.",
    ),
  );
  const values: Record<string, number> = {};
  NASA_TLX_ITEMS.forEach((item) => {
    values[item.id] = 50;
    const block = document.createElement("div");
    block.className = "scale";
    block.innerHTML = `<header><strong>${item.title}</strong><span class="muted" data-val>50</span></header>
      <p class="prompt">${item.prompt}</p>`;
    const range = document.createElement("input");
    range.type = "range";
    range.min = "0";
    range.max = "100";
    range.value = "50";
    range.addEventListener("input", () => {
      values[item.id] = Number(range.value);
      block.querySelector("[data-val]")!.textContent = range.value;
    });
    const ends = document.createElement("div");
    ends.className = "ends";
    ends.innerHTML = `<span>${item.left}</span><span>${item.right}</span>`;
    block.append(range, ends);
    wrap.appendChild(block);
  });
  const actions = document.createElement("div");
  actions.className = "actions";
  actions.appendChild(
    btn("Continue", "btn-primary", async () => {
      const scores = scoreNasaTlx({
        mental: values.mental ?? 50,
        physical: values.physical ?? 50,
        temporal: values.temporal ?? 50,
        performance: values.performance ?? 50,
        effort: values.effort ?? 50,
        frustration: values.frustration ?? 50,
      });
      conditionSlot(session!, slot).nasaTlx = scores;
      log(session!, "nasa_tlx", { slot, overall: scores.overall });
      await save();
      day0 = "ssq";
      render();
    }),
  );
  wrap.appendChild(actions);
  return wrap;
}

function ssqScreen() {
  const wrap = document.createElement("div");
  wrap.appendChild(
    title("How you feel", "Simulator Sickness Questionnaire. None, slight, moderate, or severe for each symptom."),
  );
  const items = Array(16).fill(0) as number[];
  SSQ_ITEMS.forEach((item, i) => {
    const row = document.createElement("div");
    row.className = "ssq-item";
    const name = document.createElement("div");
    name.textContent = item.label;
    const scale = document.createElement("div");
    scale.className = "ssq-scale";
    SSQ_SCALE.forEach((opt) => {
      const lab = document.createElement("label");
      const input = document.createElement("input");
      input.type = "radio";
      input.name = item.id;
      input.value = String(opt.value);
      if (opt.value === 0) input.checked = true;
      input.addEventListener("change", () => {
        items[i] = opt.value;
      });
      const span = document.createElement("span");
      span.textContent = opt.label;
      lab.append(input, span);
      scale.appendChild(lab);
    });
    row.append(name, scale);
    wrap.appendChild(row);
  });
  const actions = document.createElement("div");
  actions.className = "actions";
  actions.appendChild(
    btn("Continue", "btn-primary", async () => {
      const scores = scoreSsq(items);
      conditionSlot(session!, slot).ssq = scores;
      log(session!, "ssq", { slot, total: scores.total });
      await save();
      if (slot === "first") {
        day0 = "between";
      } else {
        session!.day0.completedAt = new Date().toISOString();
        day0 = "done";
      }
      render();
    }),
  );
  wrap.appendChild(actions);
  return wrap;
}

function betweenScreen() {
  if (!session) return document.createElement("div");
  const next = session.assignment.second;
  const wrap = document.createElement("div");
  wrap.appendChild(downloads(session));
  wrap.appendChild(
    title(
      "First room done",
      next.condition === "vr"
        ? "Next you will learn a new set of objects in immersive VR. Open this address on the Quest if you need to switch devices, and import the JSON you just downloaded."
        : "Next you will learn a new set of objects in the same room on a computer screen.",
    ),
  );
  const actions = document.createElement("div");
  actions.className = "actions";
  actions.appendChild(
    btn("Start the second room", "btn-primary", async () => {
      slot = "second";
      log(session!, "between_conditions", { next: next.condition });
      await save();
      day0 = "intro";
      render();
    }),
  );
  wrap.appendChild(actions);
  return wrap;
}

function doneScreen() {
  if (!session) return document.createElement("div");
  recomputeMetrics(session);
  const wrap = document.createElement("div");
  wrap.appendChild(downloads(session));
  wrap.appendChild(title("Session complete", "Download the files and give them to the researcher. You can close this page."));
  wrap.appendChild(metricsTable(session));
  return wrap;
}

function metricsTable(s: StudySession) {
  const table = document.createElement("table");
  table.className = "metrics";
  table.innerHTML = `<thead><tr><th>Condition</th><th>Day 0 objects</th><th>Day 0 locations</th><th>Day 0 order</th><th>Day 7 objects</th><th>Forgetting</th></tr></thead>`;
  const body = document.createElement("tbody");
  (["vr", "desktop"] as const).forEach((c) => {
    const m = s.metrics[c];
    const tr = document.createElement("tr");
    tr.innerHTML = `<td>${c === "vr" ? "VR" : "2D"}</td><td>${m.day0Hits}</td><td>${m.day0Locations}</td><td>${m.day0OrderPairs}</td><td>${m.day7Hits ?? "—"}</td><td>${m.forgettingHits ?? "—"}</td>`;
    body.appendChild(tr);
  });
  table.appendChild(body);
  return table;
}

function renderDay7() {
  const page = shell(day7 === "location");
  if (error) {
    const n = document.createElement("p");
    n.className = "notice";
    n.textContent = error;
    page.appendChild(n);
  }
  if (day7 === "code") page.appendChild(codeScreen(true));
  else if (day7 === "intro") page.appendChild(day7Intro());
  else if (day7 === "recall") page.appendChild(recallScreen("day7"));
  else if (day7 === "location") page.appendChild(locationScreen("day7"));
  else if (day7 === "between") page.appendChild(day7Between());
  else if (day7 === "done") page.appendChild(day7Done());
  root.appendChild(page);
}

function day7Intro() {
  if (!session) return document.createElement("div");
  session.day7.startedAt = session.day7.startedAt ?? new Date().toISOString();
  const first = session.assignment.first;
  const wrap = document.createElement("div");
  wrap.appendChild(
    title(
      "Write what you remember",
      first.condition === "vr"
        ? "First, the objects from the headset room. Then the objects from the computer screen."
        : "First, the objects from the computer screen. Then the objects from the headset room.",
    ),
  );
  const actions = document.createElement("div");
  actions.className = "actions";
  actions.appendChild(
    btn("Continue", "btn-primary", async () => {
      slot = "first";
      log(session!, "day7_start", {});
      await save();
      day7 = "recall";
      render();
    }),
  );
  wrap.appendChild(actions);
  return wrap;
}

function day7Between() {
  if (!session) return document.createElement("div");
  const next = session.assignment.second;
  const wrap = document.createElement("div");
  wrap.appendChild(
    title(
      "Second list",
      next.condition === "vr"
        ? "Now the objects from the headset room."
        : "Now the objects from the computer screen.",
    ),
  );
  const actions = document.createElement("div");
  actions.className = "actions";
  actions.appendChild(
    btn("Continue", "btn-primary", () => {
      day7 = "recall";
      render();
    }),
  );
  wrap.appendChild(actions);
  return wrap;
}

function day7Done() {
  if (!session) return document.createElement("div");
  recomputeMetrics(session);
  const wrap = document.createElement("div");
  wrap.appendChild(downloads(session));
  wrap.appendChild(title("Thank you", "Download the files for the researcher."));
  wrap.appendChild(metricsTable(session));
  return wrap;
}

function renderData() {
  const page = shell(true);
  page.appendChild(title("Researcher data", "Local sessions on this browser. Import JSON from the Quest if needed."));
  if (session) page.appendChild(downloads(session));

  const sync = document.createElement("p");
  sync.className = "lede";
  sync.textContent = supabaseEnabled()
    ? "Supabase is configured. Sessions also try to sync when saved."
    : "Supabase is unset. Everything stays in this browser plus downloads.";
  page.appendChild(sync);

  const codes = listLocalCodes();
  if (codes.length) {
    const table = document.createElement("table");
    table.className = "metrics";
    table.innerHTML = `<thead><tr><th>Code</th><th>Order</th><th>Day 0</th><th>Day 7</th></tr></thead>`;
    const body = document.createElement("tbody");
    codes.forEach((code) => {
      const s = loadLocal(code);
      if (!s) return;
      const tr = document.createElement("tr");
      tr.innerHTML = `<td>${s.participantCode}</td><td>${s.assignment.label}</td><td>${day0Complete(s) ? "Yes" : "No"}</td><td>${day7Complete(s) ? "Yes" : "No"}</td>`;
      tr.style.cursor = "pointer";
      tr.addEventListener("click", () => {
        session = s;
        render();
      });
      body.appendChild(tr);
    });
    table.appendChild(body);
    page.appendChild(table);
  } else {
    const p = document.createElement("p");
    p.className = "muted";
    p.textContent = "No local sessions yet.";
    page.appendChild(p);
  }

  if (session) page.appendChild(metricsTable(session));

  const file = document.createElement("input");
  file.type = "file";
  file.accept = "application/json";
  file.addEventListener("change", async () => {
    const f = file.files?.[0];
    if (!f) return;
    const incoming = JSON.parse(await f.text()) as StudySession;
    session = importJson(session, incoming);
    await save();
    render();
  });
  const lab = document.createElement("label");
  lab.textContent = "Import JSON";
  const field = document.createElement("div");
  field.className = "field";
  field.append(lab, file);
  page.appendChild(field);

  const example = btn("Download fake example JSON", "btn-outline", () => {
    window.location.href = "/example-session.json";
  });
  page.appendChild(example);
  root.appendChild(page);
}
