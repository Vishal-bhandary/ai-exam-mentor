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

---

## ADR-006 — The mentor retrieves; it does not generate

**Status:** accepted

**Context.** The obvious build for "AI mentor" is a chat box in front of a
model. It is a day's work and it demos beautifully.

**Decision.** The mentor is a retrieval pipeline: classify intent, resolve the
topic, retrieve the entry from `src/data/knowledge.ts`, compose a reply from
what was retrieved, attach the sources. There is no generative step in the
default path.

**Rationale.** A model asked about Article 32 will answer confidently whether
or not it is right, and a student has no way to tell the difference. Spec §15
requires that the product never fabricate constitutional articles, dates or
examination questions. The only way to *guarantee* that rather than prompt for
it is to remove the generative step from the factual path. The mentor cannot
state an article that is not in the knowledge base, because it has nothing to
state it from.

**Cost we accepted.** It knows twenty topics and nothing else. Ask it about
Brazil and it says so. That is a real product limitation and it is visible
within about four questions. We take it because a confident wrong answer on
the Constitution is worse than an admitted gap — the learner cannot catch the
first and can route around the second.

**What this is not.** It is not an argument against using a model here. The
live path (`composeLivePrompt`) hands the *same retrieved context* to Claude
through the Worker, which is retrieval-augmented generation in the ordinary
sense. The retrieval stays authoritative either way; what changes is who does
the prose.

---

## ADR-007 — Demo personas seed real records rather than render fake numbers

**Status:** accepted

**Context.** Spec §5 says never display invented personal performance data.
Spec §18–§24 supply ten students with streaks, accuracy and study histories,
and §31 asks for a three-minute demo as one of them. Those two things look
contradictory.

**Decision.** Loading a persona writes the §21–§24 records into state as
actual attempts, activity and plan tasks. Every figure the product then shows
is computed from those records by the same code paths a real learner uses. A
banner names the loaded persona for as long as it is loaded.

**Rationale.** The spec's prohibition is against *asserting* performance the
product has not measured. Seeding measurable records and then measuring them
is not that. It also means the demo exercises the real derivation: if
`topicAccuracy` is wrong, the persona's dashboard is visibly wrong too, which
a hardcoded "68%" would have hidden.

**Cost we accepted.** Loading a persona replaces the current state. There is
no merge, and no undo beyond starting empty.

---

## ADR-008 — No full-length mock, and no PDF upload

**Status:** accepted

**Context.** Both are on the spec's feature list (§9, §13) and both are easy to
put a button on.

**Decision.** Neither ships. The Mock Tests screen offers sectional tests with
real exam timing and says in the interface why the full-length paper is absent.
The Library screen says the same about uploads.

**Rationale.** A full prelims mock is 100 questions across the whole syllabus
in a particular difficulty distribution. This build has 70 authored questions
across 20 topics. Assembling 100 from that means repetition and a coverage
profile that does not resemble the real paper — and a mock that misrepresents
the paper teaches the wrong pacing, which is worse than not offering one.
Uploads are the same shape of problem: accepting a file means answering
questions about content nobody has verified, which is the opposite of what
ADR-006 is for.

**Cost we accepted.** Two visibly missing features on a feature list. Stating
the reason in the product is the only honest way to ship a gap.

---

## ADR-009 — The analytics SDK is not in the first-paint path

**Status:** accepted

**Context.** `posthog-js` is about 174 kB, and nothing on the first screen
needs it.

**Decision.** It is imported dynamically inside the key check. Events fired
before it arrives are buffered and replayed.

**Consequence worth knowing.** When no `VITE_POSTHOG_KEY` is set at build time
the import is provably unreachable, so Vite removes the SDK from the bundle
entirely — the public demo ships without any analytics code at all. With a key
configured it becomes a deferred 174 kB chunk. Both outcomes are correct; the
first was a pleasant surprise rather than a plan.

**Cost we accepted.** The buffer-and-replay path has to be right, because the
first few events of a session are exactly the ones activation analysis depends
on. Dropping them would be worse than loading the SDK eagerly.


---

## ADR-010 — Purple-indigo on lavender, not an answer booklet

**Status:** accepted, supersedes the typographic direction this app shipped with

**Context.** The first build dressed the product as an examiner's answer
booklet: ruled margin, serif reading face, oxblood red for corrections. It was
coherent, and it was wrong for the audience. UPSC aspirants are 22–30, they
use the app on a phone between other obligations, and the products they compare
it against — SuperKalam, Unacademy, PhysicsWallah — are all soft indigo, white
cards and rounded geometry. A paper metaphor signals *archive*. This product's
claim is the opposite one: that it is live, that it is watching your record,
that it will tell you something tomorrow it could not tell you today.

**Decision.** One accent (`--primary: #6c4bf4`) on a light lavender ground,
white cards at 12–16 px radius with soft shadows, Plus Jakarta Sans throughout,
pill controls, and a three-column mentor screen — conversation list, chat,
progress rail.

**What did not change.** Every refusal, every source list, every trace line,
every honest empty state. The redesign moved pixels, not claims. The mentor
still says it does not know; the rail still shows no "next focus" until a topic
has three attempts behind it; subject bars still render neutral purple with
"too few attempts to judge" rather than a confident green.

**Cost we accepted.** The ruled-paper design made the product look unlike
anything else in the category, which is worth something. This one looks like
its category on purpose. The differentiation now has to come from behaviour —
the refusals, the citations, the measured numbers — which is where it should
have been carrying its weight anyway.

**Two bugs this pass surfaced, worth recording because both are invisible
until measured.** `min-height: 100vh` does not clamp a `flex: 1` child: a flex
container with an indefinite height sizes its children by content, so the chat
pane grew the document instead of scrolling itself. And `.card + .card
{ margin-top }` fires inside grid containers too, which knocked the first of
four stat cards 16 px out of line on every screen that used them.
