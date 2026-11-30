# Architecture decision records

Each record states the decision, the constraint that forced it, the options
rejected, and the cost we accepted. The cost section is the only part that
matters in a review.

---

## ADR-001 — The Anthropic API key never reaches the browser

**Status:** accepted

**Context.** The product must be openable from a link by anyone, with no
signup and no setup, because its primary job is to be *looked at*. That points
at a static host — GitHub Pages. But the flagship feature is LLM evaluation of
a written answer, and a static site has no server to hold a key in.

**Options considered.**

| Option | Verdict |
|---|---|
| Ship the key in the bundle with a browser-direct call | Rejected. The key is extractable from the JS in under a minute. Any spend limit is someone else's budget until it trips. A PM who ships this has answered the "balance speed and quality" question badly. |
| Ask each visitor to paste their own key | Rejected. It converts a 10-second demo into a 10-minute signup at a third party. Nobody evaluating a portfolio does this. |
| Disable AI entirely in the demo | Rejected. The one thing worth demonstrating would be absent. |
| **Two engines: a committed content bank and a deterministic offline scorer by default, an optional Worker for live Claude** | **Accepted.** |

**Decision.** `src/lib/evaluator.ts` exposes one `evaluate()` function with two
implementations behind it. The default is a transparent offline rubric scorer
that needs nothing. If `VITE_AI_ENDPOINT` is set, evaluation routes to the
Cloudflare Worker in `/server`, which holds the key, enforces CORS to one
origin, caps input size and rate-limits per IP.

**Costs we accepted.**

- The default experience is scored by lexical matching, not comprehension. We
  mitigate by labelling the engine on every result, and by shipping a
  calibration test (`npm run test:scorer`) that proves the offline scorer
  separates a model answer from an off-topic one by 89 points — and by
  publishing the gap it *cannot* close in the companion repo.
- Two code paths to keep in sync. Bounded by both consuming the same rubric
  objects from `src/data/mains.ts`.

---

## ADR-002 — All learner state is local, with no account

**Status:** accepted, with a known expiry

**Context.** The MVP needs to prove that a daily plan plus rubric evaluation
produces a habit. It does not need to prove it can run a database.

**Decision.** The entire learner state is one JSON blob in `localStorage`,
versioned by `schemaVersion`. A version mismatch resets rather than migrates.

**Costs we accepted.**

- Clearing site data destroys everything. Stated plainly in the product's "How
  it works" screen rather than buried.
- No cross-device sync, which is a real limitation for a learner who studies on
  a phone and writes answers on a laptop — plausibly the majority.
- Analytics is the only durable record of behaviour, which is a reason the
  event taxonomy had to be right on day one rather than "later".

**Expiry.** This decision stops being correct the moment two things are true:
retention past D7 is above a bar worth defending, and learners ask for sync
unprompted. At that point the migration is: the state blob is already a
serialisable document, so it becomes a row.

---

## ADR-003 — The rubric is published to the learner before they write

**Status:** accepted

**Context.** The obvious design reveals the marking scheme with the score, as
most answer-evaluation products do. It demos better: the feedback feels like a
revelation.

**Decision.** The full weighted rubric is shown above the writing box, before
a single word is typed.

**Rationale.** A score the learner cannot predict teaches nothing; it only
ranks. An examiner's criteria are not a secret in the real exam either — the
UPSC syllabus and the directive word state them. Hiding them optimises the
demo at the cost of the learning outcome, which is the wrong trade for a
product whose entire claim is mentorship.

**Cost we accepted.** Some learners will pattern-match the rubric and write to
the keywords rather than the argument. That is a real failure mode. It is also
exactly what the offline scorer rewards, which is why the calibration test
includes a "padded" band and why that band must stay below 25%.

---

## ADR-004 — Streaks extend on any completed task, not on a completed plan

**Status:** accepted

**Context.** A streak is the strongest retention lever in a study product and
the easiest one to point at the learner's head.

**Decision.** Completing any single task extends the streak.

**Rationale.** Requiring a full plan punishes an honest 20-minute day. A
learner who does one task and loses their streak anyway learns that partial
effort is worthless, which is the opposite of the lesson a year-long
preparation requires. The plan is already sized to a budget the learner chose;
the streak should not then move the goalposts.

**Cost we accepted.** The streak number overstates depth of engagement. This is
why the north star is answers evaluated and not streak length — the streak is a
retention mechanic, not a measure of learning, and the metric tree keeps them
separate. The counter-hypothesis is written up as a live experiment in
[`experiments.md`](experiments.md).

---

## ADR-005 — No content pipeline in the MVP

**Status:** accepted

**Context.** The "concept" slot in the daily plan is where a curated note or
explainer belongs. Building that means a CMS, an authoring workflow and a
subject-matter reviewer.

**Decision.** The concept block is a timer and a prompt to use the learner's
own material.

**Rationale.** Content is the most expensive thing to build and the easiest to
buy or licence later. Building it before the practice loop has demonstrated
retention risks spending the majority of the budget on the part of the product
that was never the bottleneck.

**Cost we accepted.** The concept block is visibly thinner than the rest of the
product, and an evaluator may read that as incompleteness rather than
sequencing. It is labelled in the UI as a deliberate omission with the reason,
which is the only honest way to ship a stub.
