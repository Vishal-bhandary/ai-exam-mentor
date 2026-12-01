# Mentor — an AI prep partner for UPSC Civil Services

**[Open the live app →](https://vishal-bhandary.github.io/ai-exam-mentor/)**
No signup, no key, nothing to install.

A working product, not a prototype: ten screens, a mentor that retrieves
rather than invents, 20 topics written up at three depths, 70 practice
questions, spaced revision, answer marking against published rubrics, and a
typed analytics contract behind all of it.

![Dashboard](docs/screenshots/dashboard.png)

One of three connected repositories:

| Repo | What it is |
|---|---|
| **ai-exam-mentor** *(this one)* | The product. |
| [mentor-analytics](https://github.com/Vishal-bhandary/mentor-analytics) · [**dashboard →**](https://vishal-bhandary.github.io/mentor-analytics/) | PostHog instrumentation and the SQL teardown of this product's funnel — the drop-off it found, the fix built, and the experiment readout that did not support shipping it. |
| [llm-answer-eval](https://github.com/Vishal-bhandary/llm-answer-eval) · [**results →**](https://vishal-bhandary.github.io/llm-answer-eval/) | How far an LLM can be trusted to mark a Mains answer, measured. It is why this product ships a deterministic scorer rather than a model. |

---

## Try it in three minutes

1. **Open the link and load Ananya Sharma** — a beginner from the demo set. The
   banner tells you whose data you are looking at, and every number on screen
   is computed from her seeded attempts rather than asserted.
2. **Go to AI Mentor and ask** *"What is the difference between Fundamental
   Rights and DPSPs?"* You get a comparison table, the confusion note written
   for that exact pair, the sources, and a trace line saying which entries were
   retrieved.
3. **Then ask** *"Why am I getting Polity questions wrong?"* It reads her
   actual attempt record and names the topics. Ask it about Brazil and it
   tells you it does not know.

---

## The decision that shapes everything

**The mentor retrieves. It does not generate.**

Ask a model about Article 32 and it answers confidently whether or not it is
right, and a student cannot tell the difference. So the factual path has no
generative step: classify the intent, resolve the topic, retrieve the entry,
compose from what was retrieved, show the sources.

```
question → intent → topic → retrieval → composition → sources + next actions
```

The mentor **cannot** state a constitutional article that is not in the
knowledge base, because it has nothing to state it from. The cost is that it
knows twenty topics and says so when you leave them — visible within about
four questions. That is the right trade for an exam product.

With `VITE_AI_ENDPOINT` configured, the *same retrieval* feeds Claude through
the Worker in [`/server`](server), which is retrieval-augmented generation in
the ordinary sense. The retrieval stays authoritative either way.

[ADR-006](docs/decisions.md) has the full argument.

![AI Mentor](docs/screenshots/mentor.png)

---

## What is in it

| Screen | What it does |
|---|---|
| **Dashboard** | Today's plan, your vitals, and one recommendation derived from your record — or an admission that there is nothing to derive from yet. |
| **AI Mentor** | Explain, compare, test, analyse mistakes, make notes, plan, or talk you back after a bad week. Eight intents, each composed differently. |
| **My Study Plan** | Seven days. Move a task or shrink the day — a plan that silently grows is how preparation gets abandoned. |
| **Learn** | 20 topics in four stages: understand, explore, practise, review. Three explanation depths each. |
| **Practice** | Five modes including a weak-areas set drawn from what you have got wrong, and a timed set at real exam pacing. |
| **Mock Tests** | Sectional tests, and a plain explanation of why there is no full-length paper. |
| **Revision** | SM-2 scheduling with per-item ease factors. Most-lapsed first. |
| **Performance** | Accuracy by subject and topic, trend across attempt blocks, consistency. Empty when there is nothing measured. |
| **My Library** | Notes, summaries and answers you saved, each keeping its topic. |
| **Profile** | Settings, what the build actually contains, and how it is wired. |

---

## Honesty is a feature here, not a disclaimer

Four places where the product says something awkward rather than something
flattering:

- **The mentor refuses.** Out-of-scope questions get *"I do not have verified
  material on that, so I am not going to improvise"* and a list of what it does
  hold.
- **The marker caps itself.** The offline scorer never awards the top band on a
  content criterion, because it can verify a concept is present but not that it
  was used well. The result screen says so.
- **Empty screens stay empty.** Performance with no attempts says so instead of
  rendering a placeholder chart.
- **Missing features explain themselves.** No full-length mock, no PDF upload —
  both with the reason in the interface.

---

## Four things the tests caught

Each is gated in CI. None was found by looking.

| Test | What it caught |
|---|---|
| `npm run test:data` | Two topics with no practice questions and two explanations too short to be useful — dead ends a learner would hit before anyone else did. |
| `npm run test:mentor` | Four routing bugs, including `/haven'?t/` which could never match because the normaliser strips apostrophes to spaces, so *"I haven't studied"* fell through to the explainer. |
| `npm run test:scorer` | The scorer missing a synonym its own model answer used, and question-echo scoring 45% — restating the prompt earned marks, because the question contains the rubric's keywords. |
| Type-checked event union | An undeclared `practice_started` event, caught at compile time rather than as a hole in a funnel three weeks later. |

```
  question                                             intent     topic
  ------------------------------------------------------------------------
  Explain the difference between FR and DPSPs          compare    Fundamental Rights
  Why is judicial review important?                    socratic   Judiciary
  Why am I getting Polity questions wrong?             analyse    —
  What is the capital of Brazil?                       unknown    —

  23 cases routed correctly
```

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
| `npm run test:data` | Curriculum, knowledge base and seed integrity. |
| `npm run test:mentor` | Intent routing and grounding. |
| `npm run test:scorer` | Answer-marker calibration. |

Everything else is optional — copy `.env.example` to `.env` for PostHog or live
marking. Without it the app runs fully.

> If your shell has `NODE_ENV=production`, use `npm install --include=dev`, or
> npm silently skips the build toolchain.

---

## How it is built

```
src/
├── data/
│   ├── curriculum.ts    7 subjects, 20 topics with objectives and prerequisites
│   ├── knowledge.ts     the retrieval corpus — 3 depths, grouped points, sources
│   ├── questions.ts     70 questions, each with per-distractor rationale
│   ├── mains.ts         8 questions with published weighted rubrics
│   └── personas.ts      the demo dataset, seeded as real records
├── lib/
│   ├── mentor.ts        intent → topic → retrieval → composition
│   ├── analytics.ts     typed event contract; every event declared here
│   ├── evaluator.ts     two marking engines behind one interface
│   ├── session.ts       plan generation, derived figures, persona loading
│   ├── reducer.ts       all state transitions
│   └── srs.ts           SM-2
├── screens/             one file per destination
scripts/                 the three gated tests
server/                  Cloudflare Worker for live Claude marking
docs/                    PRD, metrics, 9 ADRs, 9 experiments
```

React 18 + TypeScript + Vite. No CSS framework, no chart library, no state
library — charts and the heatmap are hand-rolled SVG. Strict TypeScript
including `noUncheckedIndexedAccess`.

**The analytics SDK is not in the first-paint path.** It loads on demand, and
when no PostHog key is set at build time Vite proves the import unreachable and
drops it entirely — so the public demo ships 428 kB with no analytics code at
all, and a configured build gets it as a deferred 174 kB chunk.

---

## Documentation

| Document | What is in it |
|---|---|
| [PRD.md](docs/PRD.md) | The problem, who it is for, what is out of scope and why, success bars, known gaps. |
| [metrics.md](docs/metrics.md) | North star, metric tree, the full event taxonomy, and the definitions the SQL and the product share. |
| [decisions.md](docs/decisions.md) | Nine ADRs, each with the cost accepted. |
| [experiments.md](docs/experiments.md) | Nine experiment specs. One has a readout, and it did not support shipping. |

---

## What is wrong with it

1. **The content is LLM-written and not expert-reviewed.** Twenty topics and 70
   questions, spot-checked by hand, carrying their sources so you can verify
   them. Enough to exercise the product; not enough to prepare from. The
   product says this on the Profile screen, not only here.
2. **No question is a verified past paper.** `source` is a field on every
   question and nothing in the repository is marked `pyq-verified`, because
   nothing has been checked against a real paper. The data test fails the build
   if anything claims otherwise.
3. **The mentor knows twenty topics.** Outside them it refuses. That is by
   design and it is still a limitation.
4. **No real learners.** Every behavioural claim is a hypothesis with an
   experiment attached. The funnel numbers in the analytics repo are measured
   against *synthetic* behaviour and validate the pipeline, not the claim.
5. **Local state only.** No account, no sync. Clearing site data deletes
   everything.

---

Built by [Vishal Bhandary](https://github.com/Vishal-bhandary).
