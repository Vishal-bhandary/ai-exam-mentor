import type { Level as ExplanationLevel } from './data/knowledge'
import type { SubjectId } from './data/curriculum'
import type { Level as PrepLevel } from './data/personas'

export type { ExplanationLevel, PrepLevel, SubjectId }

// ---------------------------------------------------------------------------
// Learner state.
//
// Flat and serialisable: the whole thing round-trips through localStorage as
// JSON, so there is no migration layer and no backend. A schema bump resets
// rather than migrates, which is acceptable only because there is no server of
// record — see docs/decisions.md ADR-002.
// ---------------------------------------------------------------------------

export type ExamId = 'upsc-cse' | 'state-psc' | 'ssc-cgl' | 'banking' | 'other'

export interface Profile {
  name: string
  examId: ExamId
  examYear: number
  attempt: 'first' | 'repeat'
  level: PrepLevel
  dailyHours: number
  syllabusDone: 'none' | 'partial' | 'most'
  strong: SubjectId[]
  weak: SubjectId[]
  attemptedMocks: boolean
  challenge: string
  preferences: string[]
  explanationLevel: ExplanationLevel
}

export interface Attempt {
  questionId: string
  topicId: string
  chosen: 0 | 1 | 2 | 3
  correct: boolean
  msSpent: number
  at: string
  mode: 'practice' | 'revision' | 'diagnostic' | 'mock'
}

export interface CriterionScore {
  criterionId: string
  awarded: number
  max: number
  note: string
}

export interface MainsAttempt {
  questionId: string
  text: string
  wordCount: number
  totalAwarded: number
  totalMax: number
  criteria: CriterionScore[]
  strengths: string[]
  improvements: string[]
  engine: 'rubric-offline' | 'claude-live'
  at: string
}

export interface SRSCard {
  itemId: string
  kind: 'question' | 'topic' | 'mains'
  easeFactor: number
  intervalDays: number
  repetitions: number
  dueOn: string
  lapses: number
}

export type TaskKind = 'concept' | 'practice' | 'revision' | 'mains' | 'mock'

export interface PlanTask {
  id: string
  kind: TaskKind
  topicId: string
  title: string
  subtitle: string
  estMinutes: number
  payloadIds: string[]
  done: boolean
  /** Set when the learner reschedules instead of completing. */
  movedFrom?: string
}

export interface DayPlan {
  date: string
  tasks: PlanTask[]
}

export interface ChatTurn {
  role: 'student' | 'mentor'
  text: string
  /** Mentor turns carry the structured reply so it can be re-rendered. */
  replyJson?: string
  at: string
}

export interface Conversation {
  id: string
  title: string
  turns: ChatTurn[]
  startedAt: string
}

export type LibraryKind = 'note' | 'bookmark' | 'summary' | 'answer'

export interface LibraryItem {
  id: string
  kind: LibraryKind
  topicId: string
  title: string
  body: string
  savedAt: string
  tags: string[]
}

export interface Streak {
  current: number
  longest: number
  lastActiveDate: string | null
  activeDates: string[]
}

export interface AppState {
  schemaVersion: 3
  distinctId: string
  createdAt: string
  profile: Profile | null
  /** Set when a demo persona is loaded, so the interface can say so. */
  personaId: string | null
  diagnosticDone: boolean
  attempts: Attempt[]
  mainsAttempts: MainsAttempt[]
  conversations: Conversation[]
  library: LibraryItem[]
  srs: Record<string, SRSCard>
  plans: Record<string, DayPlan>
  streak: Streak
  experiments: Record<string, string>
  /** Plan tasks the learner pushed to a later day, by task id. */
  rescheduled: Record<string, string>
}
