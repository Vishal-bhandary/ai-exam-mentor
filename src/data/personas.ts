import type { SubjectId } from './curriculum'

// ---------------------------------------------------------------------------
// Demo students — the spec's §18 dataset.
//
// These exist so the product can be DEMONSTRATED without inventing numbers on
// the fly. Spec §5 is explicit: never display invented personal performance
// data. The honest way to satisfy both is to make the seed data visible as
// seed data — the product labels a loaded persona in the interface, and every
// figure shown for that persona is computed from the attempt and activity
// records below, not asserted.
//
// A learner who signs up normally starts empty and sees only their own
// activity. Personas are a demo affordance, not a default.
// ---------------------------------------------------------------------------

export type Level = 'Beginner' | 'Intermediate' | 'Advanced'

export interface Persona {
  id: string
  name: string
  age?: number
  examYear: number
  level: Level
  dailyHours: number
  streak: number
  strong: SubjectId[]
  weak: SubjectId[]
  /** Only the three named personas in the spec carry a narrative. */
  challenge?: string
  goal?: string
  featured: boolean
}

export const PERSONAS: Persona[] = [
  {
    id: 'ST001', name: 'Ananya Sharma', age: 22, examYear: 2027, level: 'Beginner',
    dailyHours: 4, streak: 8, strong: ['geography'], weak: ['polity'],
    challenge: 'Finds the syllabus hard to navigate and has not settled into a routine.',
    goal: 'Build conceptual clarity and a habit she can keep.',
    featured: true,
  },
  {
    id: 'ST002', name: 'Rahul Verma', age: 24, examYear: 2027, level: 'Intermediate',
    dailyHours: 6, streak: 12, strong: ['history'], weak: ['economy'],
    challenge: 'Forgets what he studied weeks ago and loses marks on MCQs he once knew.',
    goal: 'Improve accuracy and retention.',
    featured: true,
  },
  {
    id: 'ST003', name: 'Priya Nair', age: 25, examYear: 2027, level: 'Advanced',
    dailyHours: 8, streak: 21, strong: ['polity'], weak: ['environment'],
    challenge: 'Needs sharper answer structure, a working revision strategy and real test analysis.',
    goal: 'Convert knowledge into marks.',
    featured: true,
  },
  { id: 'ST004', name: 'Arjun Mehta', examYear: 2028, level: 'Beginner', dailyHours: 3, streak: 4, strong: ['history'], weak: ['geography'], featured: false },
  { id: 'ST005', name: 'Sneha Iyer', examYear: 2027, level: 'Intermediate', dailyHours: 5, streak: 15, strong: ['geography', 'polity'], weak: ['economy'], featured: false },
  { id: 'ST006', name: 'Kabir Singh', examYear: 2028, level: 'Advanced', dailyHours: 7, streak: 10, strong: ['economy'], weak: ['environment'], featured: false },
  { id: 'ST007', name: 'Meera Joshi', examYear: 2027, level: 'Beginner', dailyHours: 4, streak: 2, strong: ['history'], weak: ['polity'], featured: false },
  { id: 'ST008', name: 'Dev Malhotra', examYear: 2027, level: 'Intermediate', dailyHours: 5, streak: 18, strong: ['polity'], weak: ['science'], featured: false },
  { id: 'ST009', name: 'Ishita Rao', examYear: 2028, level: 'Beginner', dailyHours: 3, streak: 6, strong: ['geography'], weak: ['economy'], featured: false },
  { id: 'ST010', name: 'Aditya Menon', examYear: 2027, level: 'Advanced', dailyHours: 8, streak: 30, strong: ['history', 'economy'], weak: ['environment'], featured: false },
]

export const PERSONA_BY_ID: Record<string, Persona> = Object.fromEntries(PERSONAS.map((p) => [p.id, p]))

// --- §21 question attempts -------------------------------------------------

export interface SeedAttempt {
  id: string
  studentId: string
  questionId: string
  correct: boolean
  seconds: number
  /** Days before today, so the demo data never goes stale. */
  daysAgo: number
}

export const SEED_ATTEMPTS: SeedAttempt[] = [
  { id: 'A001', studentId: 'ST001', questionId: 'Q001', correct: true, seconds: 42, daysAgo: 6 },
  { id: 'A002', studentId: 'ST001', questionId: 'Q002', correct: false, seconds: 58, daysAgo: 6 },
  { id: 'A003', studentId: 'ST001', questionId: 'Q003', correct: true, seconds: 35, daysAgo: 5 },
  { id: 'A004', studentId: 'ST001', questionId: 'Q004', correct: false, seconds: 64, daysAgo: 5 },
  { id: 'A005', studentId: 'ST001', questionId: 'Q013', correct: true, seconds: 48, daysAgo: 4 },
  { id: 'A006', studentId: 'ST002', questionId: 'Q009', correct: false, seconds: 75, daysAgo: 6 },
  { id: 'A007', studentId: 'ST002', questionId: 'Q010', correct: true, seconds: 52, daysAgo: 5 },
  { id: 'A008', studentId: 'ST002', questionId: 'Q005', correct: true, seconds: 29, daysAgo: 4 },
  { id: 'A009', studentId: 'ST002', questionId: 'Q006', correct: true, seconds: 34, daysAgo: 3 },
  { id: 'A010', studentId: 'ST003', questionId: 'Q011', correct: true, seconds: 32, daysAgo: 5 },
  { id: 'A011', studentId: 'ST003', questionId: 'Q017', correct: true, seconds: 41, daysAgo: 4 },
  { id: 'A012', studentId: 'ST003', questionId: 'Q015', correct: false, seconds: 61, daysAgo: 3 },
  { id: 'A013', studentId: 'ST004', questionId: 'Q007', correct: true, seconds: 45, daysAgo: 4 },
  { id: 'A014', studentId: 'ST004', questionId: 'Q008', correct: false, seconds: 82, daysAgo: 3 },
  { id: 'A015', studentId: 'ST005', questionId: 'Q001', correct: true, seconds: 36, daysAgo: 5 },
  { id: 'A016', studentId: 'ST005', questionId: 'Q002', correct: true, seconds: 47, daysAgo: 4 },
  { id: 'A017', studentId: 'ST005', questionId: 'Q009', correct: false, seconds: 72, daysAgo: 3 },
  { id: 'A018', studentId: 'ST006', questionId: 'Q010', correct: true, seconds: 43, daysAgo: 4 },
  { id: 'A019', studentId: 'ST006', questionId: 'Q017', correct: false, seconds: 66, daysAgo: 3 },
  { id: 'A020', studentId: 'ST007', questionId: 'Q005', correct: true, seconds: 38, daysAgo: 4 },
  { id: 'A021', studentId: 'ST007', questionId: 'Q004', correct: false, seconds: 57, daysAgo: 3 },
  { id: 'A022', studentId: 'ST008', questionId: 'Q003', correct: true, seconds: 33, daysAgo: 4 },
  { id: 'A023', studentId: 'ST008', questionId: 'Q013', correct: true, seconds: 39, daysAgo: 3 },
  { id: 'A024', studentId: 'ST009', questionId: 'Q015', correct: true, seconds: 46, daysAgo: 4 },
  { id: 'A025', studentId: 'ST009', questionId: 'Q009', correct: false, seconds: 69, daysAgo: 3 },
  { id: 'A026', studentId: 'ST010', questionId: 'Q006', correct: true, seconds: 27, daysAgo: 4 },
  { id: 'A027', studentId: 'ST010', questionId: 'Q016', correct: true, seconds: 40, daysAgo: 3 },
  { id: 'A028', studentId: 'ST010', questionId: 'Q017', correct: true, seconds: 44, daysAgo: 2 },
]

// --- §22 daily study activity (Ananya) -------------------------------------

export type ActivityStatus = 'Completed' | 'Missed' | 'In Progress' | 'Pending'

export interface SeedActivity {
  studentId: string
  daysAgo: number
  topicId: string
  kind: 'concept' | 'practice' | 'revision'
  minutes: number
  status: ActivityStatus
}

export const SEED_ACTIVITY: SeedActivity[] = [
  { studentId: 'ST001', daysAgo: 7, topicId: 'GEO001', kind: 'concept', minutes: 45, status: 'Completed' },
  { studentId: 'ST001', daysAgo: 7, topicId: 'POL001', kind: 'concept', minutes: 30, status: 'Completed' },
  { studentId: 'ST001', daysAgo: 6, topicId: 'POL001', kind: 'concept', minutes: 40, status: 'Completed' },
  { studentId: 'ST001', daysAgo: 6, topicId: 'HIS001', kind: 'concept', minutes: 50, status: 'Completed' },
  { studentId: 'ST001', daysAgo: 5, topicId: 'ECO001', kind: 'concept', minutes: 35, status: 'Completed' },
  { studentId: 'ST001', daysAgo: 5, topicId: 'POL002', kind: 'concept', minutes: 30, status: 'Missed' },
  { studentId: 'ST001', daysAgo: 4, topicId: 'GEO003', kind: 'concept', minutes: 45, status: 'Completed' },
  { studentId: 'ST001', daysAgo: 4, topicId: 'POL001', kind: 'practice', minutes: 25, status: 'Completed' },
  { studentId: 'ST001', daysAgo: 3, topicId: 'HIS002', kind: 'concept', minutes: 40, status: 'Completed' },
  { studentId: 'ST001', daysAgo: 3, topicId: 'ECO004', kind: 'concept', minutes: 35, status: 'Completed' },
  { studentId: 'ST001', daysAgo: 2, topicId: 'POL002', kind: 'concept', minutes: 45, status: 'Completed' },
  { studentId: 'ST001', daysAgo: 2, topicId: 'ENV001', kind: 'concept', minutes: 30, status: 'Completed' },
  { studentId: 'ST001', daysAgo: 1, topicId: 'POL003', kind: 'concept', minutes: 40, status: 'Completed' },
  { studentId: 'ST002', daysAgo: 5, topicId: 'HIS001', kind: 'concept', minutes: 60, status: 'Completed' },
  { studentId: 'ST002', daysAgo: 4, topicId: 'ECO001', kind: 'practice', minutes: 40, status: 'Completed' },
  { studentId: 'ST002', daysAgo: 3, topicId: 'ECO002', kind: 'concept', minutes: 55, status: 'Completed' },
  { studentId: 'ST002', daysAgo: 2, topicId: 'HIS004', kind: 'concept', minutes: 60, status: 'Completed' },
  { studentId: 'ST002', daysAgo: 1, topicId: 'ECO001', kind: 'revision', minutes: 30, status: 'Completed' },
  { studentId: 'ST003', daysAgo: 4, topicId: 'POL005', kind: 'concept', minutes: 70, status: 'Completed' },
  { studentId: 'ST003', daysAgo: 3, topicId: 'ENV001', kind: 'concept', minutes: 50, status: 'Completed' },
  { studentId: 'ST003', daysAgo: 2, topicId: 'ENV003', kind: 'concept', minutes: 60, status: 'Completed' },
  { studentId: 'ST003', daysAgo: 1, topicId: 'POL003', kind: 'revision', minutes: 40, status: 'Completed' },
]

// --- §23 mentor recommendations --------------------------------------------

export interface SeedRecommendation {
  id: string
  studentId: string
  action: string
  reason: string
  priority: 'High' | 'Medium'
  topicId?: string
}

export const SEED_RECOMMENDATIONS: SeedRecommendation[] = [
  { id: 'R001', studentId: 'ST001', action: 'Revise Directive Principles', reason: 'Low recent accuracy', priority: 'High', topicId: 'POL002' },
  { id: 'R002', studentId: 'ST001', action: 'Practise Parliament questions', reason: 'Upcoming topic assessment', priority: 'Medium', topicId: 'POL003' },
  { id: 'R003', studentId: 'ST002', action: 'Revise Inflation', reason: 'Repeated incorrect answers', priority: 'High', topicId: 'ECO001' },
  { id: 'R004', studentId: 'ST002', action: 'Attempt a History sectional test', reason: 'Strong topic completion', priority: 'Medium' },
  { id: 'R005', studentId: 'ST003', action: 'Revise Biodiversity', reason: 'Weak subject performance', priority: 'High', topicId: 'ENV001' },
  { id: 'R006', studentId: 'ST003', action: 'Practise descriptive answers', reason: 'Answer structure needs work', priority: 'Medium' },
  { id: 'R007', studentId: 'ST004', action: 'Complete Geography fundamentals', reason: 'Low syllabus completion', priority: 'High', topicId: 'GEO003' },
  { id: 'R008', studentId: 'ST005', action: 'Revise Monetary Policy', reason: 'Conceptual errors', priority: 'High', topicId: 'ECO002' },
  { id: 'R009', studentId: 'ST006', action: 'Complete Environment revision', reason: 'Revision overdue', priority: 'High', topicId: 'ENV001' },
  { id: 'R010', studentId: 'ST007', action: 'Begin Polity fundamentals', reason: 'Initial diagnostic weakness', priority: 'High', topicId: 'POL001' },
  { id: 'R011', studentId: 'ST008', action: 'Practise Science and Technology', reason: 'Low accuracy', priority: 'Medium', topicId: 'SCI001' },
  { id: 'R012', studentId: 'ST009', action: 'Revise Inflation', reason: 'Repeated mistakes', priority: 'High', topicId: 'ECO001' },
  { id: 'R013', studentId: 'ST010', action: 'Attempt a full mock test', reason: 'Ready for advanced assessment', priority: 'Medium' },
]

// --- §24 weekly study plan (Ananya) ----------------------------------------

export interface SeedPlanTask {
  studentId: string
  dayOffset: number
  topicId: string
  kind: 'concept' | 'practice' | 'revision' | 'mock'
  minutes: number
}

export const SEED_PLAN: SeedPlanTask[] = [
  { studentId: 'ST001', dayOffset: 0, topicId: 'POL003', kind: 'concept', minutes: 45 },
  { studentId: 'ST001', dayOffset: 0, topicId: 'POL003', kind: 'practice', minutes: 30 },
  { studentId: 'ST001', dayOffset: 0, topicId: 'HIS001', kind: 'revision', minutes: 30 },
  { studentId: 'ST001', dayOffset: 1, topicId: 'POL002', kind: 'concept', minutes: 45 },
  { studentId: 'ST001', dayOffset: 1, topicId: 'ECO001', kind: 'practice', minutes: 30 },
  { studentId: 'ST001', dayOffset: 2, topicId: 'GEO001', kind: 'revision', minutes: 40 },
  { studentId: 'ST001', dayOffset: 2, topicId: 'ENV001', kind: 'concept', minutes: 45 },
  { studentId: 'ST001', dayOffset: 3, topicId: 'POL001', kind: 'revision', minutes: 30 },
  { studentId: 'ST001', dayOffset: 3, topicId: 'HIS002', kind: 'practice', minutes: 30 },
  { studentId: 'ST001', dayOffset: 4, topicId: 'ECO002', kind: 'concept', minutes: 45 },
  { studentId: 'ST001', dayOffset: 4, topicId: 'ECO002', kind: 'practice', minutes: 30 },
  { studentId: 'ST001', dayOffset: 5, topicId: 'POL001', kind: 'mock', minutes: 90 },
  { studentId: 'ST001', dayOffset: 6, topicId: 'POL002', kind: 'revision', minutes: 60 },
]
