# Experiment backlog

Every behavioural claim in the PRD is a hypothesis. These are the experiments
that would settle them, written in the form that can be handed to engineering
without a follow-up meeting.

Exposure is assigned by `assignVariant()` in `src/lib/analytics.ts`, which
hashes the `distinct_id` so assignment is stable per learner and reproducible
in the analysis. In production this is a PostHog feature flag, and the
`$feature_flag_called` event is emitted either way so exposure is joinable.

---

## EXP-01 — First-answer ramp · **shipped**

**Hypothesis.** The largest single activation leak is learners opening the
Mains writing screen and leaving. Reducing the size of the *first ever* answer
from a 15-marker at 250 words to a 10-marker at 150 words raises the answer
completion rate without reducing the number of answers written later.

**Why we believed it.** The funnel in the companion repo showed abandonment
concentrated on the first answer attempt, with abandoners' median word count
far below the limit and median time on screen under two minutes — the shape of
someone who looked at a blank box and a large task and deferred it.

| | |
|---|---|
| **Unit** | Learner (`distinct_id`) |
| **Primary metric** | Answer completion rate = `mains_evaluation_received` ÷ `mains_answer_started` |
| **Guardrail** | Answers evaluated per active learner in week 2 must not fall |
| **Secondary** | D7 return; activation rate within 48h |
| **Control** | First Mains task is whatever the planner's priority ordering selects |
| **Treatment** | First Mains task is constrained to `marks === 10` |
| **Implementation** | `src/lib/planner.ts`, "FIRST-ANSWER RAMP" |

**Result.** Measured against the synthetic cohort in
[`mentor-analytics`](https://github.com/Vishal-bhandary/mentor-analytics).
Shipped to 100% because the guardrail held.

**The honest caveat.** This is a synthetic measurement on generated behaviour.
It validates the pipeline — instrument, find the leak, ship the fix, measure
the same funnel again — not the behavioural claim. On real traffic this runs
as a two-week 50/50 split before it ships.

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
