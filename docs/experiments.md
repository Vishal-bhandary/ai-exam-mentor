# Experiment backlog

Every behavioural claim in the PRD is a hypothesis. These are the experiments
that would settle them, written in the form that can be handed to engineering
without a follow-up meeting.

Exposure is assigned by `assignVariant()` in `src/lib/analytics.ts`, which
hashes the `distinct_id` so assignment is stable per learner and reproducible
in the analysis. In production this is a PostHog feature flag, and the
`$feature_flag_called` event is emitted either way so exposure is joinable.

---

## EXP-01 - First-answer ramp · **running, not shipped**

**Hypothesis.** The largest single activation leak is learners opening the
Mains writing screen and leaving. Reducing the size of the *first ever* answer
from a 15-marker at 250 words to a 10-marker at 150 words raises the answer
completion rate without reducing the number of answers written later.

**Why we believed it.** The baseline funnel showed a 26.7% drop between
signing up and opening an answer screen, and a further leak before evaluation.
Segmenting by attempt number and question size made it sharper: first-ever
attempts on a 15-marker completed at **38.7%**; on a 10-marker, **57.3%**.
Abandoners' median word count was around a third of the limit and median time
on screen was about 90 seconds - the shape of someone who looked at a blank box
and a large task and deferred it.

| | |
|---|---|
| **Unit** | Learner (`distinct_id`) |
| **Primary metric** | First-answer completion rate = evaluation received ÷ answer screen opened, within 24h |
| **Guardrail** | Answers evaluated per learner must not fall |
| **Secondary** | Activation within 48h; D7 return |
| **Control** | First Mains task is whatever the planner's priority ordering selects |
| **Treatment** | First Mains task is constrained to `marks === 10` |
| **Implementation** | `src/lib/planner.ts`, "FIRST-ANSWER RAMP", gated by `assignVariant('first_answer_ramp', ...)` |

### Readout

| Metric | Control | Treatment | Lift | 95% CI | p |
|---|---|---|---|---|---|
| First-answer completion | 44.4% (63/142) | 51.4% (57/111) | **+7.0pp** | [-5.4, +19.4] | 0.27 |
| Activation within 48h | 37.1% (66/178) | 38.5% (62/161) | +1.4pp | [-8.9, +11.8] | 0.79 |
| D7 return | 42.1% (75/178) | 35.4% (57/161) | -6.7pp | [-17.1, +3.6] | 0.20 |

Guardrails held: answers evaluated per learner 4.80 → 4.48 (t = -0.64, not
significant). Prelims attempted per learner fell 80.4 → 74.7, which is
directional only - no test was applied, and it is on the watch list rather than
in the decision.

### Decision: do not ship. Keep the flag at 50%.

The honest reading is not "the fix did not work". It is **"this test could not
have told us either way"**. The minimum detectable effect at this sample was
**25.1 percentage points**; the observed effect was 7.0. Detecting a 7pp effect
at 80% power needs roughly **802 first answers per arm**, about 6.3x what we
had.

Three things follow, and they are the decision:

1. **The flag stays on at 50%** and keeps accruing. Turning it off would
   discard a directionally correct effect that matches the observational gap.
2. **Shipping to 100% is not justified**, because an effect we cannot measure
   is an effect we cannot defend when it later needs to be removed.
3. **D7 at -6.7pp is noise at this n** (CI spans zero), but it points the wrong
   way and it is the metric a smaller first answer could plausibly hurt. It is
   the stopping condition: if D7 is still negative when the primary reaches
   significance, the ramp does not ship regardless of the primary.

Full numbers and the power calculation:
[`results/06_experiment_results.md`](https://github.com/Vishal-bhandary/mentor-analytics/blob/main/results/06_experiment_results.md)
and [`results/08_power.md`](https://github.com/Vishal-bhandary/mentor-analytics/blob/main/results/08_power.md).

**The honest caveat.** This is a measurement on *synthetic* behaviour. It
validates the pipeline - instrument, find the leak, build the fix, run the
test, read the power, decide - not the behavioural claim.

---

## EXP-02 — Streak forgiveness

**Hypothesis.** Offering a one-day "streak freeze" after a missed day
increases 14-day retention more than it decreases daily task completion.

**Why it matters.** ADR-004 argues that punishing a bad day loses the learner
at exactly the moment they are most fragile. That is an argument, not evidence.

| | |
|---|---|
| **Unit** | Learner |
| **Primary** | D14 return |
| **Guardrail** | Active days per learner per week must not fall more than 5% |
| **Control** | Streak resets to 1 on any missed day |
| **Treatment** | One automatic freeze per 14 days; the UI says it was used |
| **Minimum effect worth shipping** | +4pp on D14 |
| **New events** | `streak_freeze_applied { previous_length }` |

**Risk.** A freeze devalues the streak. If the guardrail moves, the mechanic is
teaching that consistency is optional, and that is worse than losing the
learner.

---

## EXP-03 — Notification copy for revision debt

**Hypothesis.** A notification naming the specific cost of skipping revision
outperforms both a generic nudge and a streak threat.

| Arm | Copy |
|---|---|
| **A — control** | "Your daily plan is ready." |
| **B — specific debt** | "7 questions you got wrong are due today. They take 6 minutes." |
| **C — streak threat** | "Your 12-day streak ends tonight." |

| | |
|---|---|
| **Unit** | Learner |
| **Primary** | Same-day `app_opened` rate within 4 hours of send |
| **Guardrail** | Notification opt-out rate must not rise above control + 1pp |
| **Secondary** | `revision_session_completed` rate; D7 return |
| **New events** | `notification_sent { arm, due_count }`, `notification_opened { arm, minutes_since_send }` |

**Prediction, recorded before running.** B beats A. C beats B on the primary
metric and loses on the guardrail, because loss-framing works once and then
teaches people to disable notifications. Writing the prediction down first is
what stops the result being rationalised afterwards.

---

## EXP-04 — Evaluation engine disclosure

**Hypothesis.** Labelling the scoring engine and its limitation does *not*
reduce trust in the score, and increases the rate at which learners write a
second answer.

**Why it matters.** Every instinct says hiding the limitation demos better.
ADR-003 and the honesty callout in the result screen bet the opposite. That bet
should be tested rather than asserted.

| | |
|---|---|
| **Unit** | Learner |
| **Primary** | Rate of writing a second answer within 7 days |
| **Secondary** | `model_answer_viewed` rate; self-reported trust via one in-app question |
| **Control** | Score shown with no engine label and no limitation callout |
| **Treatment** | Current behaviour — engine badge plus the "read this sceptically" callout |

**If the treatment loses**, the right response is to improve the engine, not to
remove the label. That is stated here in advance so that a losing result cannot
be used to justify hiding the limitation.

---

## EXP-05 — Plan size calibration

**Hypothesis.** Learners who select 120 minutes systematically over-estimate
and churn faster than those who select 60. If true, the onboarding should
nudge downward rather than take the answer at face value.

| | |
|---|---|
| **Type** | Observational first, then interventional |
| **Phase 1** | Segment D7 and D14 return by `daily_minutes`. No change shipped. |
| **Phase 2, if confirmed** | Treatment shows a 120-selector a plan sized for 60 with an optional "add more" |
| **Primary** | D14 return |
| **Guardrail** | Tasks completed per active day must not fall |

Phase 1 needs no release at all — the data is already in `onboarding_completed`
joined to `app_opened`. Experiments that need no code are the ones to run first.

---

## EXP-06 — Diagnostic in onboarding

From spec §17. **This one is already built and running**, because the
diagnostic is how the product avoids having invented performance data on day
one — see ADR-007.

**Hypothesis.** Learners who complete a short diagnostic get more relevant
recommendations and are more likely to finish their first learning session.

| | |
|---|---|
| **Control** | Onboarding without the diagnostic; level is self-reported |
| **Treatment** | Ten questions across subjects before the profile screen |
| **Primary** | First meaningful learning session completed within 48h |
| **Guardrails** | Onboarding abandonment rate; time to first session |
| **Events** | `diagnostic_started`, `diagnostic_completed { score, of, duration_ms }` |

**The tension to watch.** The diagnostic adds ten questions to a flow whose
largest single drop is already on the first screen. If abandonment moves, the
right response is to shorten it to five rather than remove it, because a
product with no measured starting point has to assert one.

---

## EXP-07 — Explanation level

From spec §17. The mechanism is built; the experiment is not running.

**Hypothesis.** Explanations pitched to the learner's level improve follow-up
practice completion over a single standard depth.

| | |
|---|---|
| **Control** | One explanation depth for everyone |
| **Treatment** | Beginner / standard / advanced, defaulted from the diagnostic |
| **Primary** | Practice set started within 10 minutes of reading an explanation |
| **Guardrails** | Explanation abandonment; accuracy on the following set |
| **Events** | `explanation_level_changed`, `topic_opened { stage }`, `practice_started` |

**Prediction, recorded before running.** Beginners benefit and advanced
learners do not, because the advanced text is close to what a standard
explanation already was. If that holds, the right shipping decision is to keep
the beginner level and drop the advanced one rather than keep all three.

---

## EXP-08 — Revision reminder specificity

From spec §17, and a refinement of EXP-03 above.

**Hypothesis.** A reminder naming the specific topics due beats a generic one.

| Arm | Copy |
|---|---|
| A | "Your plan for today is ready." |
| B | "Directive Principles and Inflation are due. Six minutes." |

**Primary** revision session completed within 4 hours of send.
**Guardrail** notification opt-out rate.

---

## EXP-09 — Study plan flexibility

From spec §17. The mechanism is built — tasks can be moved or the plan shrunk
— and the experiment is not running.

**Hypothesis.** Letting learners reschedule or shrink a day reduces plan
abandonment relative to carrying the backlog forward.

| | |
|---|---|
| **Control** | Missed tasks roll forward and accumulate |
| **Treatment** | Move and shrink controls, with moved tasks labelled |
| **Primary** | Weekly plan completion rate |
| **Guardrails** | Accumulated backlog size; average tasks per day |
| **Events** | `study_plan_task_rescheduled`, `study_plan_shrunk`, `study_plan_task_completed` |

**Why this matters more than it looks.** ADR-004 already argues that punishing
a bad day loses the learner at their most fragile. This is the same argument
applied to the plan rather than the streak, and it is the one place where the
product can choose to make itself look less used in exchange for being used
longer.

