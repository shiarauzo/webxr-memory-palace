# Memory palace study

Does memorizing everyday objects in a VR living room (Meta Quest 3S, Quest Browser) lead to better recall one week later than the same task on a laptop screen?

This repo is a static web app: **Three.js + WebXR**, TypeScript, Vite. It runs in immersive VR on a Quest 3S and with mouse and keyboard on a laptop. Day 7 is a web page only — no headset, and day 0 never mentions it.

The app works fully offline (localStorage + JSON/CSV downloads). Supabase is optional.

## Routes

| Path | Who | What |
| --- | --- | --- |
| `/` | Participant, day 0 | Consent, both encoding conditions, immediate recall, NASA-TLX, SSQ |
| `/day7` | Participant, one week later | Free recall + location recall for both lists. No VR. |
| `/data` | Researcher | Local sessions, import/export, fake example |

Give participants **only** `/` on day 0. Send `/day7` later. Do not put the day-7 URL on the day-0 screens.

## Study flow

```mermaid
flowchart TD
  A[Enter participant code] --> B[Consent]
  B --> C[Brief: 12 spots, ~10 s each]
  C --> D{First condition from code}
  D -->|VR| E[Quest: Enter VR]
  E --> F[Wait until session is presenting and frames render]
  F --> G[In-headset Ready]
  G --> H[Guided walkthrough of 12 loci]
  D -->|2D| I[Laptop: show the same room]
  I --> J[On-screen Ready]
  J --> H
  H --> K[Free written recall]
  K --> L[Location recall on top-down map]
  L --> M[NASA-TLX]
  M --> N[SSQ]
  N --> O{Second condition?}
  O -->|Yes| D2[Switch device if needed]
  D2 --> D
  O -->|No| P[Download JSON and CSV]
  P -.-> Q["Day 7 /day7 — researcher sends later"]
  Q --> R[Free recall + map for list 1]
  R --> S[Free recall + map for list 2]
  S --> T[Forgetting = day 0 hits − day 7 hits]
```

Encoding in VR **does not start** when the Enter VR button is pressed. It waits until `renderer.xr.isPresenting` is true, several XR frames have rendered, and the participant confirms Ready on a wrapping in-headset panel. That avoids the earlier-app bug where trials began before the VR view had actually appeared.

## Conditions and counterbalancing

Every participant does **both** conditions, in the **same room**, with the **same 12 loci**, and **two non-overlapping lists** of 12 objects. Order and list assignment are deterministic from the participant code (FNV-1a hash mod 4).

| Order | Code hash mod 4 | First | Second |
| --- | --- | --- | --- |
| VR-A, then 2D-B | 0 | VR, list A | 2D, list B |
| VR-B, then 2D-A | 1 | VR, list B | 2D, list A |
| 2D-A, then VR-B | 2 | 2D, list A | VR, list B |
| 2D-B, then VR-A | 3 | 2D, list B | VR, list A |

```mermaid
flowchart LR
  subgraph lists
    A[List A: apple, lamp, book, mug, clock, houseplant, key, shoe, umbrella, bottle, scissors, headphones]
    B[List B: banana, candle, pen, plate, camera, flower, padlock, hat, backpack, glass, hammer, watch]
  end
  subgraph loci["Loci 1–12, fixed order"]
    L[Door → coat rack → window → bookshelf → desk → chair → side table → plant stand → mantel → sofa → coffee table → rug]
  end
```

Same pairing rule in both conditions: object *i* of the assigned list is shown at locus *i*.

## Run locally

```bash
npm install
npm test
npm run dev
```

Open http://localhost:5173. Add `?fast=1` to shorten the 10 s encoding (researcher testing only).

### HTTPS for the Quest

WebXR on the headset needs **HTTPS** (or localhost). Options:

1. Deploy to Vercel and open the `https://` URL in the Quest Browser.
2. Local HTTPS:

```bash
npm run dev:https
```

Then either:

- `adb reverse tcp:5173 tcp:5173` and open `https://127.0.0.1:5173` on the Quest, accepting the dev certificate, or
- open `https://<your-lan-ip>:5173` if the self-signed cert is trusted.

`vercel.json` sends `Permissions-Policy: xr-spatial-tracking=(self)` so the immersive session is allowed.

## Deploy on Vercel

This is a static Vite app. No serverless functions.

1. Import `shiarauzo/webxr-memory-palace` in Vercel (or `vercel` from this folder).
2. Framework preset: Vite. Build command: `npm run build`. Output: `dist`.
3. You do **not** need environment variables for a local-only study.
4. Optional Supabase: set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` on the project (Production + Preview). Never add a `service_role` key.
5. SPA routes `/day7` and `/data` are rewritten to `index.html` in `vercel.json`.

After deploy, Quest: Quest Browser → the HTTPS URL → participant code → Enter VR. Laptop: the same URL for the 2D condition and for `/day7`.

## Supabase (optional)

The app runs with both fields empty in `src/config.ts`. To sync across Quest and laptop:

1. Create a free project.
2. Run `schema.sql` in the SQL editor.
3. Copy the **Project URL** and **anon public** key into `src/config.ts`, or set the two `VITE_` variables on Vercel.
4. Sessions upsert to `public.sessions` by `participant_code`.

If sync is unset, after the VR block on the Quest use **Download JSON**, then **Import** on the laptop before the 2D block (or the other way around).

## Data that gets saved

Every action is an event with `t` (ISO) and `tMs`. Downloads:

| File | Contents |
| --- | --- |
| `{code}_webxr-memory-palace.json` | Full session: assignment, events, recall, questionnaires, metrics |
| `{code}_webxr-memory-palace_metrics.csv` | One row per condition: hits, locations, order, day 7, forgetting, TLX, SSQ |
| `{code}_webxr-memory-palace_events.csv` | Append-only event log |
| `{code}_webxr-memory-palace_recall.csv` | Per object: recalled?, recall position, location assigned, location correct |

### JSON session (top level)

| Field | Meaning |
| --- | --- |
| `participantCode` | Normalized code |
| `assignment` | `orderId` 0–3, first/second `{ condition, listId }` |
| `events[]` | `{ t, tMs, type, ... }` |
| `day0.first` / `day0.second` | Encoding, free recall, location recall, NASA-TLX, SSQ, XR gate timestamps |
| `day7.first` / `day7.second` | Free recall and location recall only |
| `metrics.vr` / `metrics.desktop` | Hits, locations, order pairs, forgetting |

### Metrics CSV columns

| Column | Meaning |
| --- | --- |
| `day0_hits` | Objects correctly named on day 0 (0–12) |
| `day0_locations` | Objects placed on the correct locus |
| `day0_order_pairs` | Adjacent pairs recalled in encoding order |
| `day0_serial_position` | Objects in the correct serial slot |
| `day7_hits` / `day7_locations` | Same tests one week later |
| `forgetting_hits` | **Primary:** `day0_hits − day7_hits` |
| `forgetting_locations` | `day0_locations − day7_locations` |
| `nasa_tlx_*` | Raw TLX 0–100 and unweighted overall mean |
| `ssq_*` | Kennedy et al. 1993 weighted N, O, D, Total |
| `encoding_started_after_xr_ready` | `true` if VR encoding waited for presenting frames + Ready |

### Event types (non-exhaustive)

`code_entered`, `consent`, `encoding_ready_prompt`, `xr_session_start`, `xr_presenting`, `xr_frames_ok`, `encoding_start`, `locus_shown`, `encoding_end`, `free_recall_submit`, `location_recall_submit`, `nasa_tlx`, `ssq`, `day7_start`

NASA-TLX is scored as **raw TLX** (mean of six 0–100 ratings; Performance is Perfect=0, Failure=100). SSQ uses the 16 items (None=0 … Severe=3) and the standard weights: nausea × 9.54, oculomotor × 7.58, disorientation × 13.92, total × 3.74.

## Quest checklist

1. HTTPS URL in **Quest Browser** (not the Quest Store browser wrapper if it blocks WebXR).
2. Guardian / play space set. Seated or standing is fine; the walkthrough teleports the room to each locus.
3. Enter VR → wait until the panel says the headset is presenting → trigger **Ready**.
4. After 12 objects, the session exits VR for typed recall (Quest keyboard or continue on the laptop with imported JSON).

## Screenshots

Captured from the laptop browser (`?fast=1` for encoding). Day 0 never mentions the delayed test.

| Screen | |
| --- | --- |
| Participant code | ![Home](docs/screenshots/01-home.png) |
| 2D encoding, waiting for Ready | ![Ready](docs/screenshots/05-encoding-ready.png) |
| Object at a locus | ![Locus](docs/screenshots/06-encoding-locus.png) |
| Location recall | ![Map](docs/screenshots/08-location-map.png) |
| NASA-TLX | ![TLX](docs/screenshots/09-nasa-tlx.png) |
| Day 7 test | ![Day 7](docs/screenshots/13-day7-home.png) |
| Day 7 metrics | ![Done](docs/screenshots/16-day7-done.png) |
| VR gate (desktop Chrome has no WebXR) | ![VR](docs/screenshots/19-vr-encoding-gate.png) |

## Design notes

VR instruction panels wrap and auto-size (`src/scene/textPanel.ts`). Long strings are split on words, then on characters if a token is wider than the panel, so text is not clipped the way single-line `fillText` plates were in the earlier pointing app.

No real participant data is in this repo. `public/example-session.json` is labeled `EXAMPLE_FAKE`.
