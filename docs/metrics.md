# Metrics and event taxonomy

This is the contract. `src/lib/analytics.ts` enforces it in TypeScript, the
queries in [`mentor-analytics`](https://github.com/Vishal-bhandary/mentor-analytics)
read it, and nothing in the product calls `capture()` with a string literal.

---

## 1. The north star

**Weekly meaningful learning sessions per active learner.**

A session counts only if actual learning happened in it — the definition is in
the table below. Opening the app does not count, and nor does a single message
to the mentor, because a chatbot metric rewards chatting rather than learning.

| Candidate | Why not |
|---|---|
| DAU | Rises when you add a streak nag. Does not distinguish a learner who opened the app from one who learned something. |
| Questions attempted | Cheap to inflate and weakly related to the Mains outcome, which is where candidates actually fail. |
| Time in app | Inverted incentive. A product that teaches efficiently should *lower* it. |
| Paid conversion | A lagging outcome, not a steering metric. It moves weeks after the thing that caused it. |
| **Answers evaluated per active learner per week** | Ties the hardest habit to build (answer writing), the most defensible feature (rubric evaluation), and the behaviour most correlated with the exam outcome. It cannot be gamed by nagging, because writing a 250-word answer is expensive. |

### The tree beneath it

```
Weekly answers evaluated per active learner
├── Activated learners          (activation)
│   ├── onboarding completion rate
│   └── first-answer rate within 48h
├── Weekly active learners      (retention)
│   ├── D1 / D7 / D30 return
│   └── streak survival
└── Answers per active learner  (engagement depth)
    ├── answer start rate
    ├── answer completion rate   ← the leak this repo's companion found
    └── repeat-answer rate
```

---

## 2. Definitions that must agree everywhere

These are computed identically in `src/lib/store.ts` (`vitals()`) and in the
SQL. A product metric and a dashboard metric that disagree is worse than
having neither, because someone will act on the wrong one.

| Term | Definition |
|---|---|
| **Signup** | First `onboarding_completed` event for a `distinct_id`. |
| **Meaningful learning session** | A session containing at least one of: `mcq_set_completed`, `mains_evaluation_received`, `revision_session_completed`, `study_plan_task_completed`, or a `mentor_message_sent` followed by a `mentor_action_taken`. Opening the app is not one. Sending one message to the mentor is not one. |
| **Activated** | Within 48 hours of signup: `onboarding_completed` AND ≥ 5 `mcq_attempted` AND ≥ 1 `mains_evaluation_received`. |
| **Active day** | A day with ≥ 1 `task_completed`. |
| **DN retention** | Learner has an `app_opened` on the day exactly N days after signup. |
| **Answer completion rate** | `mains_evaluation_received` ÷ `mains_answer_started`, same `distinct_id`, same `question_id`, within 24h. |
| **Churned** | No `app_opened` for 14 consecutive days. |

### Why activation needs both halves

A learner who only does MCQs has seen a quiz app. A learner who only writes one
answer has seen a grader. The product's claim is that the two reinforce each
other, so activation is defined as having experienced both. The threshold of 5
MCQs is the point at which the question bank has shown more than one paper.

---

## 3. Event reference

Naming: `object_action`, snake_case, past tense. Properties snake_case.
No PII — `distinct_id` is a random v4 UUID minted client-side; the learner's
name never leaves the device.

### Acquisition and activation

| Event | Properties | Fires when |
|---|---|---|
| `app_opened` | `is_first_open`, `days_since_signup` | Every app boot. |
| `onboarding_started` | — | Onboarding mounts. |
| `onboarding_step_completed` | `step`, `step_index`, `ms_on_step` | Each step advances. `ms_on_step` is what makes per-question friction visible. |
| `onboarding_abandoned` | `last_step`, `step_index` | Tab closes mid-flow. Distinguishes dropped from still-deciding. |
| `onboarding_completed` | `attempt_year`, `daily_minutes`, `stage`, `weak_paper_count` | Profile saved. **This is signup.** |

### Core loop

| Event | Properties | Fires when |
|---|---|---|
| `plan_generated` | `date`, `task_count`, `est_minutes` | A day's plan is created. |
| `task_started` | `task_id`, `kind`, `topic_id` | A task is opened. |
| `task_completed` | `task_id`, `kind`, `topic_id`, `ms_spent` | A task finishes. |
| `mcq_attempted` | `mcq_id`, `topic_id`, `paper`, `difficulty`, `is_correct`, `ms_spent`, `is_revision` | An option is chosen. |
| `mcq_set_completed` | `attempted`, `correct`, `accuracy` | Last question in a set. |
| `mcq_explanation_expanded` | `mcq_id`, `was_correct` | Distractor rationale expanded. |

### Mains evaluation — the flagship surface

| Event | Properties | Fires when |
|---|---|---|
| `mains_answer_started` | `question_id`, `paper`, `marks` | The writing screen mounts. |
| `mains_answer_abandoned` | `question_id`, `word_count`, `ms_spent` | Learner leaves with text written but unsubmitted. |
| `mains_answer_submitted` | `question_id`, `paper`, `word_count`, `ms_spent`, `within_word_limit` | Submit pressed. |
| `mains_evaluation_received` | `question_id`, `paper`, `total_awarded`, `total_max`, `percentage`, `engine`, `latency_ms` | Score returned. |
| `model_answer_viewed` | `question_id`, `after_submission` | Model answer revealed. |

`mains_answer_abandoned` is the most important event in this product and the
one most teams forget to add. Without it, a learner who writes 180 words and
quits is indistinguishable from one who never opened the screen, and the
single largest activation leak is invisible.

### Consistency and retention

| Event | Properties |
|---|---|
| `day_completed` | `date`, `tasks_completed`, `tasks_total` |
| `streak_extended` | `streak_length` |
| `streak_broken` | `previous_length`, `days_missed` |
| `revision_due_shown` | `due_count` |
| `revision_session_completed` | `item_count`, `recalled` |

### The mentor

| Event | Properties | Fires when |
|---|---|---|
| `mentor_message_sent` | `conversation_id`, `intent`, `topic_id`, `grounded`, `chars` | A question is asked. `grounded` is the important one — it records whether the knowledge base could answer. |
| `mentor_action_taken` | `action_kind`, `topic_id`, `intent` | A suggested follow-up is used. |
| `mentor_ungrounded` | `chars` | The mentor refused rather than improvised. |
| `explanation_level_changed` | `level` | Depth switched. |

`mentor_ungrounded` is the coverage metric. Its rate against
`mentor_message_sent` answers the only question that matters about a
retrieval mentor: how often is a learner asking something the knowledge base
does not hold. Rising means the next twenty topics should be chosen from what
people actually asked, not from the syllabus weighting.

### Study plan

| Event | Properties |
|---|---|
| `study_plan_task_completed` | `task_id`, `kind`, `topic_id`, `est_minutes` |
| `study_plan_task_rescheduled` | `task_id`, `kind`, `from_date`, `to_date` |
| `study_plan_shrunk` | `date`, `dropped` |

Rescheduling and shrinking are deliberately *not* failure events. A learner who
moves a task is still engaged; one who silently misses it is the one at risk.
Counting them as the same thing is how a retention problem gets missed.

### Learning, library and assessment

| Event | Properties |
|---|---|
| `topic_opened` | `topic_id`, `subject`, `stage` |
| `practice_started` | `mode`, `topic_id`, `count` |
| `library_item_saved` | `kind`, `topic_id` |
| `revision_scheduled` | `topic_id` |
| `diagnostic_started` | `question_count` |
| `diagnostic_completed` | `score`, `of`, `duration_ms` |
| `mock_started` / `mock_completed` | `mock_id`, `question_count`, `score`, `of`, `duration_ms` |

### Navigation and demo

| Event | Properties |
|---|---|
| `screen_viewed` | `screen`, `arg` |
| `persona_loaded` / `persona_cleared` | `persona_id` |

`persona_loaded` matters for analysis hygiene, not for product insight: any
session carrying it is a demo session and must be excluded from activation and
retention numbers. A funnel that silently includes demo traffic is worse than
no funnel.

### Monetisation and experiments

| Event | Properties |
|---|---|
| `paywall_viewed` | `trigger`, `day_index` |
| `plan_upgrade_clicked` | `plan`, `trigger` |
| `$feature_flag_called` | `$feature_flag`, `$feature_flag_response` |

`$feature_flag_called` uses PostHog's own convention so that experiment
exposure is joinable without custom plumbing.

---

## 4. Rules for changing this file

1. **Renaming a property is a breaking change.** The SQL in the companion repo
   joins on these names. Add a new property and deprecate the old one over a
   release; never rename in place.
2. **Every new event is declared in the union type first.** If it is not in
   `AnalyticsEvent`, it does not compile, and it cannot silently appear in
   production with a different shape than the dashboard expects.
3. **No event fires more than once per logical action.** Double-firing is the
   failure mode that quietly inflates a funnel for a month. The in-app Event
   Inspector exists to catch it in development.
4. **No PII, ever.** If a property could identify a person, it does not ship.
