import { QUESTION_BY_ID, QUESTIONS, questionsForTopic } from '../data/questions'
import { SUBJECTS, TOPICS, TOPIC_BY_ID, type SubjectId } from '../data/curriculum'
import {
  PERSONA_BY_ID, SEED_ACTIVITY, SEED_ATTEMPTS, SEED_PLAN, SEED_RECOMMENDATIONS,
} from '../data/personas'
import type {
  AppState, Attempt, DayPlan, LibraryItem, PlanTask, SRSCard, Streak,
} from '../types'
import { getDistinctId } from './analytics'
import { daysBetween, isoDate, newCard } from './srs'
import type { MentorContext } from './mentor'

const KEY = 'mentor.state.v3'

export function emptyState(): AppState {
  return {
    schemaVersion: 3,
    distinctId: getDistinctId(),
    createdAt: new Date().toISOString(),
    profile: null,
    personaId: null,
    diagnosticDone: false,
    attempts: [],
    mainsAttempts: [],
    conversations: [],
    library: [],
    srs: {},
    plans: {},
    streak: { current: 0, longest: 0, lastActiveDate: null, activeDates: [] },
    experiments: {},
    rescheduled: {},
  }
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return emptyState()
    const parsed = JSON.parse(raw) as AppState
    if (parsed.schemaVersion !== 3) return emptyState()
    return { ...emptyState(), ...parsed }
  } catch {
    return emptyState()
  }
}

export function saveState(s: AppState): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s))
  } catch {
    // Quota or private mode. The session in progress must not break.
  }
}

// ---------------------------------------------------------------------------
// Persona loading.
//
// Spec §5 forbids displaying invented personal performance data. The way to
// honour that while still having a demo is to make the seed explicit: loading
// a persona writes the §21–§24 records into state as real attempts and real
// activity, every figure the product then shows is computed from them, and the
// interface says which persona is loaded for as long as it is.
// ---------------------------------------------------------------------------

export function loadPersona(personaId: string): AppState {
  const p = PERSONA_BY_ID[personaId]
  if (!p) return emptyState()

  const today = new Date()
  const state = emptyState()

  state.personaId = p.id
  state.diagnosticDone = true
  state.profile = {
    name: p.name,
    examId: 'upsc-cse',
    examYear: p.examYear,
    attempt: p.level === 'Beginner' ? 'first' : 'repeat',
    level: p.level,
    dailyHours: p.dailyHours,
    syllabusDone: p.level === 'Beginner' ? 'none' : p.level === 'Intermediate' ? 'partial' : 'most',
    strong: p.strong,
    weak: p.weak,
    attemptedMocks: p.level !== 'Beginner',
    challenge: p.challenge ?? '',
    preferences: p.level === 'Beginner' ? ['simple', 'examples'] : ['standard', 'practice-first'],
    explanationLevel: p.level === 'Beginner' ? 'beginner' : p.level === 'Advanced' ? 'advanced' : 'standard',
  }

  // §21 attempts
  for (const a of SEED_ATTEMPTS.filter((x) => x.studentId === p.id)) {
    const q = QUESTION_BY_ID[a.questionId]
    if (!q) continue
    const when = new Date(today)
    when.setDate(when.getDate() - a.daysAgo)
    state.attempts.push({
      questionId: q.id,
      topicId: q.topicId,
      chosen: (a.correct ? q.answer : ((q.answer + 1) % 4)) as 0 | 1 | 2 | 3,
      correct: a.correct,
      msSpent: a.seconds * 1000,
      at: when.toISOString(),
      mode: 'practice',
    })
    if (!a.correct) {
      state.srs[q.id] = { ...newCard(q.id, 'question', isoDate(when)), dueOn: isoDate(today), lapses: 1 }
    }
  }

  // §22 study activity → active days and topic-level revision cards
  const active = new Set<string>()
  for (const act of SEED_ACTIVITY.filter((x) => x.studentId === p.id)) {
    const when = new Date(today)
    when.setDate(when.getDate() - act.daysAgo)
    if (act.status === 'Completed') {
      active.add(isoDate(when))
      const due = new Date(when)
      due.setDate(due.getDate() + 3)
      state.srs[act.topicId] = { ...newCard(act.topicId, 'topic', isoDate(when)), intervalDays: 3, dueOn: isoDate(due) }
    }
  }
  const dates = [...active].sort()
  state.streak = {
    current: p.streak,
    longest: Math.max(p.streak, dates.length),
    lastActiveDate: dates[dates.length - 1] ?? null,
    activeDates: dates,
  }

  // §24 plan
  for (const t of SEED_PLAN.filter((x) => x.studentId === p.id)) {
    const when = new Date(today)
    when.setDate(when.getDate() + t.dayOffset)
    const date = isoDate(when)
    const topic = TOPIC_BY_ID[t.topicId]
    if (!topic) continue
    const plan = (state.plans[date] ??= { date, tasks: [] })
    plan.tasks.push(makeTask(date, t.kind, topic.id, t.minutes, plan.tasks.length))
  }

  return state
}

export function recommendationsFor(state: AppState) {
  if (!state.personaId) return []
  return SEED_RECOMMENDATIONS.filter((r) => r.studentId === state.personaId)
}

// ---------------------------------------------------------------------------
// Plan generation
// ---------------------------------------------------------------------------

const BUDGET: Record<number, { concepts: number; questions: number; mains: boolean }> = {
  3: { concepts: 1, questions: 5, mains: false },
  4: { concepts: 1, questions: 10, mains: true },
  5: { concepts: 2, questions: 10, mains: true },
  6: { concepts: 2, questions: 15, mains: true },
  7: { concepts: 2, questions: 15, mains: true },
  8: { concepts: 3, questions: 20, mains: true },
}

function makeTask(date: string, kind: PlanTask['kind'], topicId: string, minutes: number, i: number): PlanTask {
  const topic = TOPIC_BY_ID[topicId]
  const name = topic?.name ?? topicId
  const titles: Record<PlanTask['kind'], string> = {
    concept: `Learn ${name}`,
    practice: `Practise ${name}`,
    revision: `Revise ${name}`,
    mains: `Write an answer on ${name}`,
    mock: `Sectional test — ${name}`,
  }
  const subs: Record<PlanTask['kind'], string> = {
    concept: topic ? `${topic.difficulty} · ${topic.objectives.length} objectives` : '',
    practice: `${questionsForTopic(topicId).length} questions available`,
    revision: 'Scheduled by SM-2 from what you got wrong',
    mains: 'Marked against a published rubric',
    mock: 'Timed, with no answers shown until you finish',
  }
  return {
    id: `${date}:${kind}:${topicId}:${i}`,
    kind, topicId,
    title: titles[kind],
    subtitle: subs[kind],
    estMinutes: minutes,
    payloadIds: kind === 'practice' || kind === 'mock' ? questionsForTopic(topicId).slice(0, 10).map((q) => q.id) : [topicId],
    done: false,
  }
}

/** Rolling accuracy per topic over the most recent attempts. */
export function topicAccuracy(attempts: Attempt[]): Record<string, { n: number; acc: number }> {
  const agg: Record<string, { n: number; correct: number }> = {}
  for (const a of attempts.slice(-250)) {
    const t = (agg[a.topicId] ??= { n: 0, correct: 0 })
    t.n += 1
    if (a.correct) t.correct += 1
  }
  return Object.fromEntries(Object.entries(agg).map(([k, v]) => [k, { n: v.n, acc: v.correct / v.n }]))
}

export function subjectAccuracy(attempts: Attempt[]): Array<{ subject: SubjectId; n: number; acc: number }> {
  const agg: Record<string, { n: number; correct: number }> = {}
  for (const a of attempts) {
    const topic = TOPIC_BY_ID[a.topicId]
    if (!topic) continue
    const s = (agg[topic.subject] ??= { n: 0, correct: 0 })
    s.n += 1
    if (a.correct) s.correct += 1
  }
  return SUBJECTS.map((s) => ({
    subject: s.id,
    n: agg[s.id]?.n ?? 0,
    acc: agg[s.id] ? agg[s.id]!.correct / agg[s.id]!.n : 0,
  })).filter((x) => x.n > 0).sort((a, b) => b.acc - a.acc)
}

/**
 * Builds a day's plan.
 *
 * Ordering: revision debt first, then the weakest measured topic, then stated
 * weak subjects, then syllabus weight. Size is bounded by the hours the
 * learner committed to — a plan that cannot be finished converts a streak into
 * a guilt trip, which is the commonest cause of day-two churn in a study
 * product.
 */
export function generatePlan(state: AppState, date = isoDate()): DayPlan {
  const hours = state.profile?.dailyHours ?? 4
  const budget = BUDGET[hours] ?? BUDGET[4]!
  const acc = topicAccuracy(state.attempts)
  const weakSubjects = new Set(state.profile?.weak ?? [])
  const studied = new Set(state.attempts.map((a) => a.topicId))

  const ranked = [...TOPICS].sort((a, b) => {
    const score = (t: typeof a) => {
      const m = acc[t.id]
      const measured = m && m.n >= 2 ? m.acc : 0.55
      return measured - (weakSubjects.has(t.subject) ? 0.2 : 0) - t.weight * 0.12
    }
    return score(a) - score(b)
  })

  const tasks: PlanTask[] = []
  const due = Object.values(state.srs).filter((c) => c.dueOn <= date)
  if (due.length > 0) {
    tasks.push({
      id: `${date}:revision:queue`,
      kind: 'revision',
      topicId: 'mixed',
      title: `Clear ${due.length} revision item${due.length === 1 ? '' : 's'}`,
      subtitle: 'Things you have lost before, scheduled for today',
      estMinutes: Math.max(10, Math.round(due.length * 1.5)),
      payloadIds: due.map((c) => c.itemId),
      done: false,
    })
  }

  for (let i = 0; i < budget.concepts; i++) {
    const t = ranked[i]
    if (t) tasks.push(makeTask(date, 'concept', t.id, 40, i))
  }
  const practiceTopic = ranked.find((t) => studied.has(t.id)) ?? ranked[0]
  if (practiceTopic) {
    const task = makeTask(date, 'practice', practiceTopic.id, Math.round(budget.questions * 1.2), 0)
    task.title = `${budget.questions} questions on ${TOPIC_BY_ID[practiceTopic.id]?.name}`
    tasks.push(task)
  }
  if (budget.mains) {
    const t = ranked.find((x) => x.subject === 'polity' || x.subject === 'economy') ?? ranked[0]
    if (t) tasks.push(makeTask(date, 'mains', t.id, 20, 0))
  }
  return { date, tasks }
}

export function ensurePlan(state: AppState, date = isoDate()): AppState {
  if (state.plans[date]) return state
  return { ...state, plans: { ...state.plans, [date]: generatePlan(state, date) } }
}

// ---------------------------------------------------------------------------
// Derived figures
// ---------------------------------------------------------------------------

export interface Vitals {
  attempted: number
  accuracy: number
  mainsSubmitted: number
  mainsAverage: number
  revisionDue: number
  topicsTouched: number
  studyMinutes: number
  /** onboarded AND >= 5 questions AND >= 1 answer marked, within 48h */
  activated: boolean
}

export function vitals(state: AppState, today = isoDate()): Vitals {
  const attempted = state.attempts.length
  const correct = state.attempts.filter((a) => a.correct).length
  const mainsPct = state.mainsAttempts.map((a) => a.totalAwarded / a.totalMax)
  const signup = state.createdAt
  const within48 = (iso: string) => {
    const d = new Date(iso).getTime() - new Date(signup).getTime()
    return d >= 0 && d < 48 * 3600 * 1000
  }
  return {
    attempted,
    accuracy: attempted === 0 ? 0 : correct / attempted,
    mainsSubmitted: state.mainsAttempts.length,
    mainsAverage: mainsPct.length === 0 ? 0 : mainsPct.reduce((a, b) => a + b, 0) / mainsPct.length,
    revisionDue: Object.values(state.srs).filter((c) => c.dueOn <= today).length,
    topicsTouched: new Set(state.attempts.map((a) => a.topicId)).size,
    studyMinutes: state.attempts.reduce((a, b) => a + b.msSpent, 0) / 60000,
    activated:
      state.profile !== null &&
      state.attempts.filter((a) => within48(a.at)).length >= 5 &&
      state.mainsAttempts.filter((a) => within48(a.at)).length >= 1,
  }
}

export function mentorContext(state: AppState): MentorContext {
  const today = isoDate()
  return {
    name: state.profile?.name?.split(' ')[0] ?? 'there',
    level: state.profile?.explanationLevel ?? 'standard',
    topicAccuracy: topicAccuracy(state.attempts),
    dueTopicIds: Object.values(state.srs)
      .filter((c) => c.dueOn <= today)
      .map((c) => (TOPIC_BY_ID[c.itemId] ? c.itemId : QUESTION_BY_ID[c.itemId]?.topicId ?? ''))
      .filter(Boolean),
    studiedTopicIds: [...new Set(state.attempts.map((a) => a.topicId))],
    weakSubjects: state.profile?.weak ?? [],
  }
}

export function dueItems(state: AppState, today = isoDate()): SRSCard[] {
  return Object.values(state.srs)
    .filter((c) => c.dueOn <= today)
    .sort((a, b) => b.lapses - a.lapses || a.dueOn.localeCompare(b.dueOn))
}

export function overdueItems(state: AppState, today = isoDate()): SRSCard[] {
  return Object.values(state.srs).filter((c) => c.dueOn < today)
}

export function applyStreak(streak: Streak, today: string): Streak {
  if (streak.lastActiveDate === today) return streak
  const gap = streak.lastActiveDate ? daysBetween(streak.lastActiveDate, today) : null
  const next = gap === null || gap > 1 ? 1 : streak.current + 1
  return {
    current: next,
    longest: Math.max(streak.longest, next),
    lastActiveDate: today,
    activeDates: streak.activeDates.includes(today) ? streak.activeDates : [...streak.activeDates, today],
  }
}

export function makeLibraryItem(
  kind: LibraryItem['kind'],
  topicId: string,
  title: string,
  body: string,
  tags: string[] = [],
): LibraryItem {
  return {
    id: `${kind}-${topicId}-${Date.now()}`,
    kind, topicId, title, body, tags,
    savedAt: new Date().toISOString(),
  }
}

export const TOTAL_QUESTIONS = QUESTIONS.length
