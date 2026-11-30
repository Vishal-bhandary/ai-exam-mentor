import type { DayPlan, LearnerState, MCQAttempt, PlanTask, Paper } from '../types'
import { MCQS } from '../data/mcqs'
import { MAINS } from '../data/mains'
import { TOPICS, TOPIC_BY_ID } from '../data/syllabus'
import { assignVariant } from './analytics'
import { dueCards, isoDate } from './srs'

// ---------------------------------------------------------------------------
// Daily plan generation.
//
// The plan is not a content dump sliced by date. It is built from four
// signals, in priority order:
//   1. Revision debt   — SM-2 items already due. Never deferred.
//   2. Weak topics     — lowest rolling accuracy, floor of 3 attempts.
//   3. Stated weakness — the papers chosen at onboarding, until data overrides.
//   4. PYQ weight      — a tiebreaker, so scarce minutes go to high-yield areas.
//
// Plan SIZE is set by the learner's declared daily budget. Over-planning is
// the single commonest cause of day-2 churn in a study product: a plan the
// learner cannot finish converts a streak into a guilt trip.
// ---------------------------------------------------------------------------

const BUDGET: Record<number, { mcq: number; mains: 0 | 1; revision: number }> = {
  30: { mcq: 5, mains: 0, revision: 5 },
  60: { mcq: 10, mains: 1, revision: 8 },
  120: { mcq: 15, mains: 1, revision: 12 },
}

/** Rolling accuracy per topic, from the most recent 40 attempts. */
export function topicAccuracy(attempts: MCQAttempt[]): Record<string, { n: number; acc: number }> {
  const recent = attempts.slice(-200)
  const agg: Record<string, { n: number; correct: number }> = {}
  for (const a of recent) {
    const t = (agg[a.topicId] ??= { n: 0, correct: 0 })
    t.n += 1
    if (a.correct) t.correct += 1
  }
  return Object.fromEntries(Object.entries(agg).map(([k, v]) => [k, { n: v.n, acc: v.correct / v.n }]))
}

function topicPriority(state: LearnerState): string[] {
  const acc = topicAccuracy(state.mcqAttempts)
  const weak = new Set<Paper>(state.profile?.weakPapers ?? [])

  return [...TOPICS]
    .map((t) => {
      const a = acc[t.id]
      // Unseen topics sit at 0.5 so they are explored but do not outrank a
      // topic the learner is demonstrably failing.
      const measured = a && a.n >= 3 ? a.acc : 0.5
      const weakBonus = weak.has(t.paper) ? 0.15 : 0
      // Lower score = higher priority.
      return { id: t.id, score: measured - weakBonus - t.pyqWeight * 0.1 }
    })
    .sort((a, b) => a.score - b.score)
    .map((x) => x.id)
}

export function generatePlan(state: LearnerState, date = isoDate()): DayPlan {
  const budget = BUDGET[state.profile?.dailyMinutes ?? 60] ?? BUDGET[60]!
  const priority = topicPriority(state)
  const tasks: PlanTask[] = []

  // --- 1. Revision debt first.
  const due = dueCards(state.srs, date).slice(0, budget.revision)
  if (due.length > 0) {
    tasks.push({
      id: `${date}:revision`,
      kind: 'revision',
      title: `Clear ${due.length} revision card${due.length === 1 ? '' : 's'}`,
      subtitle: 'Items you got wrong before, scheduled by SM-2 for today',
      topicId: due[0]?.itemId.startsWith('m.') ? 'mixed' : 'mixed',
      estMinutes: Math.max(5, Math.round(due.length * 0.8)),
      payloadIds: due.map((c) => c.itemId),
      done: false,
    })
  }

  // --- 2. Concept block on the weakest topic.
  const focusTopic = priority[0]!
  const focus = TOPIC_BY_ID[focusTopic]
  if (focus) {
    // Until there are measured attempts the ordering is a PYQ-weight prior,
    // not a diagnosis. Saying "your weakest area" on day 1 would be a lie the
    // learner can catch, and a product that lies about small things is not
    // trusted on large ones.
    const hasSignal = (topicAccuracy(state.mcqAttempts)[focusTopic]?.n ?? 0) >= 3
    tasks.push({
      id: `${date}:concept:${focusTopic}`,
      kind: 'concept',
      title: `Revise: ${focus.name}`,
      subtitle: hasSignal
        ? 'Your weakest area by rolling accuracy'
        : 'High-yield starting point — this re-ranks once you have attempts on record',
      topicId: focusTopic,
      estMinutes: state.profile?.dailyMinutes === 30 ? 8 : 15,
      payloadIds: [],
      done: false,
    })
  }

  // --- 3. Prelims practice, weighted toward weak topics but not exclusively.
  const seen = new Set(state.mcqAttempts.map((a) => a.mcqId))
  const pool = [...MCQS].sort((a, b) => {
    const pa = priority.indexOf(a.topicId)
    const pb = priority.indexOf(b.topicId)
    const sa = seen.has(a.id) ? 100 : 0
    const sb = seen.has(b.id) ? 100 : 0
    return pa + sa - (pb + sb)
  })
  const picked = pool.slice(0, budget.mcq)
  if (picked.length > 0) {
    tasks.push({
      id: `${date}:prelims`,
      kind: 'prelims',
      title: `${picked.length} prelims questions`,
      subtitle: 'Mixed difficulty, weighted to your weak topics',
      topicId: picked[0]!.topicId,
      estMinutes: Math.round(picked.length * 1.2),
      payloadIds: picked.map((q) => q.id),
      done: false,
    })
  }

  // --- 4. One Mains answer. This is the habit the whole product exists for.
  if (budget.mains === 1) {
    const attempted = new Set(state.mainsAttempts.map((a) => a.questionId))

    // FIRST-ANSWER RAMP - EXP-01. RUNNING, NOT SHIPPED.
    //
    // The funnel showed the largest single activation leak between
    // `mains_answer_started` and `mains_evaluation_received`: learners opened
    // the writing screen and left. Abandoners' median word count was far below
    // the limit and median time on screen under two minutes - the shape of
    // someone who looked at a blank box and a 250-word, 15-mark task and
    // decided not today. First-ever attempts on a 15-marker completed at
    // 38.7%; on a 10-marker, 57.3%.
    //
    // The hypothesis is that constraining a learner's FIRST EVER answer to a
    // 10-mark, 150-word item recovers part of that gap.
    //
    // It is behind a flag because the first readout did not support shipping:
    // +7.0pp on the primary metric, 95% CI [-5.4, +19.4], p = 0.27, against a
    // minimum detectable effect of 25.1pp at that sample. The effect is
    // directionally right and matches the observational gap, and the test
    // could not have resolved it either way - which is a reason to keep
    // collecting, not a reason to ship.
    //
    // Readout: mentor-analytics/results/06_experiment_results.md
    // Power:   mentor-analytics/results/08_power.md
    const isFirstEver = state.mainsAttempts.length === 0
    const inRamp = assignVariant('first_answer_ramp', ['control', 'treatment']) === 'treatment'
    const eligible = MAINS.filter((m) => !attempted.has(m.id))
    const ramped = isFirstEver && inRamp ? eligible.filter((m) => m.marks === 10) : eligible

    const pool = ramped.length > 0 ? ramped : eligible
    const q =
      pool.find((m) => priority.slice(0, 8).includes(m.topicId)) ??
      pool[0] ??
      MAINS[0]!
    tasks.push({
      id: `${date}:mains:${q.id}`,
      kind: 'mains',
      title: `Write one ${q.marks}-marker`,
      subtitle: isFirstEver && inRamp
        ? `${q.paper} · ${q.wordLimit} words · your first one is a short one`
        : `${q.paper} · ${q.wordLimit} words · evaluated against a published rubric`,
      topicId: q.topicId,
      estMinutes: q.marks === 15 ? 20 : 12,
      payloadIds: [q.id],
      done: false,
    })
  }

  return { date, tasks }
}

export function planProgress(plan: DayPlan): { done: number; total: number; pct: number } {
  const total = plan.tasks.length
  const done = plan.tasks.filter((t) => t.done).length
  return { done, total, pct: total === 0 ? 0 : Math.round((done / total) * 100) }
}
