// ---------------------------------------------------------------------------
// Domain model
//
// Kept deliberately flat and serialisable: the whole learner state round-trips
// through localStorage as JSON, which means no migration layer and no backend
// for the MVP. See docs/decisions.md ADR-002.
// ---------------------------------------------------------------------------

export type Paper = 'GS1' | 'GS2' | 'GS3' | 'GS4' | 'CSAT' | 'CA'

export type Difficulty = 'easy' | 'moderate' | 'hard'

export interface Topic {
  id: string
  paper: Paper
  name: string
  /** Share of questions this topic has drawn in CSE Prelims/Mains historically. */
  pyqWeight: number
}

export interface MCQ {
  id: string
  topicId: string
  paper: Paper
  difficulty: Difficulty
  stem: string
  options: [string, string, string, string]
  /** Index into `options`. */
  answer: 0 | 1 | 2 | 3
  explanation: string
  /** Why each wrong option is tempting — the part most MCQ banks skip. */
  distractors: [string, string, string, string]
  source?: string
}

export interface RubricCriterion {
  id: string
  label: string
  /** Max marks this criterion can contribute. */
  weight: number
  descriptor: string
  /** Concepts an examiner expects; used by the offline scorer. */
  expectedConcepts: string[]
}

export interface MainsQuestion {
  id: string
  topicId: string
  paper: Exclude<Paper, 'CSAT' | 'CA'>
  year?: number
  text: string
  marks: 10 | 15
  wordLimit: 150 | 250
  directive: 'Discuss' | 'Examine' | 'Critically examine' | 'Elucidate' | 'Comment' | 'Analyse'
  rubric: RubricCriterion[]
  modelAnswer: string
}

// --- Learner state ---------------------------------------------------------

export interface OnboardingProfile {
  name: string
  attemptYear: number
  /** Minutes the learner commits to per day. Drives plan size. */
  dailyMinutes: 30 | 60 | 120
  stage: 'first-attempt' | 'repeater' | 'working-professional'
  weakPapers: Paper[]
}

/** SM-2 scheduling state for one reviewable item. */
export interface SRSCard {
  itemId: string
  kind: 'mcq' | 'mains'
  easeFactor: number
  intervalDays: number
  repetitions: number
  /** ISO date (YYYY-MM-DD). */
  dueOn: string
  lapses: number
}

export interface MCQAttempt {
  mcqId: string
  topicId: string
  chosen: 0 | 1 | 2 | 3
  correct: boolean
  msSpent: number
  at: string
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

export type TaskKind = 'concept' | 'prelims' | 'mains' | 'revision'

export interface PlanTask {
  id: string
  kind: TaskKind
  title: string
  subtitle: string
  topicId: string
  estMinutes: number
  payloadIds: string[]
  done: boolean
}

export interface DayPlan {
  /** ISO date (YYYY-MM-DD). */
  date: string
  tasks: PlanTask[]
}

export interface LearnerState {
  schemaVersion: 2
  profile: OnboardingProfile | null
  /** Stable pseudonymous id; the only identifier sent to PostHog. */
  distinctId: string
  createdAt: string
  plans: Record<string, DayPlan>
  mcqAttempts: MCQAttempt[]
  mainsAttempts: MainsAttempt[]
  srs: Record<string, SRSCard>
  streak: {
    current: number
    longest: number
    /** ISO date of the last day a task was completed. */
    lastActiveDate: string | null
    /** Dates the learner has been active, for the heatmap. */
    activeDates: string[]
  }
  /** Which experiment arms this learner is bucketed into. */
  experiments: Record<string, string>
}
