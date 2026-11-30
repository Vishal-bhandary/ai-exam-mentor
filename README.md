# Mentor — an AI prep partner for UPSC CSE

**[Open the live app →](https://vishal-bhandary.github.io/ai-exam-mentor/)**
No signup, no key, nothing to install. It works for every visitor.

A working MVP of an AI-powered mentor for the UPSC Civil Services Examination:
it plans the learner's day, marks their Mains answers against a published
rubric, schedules what they got wrong, and tracks whether any of it is working.

This is one of three connected repositories:

| Repo | What it is |
|---|---|
| **ai-exam-mentor** *(this one)* | The product. |
| [mentor-analytics](https://github.com/Vishal-bhandary/mentor-analytics) | The PostHog instrumentation and the SQL teardown of this product's funnel and retention — including the drop-off it found and the fix that shipped here in response. |
| [llm-answer-eval](https://github.com/Vishal-bhandary/llm-answer-eval) | How far an LLM can be trusted to mark a Mains answer, measured against human scoring. |

![Today's plan](docs/screenshots/today.png)

---

## What it does

**Daily plan.** Sized to a time budget the learner commits to at onboarding,
ordered by revision debt → measured weakness → stated weakness → syllabus
yield. Over-planning is the commonest cause of day-2 churn in a study product;
a plan you cannot finish turns a streak into a guilt trip.

**Prelims practice.** 33 questions with full explanations and — the part most
banks skip — a rationale for *each distractor*: why the option you chose was
attractive. Wrong answers re-enter the revision queue via SM-2.

**Mains answer evaluation.** The reason the product exists. Every question
carries a weighted rubric, shown *before* writing. Answers are scored criterion
by criterion, and the engine that produced the score is labelled on every
result.

![Mains evaluation](docs/screenshots/mains-evaluation.png)

**Spaced revision.** SM-2 with per-item ease factors, most-lapsed items first.

**Progress.** Accuracy by topic, answer-writing trend, consistency heatmap.

**Event Inspector.** A live view of the analytics stream, in the product. Open
it from the bottom-right corner — you can read every event this app emits
without a PostHog login.

![Event inspector](docs/screenshots/event-inspector.png)

---

## The two decisions worth arguing about

### 1. The API key is never in the browser

The app is a static site. Shipping an Anthropic key in the bundle would make
the demo "work" and would also publish the key to anyone who opens devtools.

So evaluation has two engines behind one interface:

- **Default — `rubric-offline`.** A transparent scorer measuring concept
  coverage against the rubric, structure, directive alignment and word
  discipline. Needs nothing. Works for every visitor.
- **Optional — `claude-live`.** The Cloudflare Worker in [`/server`](server),
  which holds the key, pins CORS to one origin, caps input size and rate-limits
  per IP. Enabled by setting `VITE_AI_ENDPOINT`.

Full reasoning: [ADR-001](docs/decisions.md).

### 2. The offline scorer does not pretend to understand

It is lexical. It can verify a concept is *present*; it cannot verify it was
used well. Two things follow:

**It is calibrated, and the calibration is a test that gates the deploy.**
`npm run test:scorer` asserts the scorer separates three constructed bands:

```
                      content criteria only
  band                gold   off-topic   padded
  ----------------------------------------------
  mean                 82%          3%       0%
  separation (gold - off-topic): 79 points
```

**It never awards the top band.** Content criteria are capped at 85%, because
the distance between "mentions fiscal federalism" and "argues about fiscal
federalism" is exactly what a lexical scorer cannot see. Reserving that band
costs the learner nothing and stops the product asserting a certainty it does
not have.

Both of these were found by writing the test, not by inspection. The first run
caught two real defects: the scorer missed a synonym the model answer itself
used, and restating the question scored 45% on one question because the
question contains the rubric's keywords. Both are fixed in the scorer, not by
moving the thresholds.

---

## Run it

```bash
npm install
```

```bash
npm run dev
```

| Command | What it does |
|---|---|
| `npm run dev` | Dev server at `localhost:5173`. |
| `npm run build` | Typecheck and production build. |
| `npm run test:scorer` | Scorer calibration. Gates the deploy. |
| `npm run typecheck` | `tsc --noEmit`. |

Everything is optional configuration — copy `.env.example` to `.env` if you
want PostHog or live evaluation. Without it the app runs fully, with a no-op
analytics shim and the offline scorer.

> **Note:** if your shell has `NODE_ENV=production` set, use
> `npm install --include=dev`, or npm will silently skip the build toolchain.

---

## How it is built

```
src/
├── data/            syllabus, 33 MCQs, 8 Mains questions with rubrics
├── lib/
│   ├── analytics.ts   typed event contract — every event declared here
│   ├── evaluator.ts   two scoring engines behind one interface
│   ├── planner.ts     daily plan generation
│   ├── srs.ts         SM-2
│   └── store.ts       reducer + localStorage + streak accounting
├── components/      one file per screen
scripts/
└── validate-scorer.ts  the calibration test
server/              Cloudflare Worker for live Claude evaluation
docs/                PRD, metrics, ADRs, experiments
```

React 18 + TypeScript + Vite. No CSS framework, no chart library, no state
library — the charts and the heatmap are hand-rolled SVG. Three runtime
dependencies in total, of which one is `posthog-js`.

TypeScript is strict, including `noUncheckedIndexedAccess`. The build fails on
a type error and CI fails on a calibration regression.

---

## Documentation

| Document | What is in it |
|---|---|
| [PRD.md](docs/PRD.md) | The problem, who it is for, what is out of scope and why, success bars, known gaps. |
| [metrics.md](docs/metrics.md) | North star, metric tree, full event taxonomy, and the definitions of activation and retention that the SQL and the product share. |
| [decisions.md](docs/decisions.md) | Five ADRs, each with the cost we accepted. |
| [experiments.md](docs/experiments.md) | Five experiment specs. One is shipped; its result is measured in the analytics repo. |

---

## Honest limitations

1. **The question bank is LLM-generated and not reviewed by a subject expert.**
   It exercises the product loop. Do not prepare from it. Measuring how far
   LLM-authored assessment content can be trusted is the job of
   [llm-answer-eval](https://github.com/Vishal-bhandary/llm-answer-eval).
2. **All state is local to the browser.** No account, no sync. Clearing site
   data resets everything. [ADR-002](docs/decisions.md) covers why, and when
   that stops being the right call.
3. **No evidence from real learners.** Every behavioural claim in the PRD is a
   hypothesis with an experiment attached. The funnel numbers in the analytics
   repo are measured against *synthetic* behaviour and validate the pipeline,
   not the claim.
4. **`pyqWeight` is a product heuristic, not a published statistic.** It orders
   topics internally and is never shown to the learner as data.

---

Built by [Vishal Bhandary](https://github.com/Vishal-bhandary).
