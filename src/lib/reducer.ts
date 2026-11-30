import { QUESTION_BY_ID } from '../data/questions'
import { TOPIC_BY_ID } from '../data/curriculum'
import { setPersonProps, track } from './analytics'
import { isoDate, newCard, review, type Recall } from './srs'
import {
  applyStreak, emptyState, ensurePlan, generatePlan, loadPersona, makeLibraryItem,
} from './session'
import type {
  AppState, Attempt, Conversation, LibraryItem, MainsAttempt, Profile,
} from '../types'

export type Action =
  | { type: 'completeOnboarding'; profile: Profile }
  | { type: 'loadPersona'; personaId: string }
  | { type: 'clearPersona' }
  | { type: 'ensurePlan'; date: string }
  | { type: 'recordAttempt'; attempt: Attempt; recall: Recall }
  | { type: 'recordMains'; attempt: MainsAttempt }
  | { type: 'reviewItem'; itemId: string; recall: Recall }
  | { type: 'completeTask'; taskId: string }
  | { type: 'rescheduleTask'; taskId: string; toDate: string }
  | { type: 'shrinkPlan'; date: string }
  | { type: 'saveToLibrary'; item: LibraryItem }
  | { type: 'removeFromLibrary'; id: string }
  | { type: 'scheduleRevision'; topicId: string }
  | { type: 'upsertConversation'; conversation: Conversation }
  | { type: 'setExplanationLevel'; level: Profile['explanationLevel'] }
  | { type: 'updateProfile'; patch: Partial<Profile> }
  | { type: 'reset' }

export function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'completeOnboarding': {
      track({
        name: 'onboarding_completed',
        props: {
          attempt_year: action.profile.examYear,
          daily_minutes: action.profile.dailyHours * 60,
          stage: action.profile.level,
          weak_paper_count: action.profile.weak.length,
        },
      })
      setPersonProps({
        attempt_year: action.profile.examYear,
        daily_hours: action.profile.dailyHours,
        level: action.profile.level,
        exam: action.profile.examId,
      })
      return ensurePlan({ ...state, profile: action.profile }, isoDate())
    }

    case 'loadPersona': {
      const seeded = loadPersona(action.personaId)
      track({ name: 'persona_loaded', props: { persona_id: action.personaId } })
      return ensurePlan({ ...seeded, distinctId: state.distinctId }, isoDate())
    }

    case 'clearPersona':
      track({ name: 'persona_cleared', props: {} })
      return { ...emptyState(), distinctId: state.distinctId }

    case 'ensurePlan':
      return ensurePlan(state, action.date)

    case 'recordAttempt': {
      const srs = { ...state.srs }
      const id = action.attempt.questionId
      srs[id] = review(srs[id] ?? newCard(id, 'question', isoDate()), action.recall, new Date())
      const next: AppState = { ...state, attempts: [...state.attempts, action.attempt], srs }
      return { ...next, streak: applyStreak(next.streak, isoDate()) }
    }

    case 'recordMains': {
      const srs = { ...state.srs }
      const pct = action.attempt.totalAwarded / action.attempt.totalMax
      const recall: Recall = pct >= 0.75 ? 'easy' : pct >= 0.5 ? 'hard' : 'forgot'
      const id = action.attempt.questionId
      srs[id] = review(srs[id] ?? newCard(id, 'mains', isoDate()), recall, new Date())
      const next: AppState = { ...state, mainsAttempts: [...state.mainsAttempts, action.attempt], srs }
      return { ...next, streak: applyStreak(next.streak, isoDate()) }
    }

    case 'reviewItem': {
      const srs = { ...state.srs }
      const card = srs[action.itemId]
      if (!card) return state
      srs[action.itemId] = review(card, action.recall, new Date())
      return { ...state, srs, streak: applyStreak(state.streak, isoDate()) }
    }

    case 'completeTask': {
      const today = isoDate()
      const plan = state.plans[today]
      if (!plan) return state
      const task = plan.tasks.find((t) => t.id === action.taskId)
      if (task && !task.done) {
        track({
          name: 'study_plan_task_completed',
          props: { task_id: task.id, kind: task.kind, topic_id: task.topicId, est_minutes: task.estMinutes },
        })
      }
      const tasks = plan.tasks.map((t) => (t.id === action.taskId ? { ...t, done: true } : t))
      const next: AppState = { ...state, plans: { ...state.plans, [today]: { ...plan, tasks } } }
      if (tasks.every((t) => t.done)) {
        track({ name: 'day_completed', props: { date: today, tasks_completed: tasks.length, tasks_total: tasks.length } })
      }
      // A topic touched today is worth seeing again in three days.
      const srs = { ...next.srs }
      if (task && TOPIC_BY_ID[task.topicId]) {
        const due = new Date()
        due.setDate(due.getDate() + 3)
        srs[task.topicId] = { ...newCard(task.topicId, 'topic', today), intervalDays: 3, dueOn: isoDate(due) }
      }
      return { ...next, srs, streak: applyStreak(next.streak, today) }
    }

    /**
     * Rescheduling, not failure.
     *
     * Spec §7 is explicit that a missed session must not simply be marked
     * unsuccessful, and that the system must avoid building an unrealistic
     * backlog. Moving a task carries it to the target day and records where it
     * came from, so the plan shows a moved task rather than silently growing.
     */
    case 'rescheduleTask': {
      const today = isoDate()
      const from = state.plans[today]
      if (!from) return state
      const task = from.tasks.find((t) => t.id === action.taskId)
      if (!task) return state

      const target = state.plans[action.toDate] ?? generatePlan(state, action.toDate)
      const moved = { ...task, id: `${action.toDate}:moved:${task.id}`, movedFrom: today, done: false }
      track({
        name: 'study_plan_task_rescheduled',
        props: { task_id: task.id, kind: task.kind, from_date: today, to_date: action.toDate },
      })
      return {
        ...state,
        plans: {
          ...state.plans,
          [today]: { ...from, tasks: from.tasks.filter((t) => t.id !== action.taskId) },
          [action.toDate]: { ...target, tasks: [moved, ...target.tasks] },
        },
        rescheduled: { ...state.rescheduled, [task.id]: action.toDate },
      }
    }

    /** Reduce the remaining workload rather than carry it forward. */
    case 'shrinkPlan': {
      const plan = state.plans[action.date]
      if (!plan) return state
      const remaining = plan.tasks.filter((t) => !t.done)
      if (remaining.length <= 1) return state
      const keep = remaining[0]!
      track({
        name: 'study_plan_shrunk',
        props: { date: action.date, dropped: remaining.length - 1 },
      })
      return {
        ...state,
        plans: {
          ...state.plans,
          [action.date]: { ...plan, tasks: plan.tasks.filter((t) => t.done || t.id === keep.id) },
        },
      }
    }

    case 'saveToLibrary':
      track({ name: 'library_item_saved', props: { kind: action.item.kind, topic_id: action.item.topicId } })
      return { ...state, library: [action.item, ...state.library] }

    case 'removeFromLibrary':
      return { ...state, library: state.library.filter((i) => i.id !== action.id) }

    case 'scheduleRevision': {
      const due = new Date()
      due.setDate(due.getDate() + 1)
      track({ name: 'revision_scheduled', props: { topic_id: action.topicId } })
      return {
        ...state,
        srs: {
          ...state.srs,
          [action.topicId]: { ...newCard(action.topicId, 'topic', isoDate()), intervalDays: 1, dueOn: isoDate(due) },
        },
      }
    }

    case 'upsertConversation': {
      const rest = state.conversations.filter((c) => c.id !== action.conversation.id)
      return { ...state, conversations: [action.conversation, ...rest].slice(0, 40) }
    }

    case 'setExplanationLevel': {
      if (!state.profile) return state
      track({ name: 'explanation_level_changed', props: { level: action.level } })
      return { ...state, profile: { ...state.profile, explanationLevel: action.level } }
    }

    case 'updateProfile':
      if (!state.profile) return state
      return { ...state, profile: { ...state.profile, ...action.patch } }

    case 'reset':
      return { ...emptyState(), distinctId: state.distinctId }

    default:
      return state
  }
}

export function attemptFrom(
  questionId: string,
  chosen: 0 | 1 | 2 | 3,
  msSpent: number,
  mode: Attempt['mode'],
): Attempt | null {
  const q = QUESTION_BY_ID[questionId]
  if (!q) return null
  return {
    questionId,
    topicId: q.topicId,
    chosen,
    correct: chosen === q.answer,
    msSpent,
    at: new Date().toISOString(),
    mode,
  }
}

export { makeLibraryItem }
