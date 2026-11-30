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

Ten destinations, built around one loop: understand the learner, decide what
they should do today, teach it, test it, mark it, and feed the result back
into tomorrow's decision.

| Surface | Job |
|---|---|
| **Dashboard** | Removes the "what do I do today" decision, and shows one recommendation derived from the record — or says plainly that there is nothing to derive from yet. |
| **AI Mentor** | Explain, compare, test, analyse mistakes, make notes, plan, or restart after a bad week. Retrieval rather than generation (ADR-006). |
| **Study Plan** | Seven days, sized to the hours the learner committed to. Tasks can be moved or the day shrunk, because a plan that silently grows is how preparation gets abandoned. |
| **Learn** | 20 topics in four stages — understand, explore, practise, review — at three explanation depths. |
| **Practice** | Five modes, including a weak-areas set drawn from actual mistakes and a timed set at real exam pacing. Every wrong answer explains why the chosen option attracted. |
| **Mock Tests** | Sectional tests at exam timing, and an explanation of why no full-length paper exists (ADR-008). |
| **Revision** | SM-2 with per-item ease factors. Most-lapsed first, because that is what the scarce minutes should buy. |
| **Performance** | Accuracy by subject and topic, trend across attempt blocks, consistency. Empty when nothing has been measured. |
| **Library** | Saved notes, summaries and answers, each keeping its topic so revision can pull from them. |
| **Profile** | Settings, what the build contains, and how it is wired — including where the data lives. |

### The AI engine

Eight components, per the spec, of which the first five are the interesting
part:

1. **Student profile** — target, level, hours, strengths, weaknesses, preferences.
2. **Knowledge base** — 20 topics at three depths, with grouped points, sources and the confusions each topic attracts. Every factual claim the product makes comes from here.
3. **Context engine** — rolling accuracy per topic, revision debt, what has been studied. It is why the mentor can say *"you have attempted 2 questions on this and got 50% right"* mid-explanation.
4. **Orchestrator** — classifies intent across eight kinds, resolves the topic, and routes. Routing is tested: 23 cases, gated in CI.
5. **Retrieval** — composes the reply from the retrieved entry and attaches its sources. No generative step on the factual path.
6. **Assessment** — MCQ marking, rubric-based answer marking, error categorisation.
7. **Recommendation** — next action from accuracy, revision debt and the plan.
8. **Analytics** — a typed event contract; every event declared in one file.

## 4. Scope

### In

- Seven-step onboarding including a ten-question diagnostic
- All ten destinations above
- 7 subjects, 20 topics with objectives and prerequisites
- Knowledge base at three depths with sources and confusion notes
- 70 practice questions with per-distractor rationale
- 8 Mains questions with published weighted rubrics
- Two marking engines behind one interface
- SM-2 across questions, topics and answers
- Ten demo personas, seeded as real records
- Full analytics instrumentation with a typed contract
- In-app event inspector

### Out, and why

| Not built | Reason |
|---|---|
| Accounts and sync | ADR-002. Prove a habit before building a backend. |
| Full-length mock | ADR-008. 70 questions cannot make an honest 100-question paper. |
| PDF upload | ADR-008. Answering questions about unverified content is the opposite of ADR-006. |
| Current affairs | Needs a daily editorial pipeline. A stale feed is worse than none. |
| Leaderboards | A plausible retention lever and a plausible way to make an anxious cohort more anxious. Needs evidence first. |
| Payments | No pricing decision is defensible before retention is known. |

## 5. How success is measured

North star: **weekly meaningful learning sessions per active learner** — where
a session counts only if actual learning happened in it, not because the app
was opened or one message was sent. Full metric tree, event taxonomy and the
definitions of activation and retention are in [`metrics.md`](metrics.md).

| Metric | Bar for "this is working" |
|---|---|
| Onboarding completion | ≥ 70% of starts |
| Activation within 48h | ≥ 35% of signups |
| Answer completion rate | ≥ 60% of answer screens opened |
| D7 return | ≥ 25% |
| Answers per active learner per week | ≥ 2.0 |
| Mentor groundedness | ≥ 85% of questions answerable from the knowledge base |

These are the bars, not measurements. A measured baseline against synthetic
behaviour is in the [`mentor-analytics`](https://github.com/Vishal-bhandary/mentor-analytics)
repo, along with the drop-off it found, the fix built in response, and the
experiment readout - which came back inconclusive and is documented as such
rather than rounded up to a win.

## 6. Known gaps

Stated here because an MVP that claims none is lying.

1. **The content is LLM-written and not expert-reviewed.** 20 topics and 70
   questions, spot-checked by hand and carrying their sources. Good enough to
   exercise the product, not good enough to prepare from. The product says so
   on the Profile screen. Measuring how far LLM-authored assessment content can
   be trusted is the job of [`llm-answer-eval`](https://github.com/Vishal-bhandary/llm-answer-eval).
2. **The mentor covers 20 topics.** Outside them it refuses rather than
   improvises. `mentor_ungrounded` is instrumented precisely so the next twenty
   can be chosen from what learners actually asked.
3. **Topic `weight` is a product heuristic, not a published statistic.** It orders
   topics; it is not presented to the learner as data. Replacing it with real
   frequency counts from past papers is a day of work and is not done.
4. **The offline scorer measures coverage, not comprehension.** Calibration is
   proven (`npm run test:scorer`: 89-point separation between a model answer
   and an off-topic one). Comprehension is not, and cannot be, by this method.
5. **No evidence from real learners.** Every behavioural claim here is a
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
