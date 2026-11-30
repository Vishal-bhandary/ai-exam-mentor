import type {
  LearnerState,
  MainsAttempt,
  MCQAttempt,
  OnboardingProfile,
  SRSCard,
} from '../types'
import { getDistinctId, setPersonProps, track } from './analytics'
import { generatePlan } from './planner'
import { daysBetween, isoDate, newCard, review, type Recall } from './srs'

const STORAGE_KEY = 'mentor.state.v2'

export function emptyState(): LearnerState {
  return {
    schemaVersion: 2,
    profile: null,
    distinctId: getDistinctId(),
    createdAt: new Date().toISOString(),
    plans: {},
    mcqAttempts: [],
    mainsAttempts: [],
    srs: {},
    streak: { current: 0, longest: 0, lastActiveDate: null, activeDates: [] },
    experiments: {},
  }
}

export function loadState(): LearnerState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return emptyState()
    const parsed = JSON.parse(raw) as LearnerState
    if (parsed.schemaVersion !== 2) {
      // No migration path for the MVP: a schema bump resets local state. This
      // is acceptable precisely because there is no server of record yet, and
      // it is written down rather than discovered later. See ADR-002.
      console.warn('[store] schema version mismatch — resetting local state')
      return emptyState()
    }
    return { ...emptyState(), ...parsed }
  } catch {
    return emptyState()
  }
}

export function saveState(s: LearnerState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s))
  } catch (err) {
    // Quota or private-mode failure must not break the session in progress.
    console.warn('[store] could not persist state', err)
  }
}

// --- actions ---------------------------------------------------------------

export type Action =
  | { type: 'completeOnboarding'; profile: OnboardingProfile }
  | { type: 'ensurePlan'; date: string }
  | { type: 'recordMCQ'; attempt: MCQAttempt; recall: Recall }
  | { type: 'recordMains'; attempt: MainsAttempt }
  | { type: 'completeTask'; taskId: string; msSpent: number }
  | { type: 'reviewCard'; itemId: string; recall: Recall }
  | { type: 'reset' }

export function reducer(state: LearnerState, action: Action): LearnerState {
  switch (action.type) {
    case 'completeOnboarding': {
      const next: LearnerState = { ...state, profile: action.profile }
      track({
        name: 'onboarding_completed',
        props: {
          attempt_year: action.profile.attemptYear,
          daily_minutes: action.profile.dailyMinutes,
          stage: action.profile.stage,
          weak_paper_count: action.profile.weakPapers.length,
        },
      })
      setPersonProps({
        attempt_year: action.profile.attemptYear,
        daily_minutes: action.profile.dailyMinutes,
        stage: action.profile.stage,
      })
      return withPlan(next, isoDate())
    }

    case 'ensurePlan':
      return withPlan(state, action.date)

    case 'recordMCQ': {
      const srs = { ...state.srs }
      const existing = srs[action.attempt.mcqId] ?? newCard(action.attempt.mcqId, 'mcq', isoDate())
      srs[action.attempt.mcqId] = review(existing, action.recall, new Date())
      return {
        ...state,
        mcqAttempts: [...state.mcqAttempts, action.attempt],
        srs,
      }
    }

    case 'recordMains': {
      const srs = { ...state.srs }
      const pct = action.attempt.totalAwarded / action.attempt.totalMax
      // An answer below 50% of the rubric goes back into the revision queue.
      const recall: Recall = pct >= 0.75 ? 'easy' : pct >= 0.5 ? 'hard' : 'forgot'
      const existing = srs[action.attempt.questionId] ?? newCard(action.attempt.questionId, 'mains', isoDate())
      srs[action.attempt.questionId] = review(existing, recall, new Date())
      return { ...state, mainsAttempts: [...state.mainsAttempts, action.attempt], srs }
    }

    case 'reviewCard': {
      const srs = { ...state.srs }
      const existing = srs[action.itemId]
      if (!existing) return state
      srs[action.itemId] = review(existing, action.recall, new Date())
      return { ...state, srs }
    }

    case 'completeTask': {
      const today = isoDate()
      const plan = state.plans[today]
      if (!plan) return state
      const tasks = plan.tasks.map((t) => (t.id === action.taskId ? { ...t, done: true } : t))
      const task = plan.tasks.find((t) => t.id === action.taskId)
      if (task && !task.done) {
        track({
          name: 'task_completed',
          props: { task_id: task.id, kind: task.kind, topic_id: task.topicId, ms_spent: action.msSpent },
        })
      }
      const next = { ...state, plans: { ...state.plans, [today]: { ...plan, tasks } } }
      const allDone = tasks.every((t) => t.done)
      const streaked = applyStreak(next, today)
      if (allDone) {
        track({
          name: 'day_completed',
          props: { date: today, tasks_completed: tasks.length, tasks_total: tasks.length },
        })
      }
      return streaked
    }

    case 'reset':
      return emptyState()

    default:
      return state
  }
}

function withPlan(state: LearnerState, date: string): LearnerState {
  if (state.plans[date]) return state
  const plan = generatePlan(state, date)
  track({
    name: 'plan_generated',
    props: {
      date,
      task_count: plan.tasks.length,
      est_minutes: plan.tasks.reduce((a, t) => a + t.estMinutes, 0),
    },
  })
  return { ...state, plans: { ...state.plans, [date]: plan } }
}

/**
 * Streak accounting.
 *
 * A streak extends when the learner completes ANY task on a day — not when
 * they complete the whole plan. Requiring a full plan makes the streak a
 * punishment for an honest 20-minute day, and a punished learner stops opening
 * the app. This is the behaviour the A/B test in docs/experiments.md contests.
 */
function applyStreak(state: LearnerState, today: string): LearnerState {
  const { lastActiveDate, current, longest, activeDates } = state.streak
  if (lastActiveDate === today) return state

  const gap = lastActiveDate ? daysBetween(lastActiveDate, today) : null
  let nextCurrent: number

  if (gap === null || gap > 1) {
    if (gap !== null && current > 0) {
      track({ name: 'streak_broken', props: { previous_length: current, days_missed: gap - 1 } })
    }
    nextCurrent = 1
  } else {
    nextCurrent = current + 1
  }

  track({ name: 'streak_extended', props: { streak_length: nextCurrent } })

  return {
    ...state,
    streak: {
      current: nextCurrent,
      longest: Math.max(longest, nextCurrent),
      lastActiveDate: today,
      activeDates: activeDates.includes(today) ? activeDates : [...activeDates, today],
    },
  }
}

// --- derived selectors -----------------------------------------------------

export interface Vitals {
  mcqAttempted: number
  mcqAccuracy: number
  mainsSubmitted: number
  mainsAverage: number
  revisionDue: number
  /** The activation definition used throughout the analytics repo. */
  isActivated: boolean
}

export function vitals(state: LearnerState, today = isoDate()): Vitals {
  const mcqAttempted = state.mcqAttempts.length
  const correct = state.mcqAttempts.filter((a) => a.correct).length
  const mainsSubmitted = state.mainsAttempts.length
  const mainsPct = state.mainsAttempts.map((a) => a.totalAwarded / a.totalMax)
  const revisionDue = Object.values(state.srs).filter((c: SRSCard) => c.dueOn <= today).length
  return {
    mcqAttempted,
    mcqAccuracy: mcqAttempted === 0 ? 0 : correct / mcqAttempted,
    mainsSubmitted,
    mainsAverage: mainsPct.length === 0 ? 0 : mainsPct.reduce((a, b) => a + b, 0) / mainsPct.length,
    revisionDue,
    // Activation = profile complete AND >= 5 prelims attempted AND >= 1 Mains
    // answer evaluated. Derived here and in SQL from the same three events, so
    // the number in the product and the number in the dashboard agree.
    isActivated: state.profile !== null && mcqAttempted >= 5 && mainsSubmitted >= 1,
  }
}
