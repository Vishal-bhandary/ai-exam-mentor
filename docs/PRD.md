# Mentor — product requirements

**One line.** A UPSC CSE preparation partner that plans your day, marks your
answers against a published rubric, and makes you come back tomorrow.

---

## 1. The problem

A UPSC aspirant prepares for 12–18 months against a syllabus with no defined
boundary, and fails for one of three reasons that have nothing to do with
intelligence:

| Failure | What it looks like | Why existing tools miss it |
|---|---|---|
| **No feedback loop on Mains** | Writes answers into a notebook nobody marks. Discovers in the result that structure, not knowledge, was the gap. | Human evaluation costs ₹100–300 per answer and turns around in days. At that price a candidate writes 20 answers a year instead of 300. |
| **Unprioritised effort** | Revises the comfortable topic for the fourth time; has not touched the weak one since June. | Test series report a score, not a next action. |
| **Consistency collapse** | Three strong weeks, one bad week, never returns. | Streak mechanics punish the bad week, which is precisely when the learner needs the lowest-friction path back. |

The third is the one that decides outcomes. Preparation is a 400-day game and
almost nobody loses it on a single day's performance.

## 2. Who this is for

**Primary.** First- or second-attempt aspirant, 22–28, preparing with 1–3 hours
a day alongside college or a job. Owns the standard reading list. Cannot
afford or cannot reach a mentor who will mark 300 answers.

**Explicitly not for.** Full-time Delhi coaching students with an existing
test-series and peer-review loop. They have the feedback; they do not have the
problem.

## 3. What it does

| Surface | Job |
|---|---|
| **Daily plan** | Removes the "what do I do today" decision. Sized to a time budget the learner chose, ordered by revision debt → measured weakness → stated weakness → PYQ weight. |
| **Prelims practice** | Builds the error record the planner needs. Every wrong answer returns through spaced repetition. The distractor rationale — *why the option you picked was attractive* — is the part that teaches. |
| **Mains evaluation** | The reason the product exists. A weighted rubric, shown before writing, scored criterion by criterion, with the engine labelled. |
| **Revision** | SM-2 scheduling. Most-lapsed items first, because those are what the scarce minutes should buy. |
| **Progress** | Accuracy by topic, answer-writing trend, consistency heatmap. Answers "am I actually improving", which a streak does not. |

## 4. Scope

### In

- Three-step onboarding capturing attempt year, daily budget, stage, weak papers
- Adaptive daily plan generation
- 33-question prelims bank with explanations and per-distractor rationale
- 8 Mains questions with published weighted rubrics and model answers
- Two-engine answer evaluation (offline rubric scorer; optional Claude)
- SM-2 spaced repetition across both question types
- Streaks, activity heatmap, per-topic accuracy
- Full PostHog instrumentation with a typed event contract
- In-app Event Inspector

### Out, and why

| Not built | Reason |
|---|---|
| Accounts and sync | ADR-002. The MVP must prove a habit, not a backend. |
| Content library | ADR-005. Most expensive to build, easiest to licence later, never the bottleneck. |
| Current affairs | Needs a daily editorial pipeline. A stale current-affairs feed is worse than none. |
| Peer comparison / leaderboards | Plausible retention lever, and a plausible way to make an anxious cohort more anxious. Needs evidence before shipping, not after. |
| Payments | No pricing decision is defensible before retention is known. |

## 5. How success is measured

North star: **weekly answers evaluated per active learner.** Full metric tree,
event taxonomy and the definitions of activation and retention are in
[`metrics.md`](metrics.md).

| Metric | Bar for "this is working" |
|---|---|
| Onboarding completion | ≥ 70% of starts |
| Activation within 48h | ≥ 35% of signups |
| Answer completion rate | ≥ 60% of answer screens opened |
| D7 return | ≥ 25% |
| Answers per active learner per week | ≥ 2.0 |

These are the bars, not measurements. A measured baseline against synthetic
behaviour is in the [`mentor-analytics`](https://github.com/Vishal-bhandary/mentor-analytics)
repo, along with the drop-off it found, the fix built in response, and the
experiment readout - which came back inconclusive and is documented as such
rather than rounded up to a win.

## 6. Known gaps

Stated here because an MVP that claims none is lying.

1. **The question bank is LLM-generated and not expert-reviewed.** It is good
   enough to exercise the loop and not good enough to prepare from. The product
   says so. Measuring exactly how far LLM-authored assessment content can be
   trusted is the job of [`llm-answer-eval`](https://github.com/Vishal-bhandary/llm-answer-eval).
2. **`pyqWeight` is a product heuristic, not a published statistic.** It orders
   topics; it is not presented to the learner as data. Replacing it with real
   frequency counts from past papers is a day of work and is not done.
3. **The offline scorer measures coverage, not comprehension.** Calibration is
   proven (`npm run test:scorer`: 89-point separation between a model answer
   and an off-topic one). Comprehension is not, and cannot be, by this method.
4. **No evidence from real learners.** Every behavioural claim here is a
   hypothesis with an experiment attached, not a finding. See
   [`experiments.md`](experiments.md).

## 7. If this were real, what ships next

In order, and the order is the argument:

1. **Instrument, release to 50 real aspirants, change nothing for two weeks.**
   Every number above is currently a belief.
2. **The live evaluation engine as default**, once the agreement study says the
   model's marks are within tolerance of a human examiner's. Not before.
3. **Accounts**, only if D7 clears the bar — because sync is worth building for
   learners who return and worth nothing for learners who do not.
4. **Content**, licensed rather than authored.
