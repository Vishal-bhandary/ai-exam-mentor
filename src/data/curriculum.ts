// ---------------------------------------------------------------------------
// Subjects and topics — the spec's §19 dataset.
//
// `difficulty` is from the spec. `weight` is an internal ordering prior used
// by the planner; it is never shown to a student as a statistic.
// ---------------------------------------------------------------------------

export type SubjectId =
  | 'polity' | 'history' | 'geography' | 'economy' | 'environment' | 'science' | 'current-affairs'

export interface Subject {
  id: SubjectId
  name: string
  short: string
  topicCount: number
}

export const SUBJECTS: Subject[] = [
  { id: 'polity', name: 'Indian Polity', short: 'Polity', topicCount: 42 },
  { id: 'history', name: 'History', short: 'History', topicCount: 36 },
  { id: 'geography', name: 'Geography', short: 'Geography', topicCount: 32 },
  { id: 'economy', name: 'Economy', short: 'Economy', topicCount: 28 },
  { id: 'environment', name: 'Environment', short: 'Environment', topicCount: 24 },
  { id: 'science', name: 'Science & Technology', short: 'Sci & Tech', topicCount: 20 },
  { id: 'current-affairs', name: 'Current Affairs', short: 'Current Affairs', topicCount: 30 },
]

export const SUBJECT_BY_ID: Record<string, Subject> = Object.fromEntries(SUBJECTS.map((s) => [s.id, s]))

export type Difficulty = 'Easy' | 'Medium' | 'Hard'

export interface Topic {
  id: string
  subject: SubjectId
  name: string
  difficulty: Difficulty
  /** Internal ordering prior. Not shown as a published statistic. */
  weight: number
  prerequisites: string[]
  objectives: string[]
}

export const TOPICS: Topic[] = [
  {
    id: 'POL001', subject: 'polity', name: 'Fundamental Rights', difficulty: 'Medium', weight: 1.0,
    prerequisites: ['Preamble and the idea of a constitution'],
    objectives: [
      'Group the six rights and the Articles that carry them',
      'Explain which rights are available to citizens only',
      'State how a right is enforced, and against whom',
    ],
  },
  {
    id: 'POL002', subject: 'polity', name: 'Directive Principles of State Policy', difficulty: 'Medium', weight: 0.95,
    prerequisites: ['Fundamental Rights'],
    objectives: [
      'Explain why the Principles are not enforceable in a court',
      'Place them against Fundamental Rights without treating them as opposites',
      'Name the Articles that carry the main directives',
    ],
  },
  {
    id: 'POL003', subject: 'polity', name: 'Parliament', difficulty: 'Hard', weight: 0.9,
    prerequisites: ['Fundamental Rights', 'Separation of powers'],
    objectives: [
      'Distinguish the two Houses by composition, term and power',
      'Trace an ordinary Bill and a Money Bill through the House',
      'Explain what the Rajya Sabha can and cannot do',
    ],
  },
  {
    id: 'POL004', subject: 'polity', name: 'The President', difficulty: 'Medium', weight: 0.75,
    prerequisites: ['Parliament'],
    objectives: [
      'Describe the election and the reason for its indirect form',
      'Separate the discretionary powers from the formal ones',
      'Explain the ordinance power and its limits',
    ],
  },
  {
    id: 'POL005', subject: 'polity', name: 'Judiciary', difficulty: 'Hard', weight: 0.85,
    prerequisites: ['Fundamental Rights', 'Parliament'],
    objectives: [
      'Explain judicial review and where it comes from',
      'State the basic structure doctrine and the case that made it',
      'Describe how judges are appointed and why it is contested',
    ],
  },
  {
    id: 'HIS001', subject: 'history', name: 'Revolt of 1857', difficulty: 'Medium', weight: 0.85,
    prerequisites: [],
    objectives: [
      'Separate the immediate trigger from the structural causes',
      'Explain why it failed despite its spread',
      'State what changed in 1858 as a consequence',
    ],
  },
  {
    id: 'HIS002', subject: 'history', name: 'Mauryan Empire', difficulty: 'Medium', weight: 0.7,
    prerequisites: [],
    objectives: [
      'Outline the administrative structure and its sources',
      'Explain Ashoka\'s Dhamma as policy rather than religion',
      'Weigh the Arthashastra as evidence',
    ],
  },
  {
    id: 'HIS003', subject: 'history', name: 'Mughal Administration', difficulty: 'Hard', weight: 0.65,
    prerequisites: ['Mauryan Empire'],
    objectives: [
      'Explain the mansabdari system and what it solved',
      'Describe the land revenue settlement under Akbar',
      'Assess continuity between Mughal and colonial revenue practice',
    ],
  },
  {
    id: 'HIS004', subject: 'history', name: 'Indian National Movement', difficulty: 'Hard', weight: 0.95,
    prerequisites: ['Revolt of 1857'],
    objectives: [
      'Trace the movement through its three broad phases',
      'Explain how the social base widened and where it did not',
      'Assess the relationship between mass movement and constitutional negotiation',
    ],
  },
  {
    id: 'GEO001', subject: 'geography', name: 'Indian Monsoon', difficulty: 'Medium', weight: 0.9,
    prerequisites: ['Atmospheric circulation'],
    objectives: [
      'Explain the mechanism beyond "land heats faster than sea"',
      'Describe the role of the jet streams and the Tibetan plateau',
      'State how El Niño and the Indian Ocean Dipole modulate it',
    ],
  },
  {
    id: 'GEO002', subject: 'geography', name: 'Plate Tectonics', difficulty: 'Hard', weight: 0.7,
    prerequisites: ['Interior of the earth'],
    objectives: [
      'Describe the three boundary types and what each produces',
      'Explain the evidence that established the theory',
      'Apply it to the Himalaya and to Indian seismic zones',
    ],
  },
  {
    id: 'GEO003', subject: 'geography', name: 'Indian Rivers', difficulty: 'Easy', weight: 0.6,
    prerequisites: [],
    objectives: [
      'Distinguish Himalayan from peninsular drainage and say why',
      'Name the major systems and their tributaries',
      'Explain why most peninsular rivers flow east',
    ],
  },
  {
    id: 'ECO001', subject: 'economy', name: 'Inflation', difficulty: 'Medium', weight: 0.95,
    prerequisites: [],
    objectives: [
      'Separate demand-pull from cost-push with an Indian example of each',
      'Explain the difference between CPI and WPI and which is targeted',
      'State who inflation redistributes from and to',
    ],
  },
  {
    id: 'ECO002', subject: 'economy', name: 'Monetary Policy', difficulty: 'Hard', weight: 0.9,
    prerequisites: ['Inflation'],
    objectives: [
      'Describe the Monetary Policy Committee and how it votes',
      'Explain the repo rate and the transmission mechanism',
      'State the inflation target and the tolerance band',
    ],
  },
  {
    id: 'ECO003', subject: 'economy', name: 'Fiscal Policy', difficulty: 'Medium', weight: 0.8,
    prerequisites: ['Inflation'],
    objectives: [
      'Define fiscal, revenue and primary deficit without confusing them',
      'Explain what the FRBM framework requires',
      'Distinguish capital from revenue expenditure and say why it matters',
    ],
  },
  {
    id: 'ECO004', subject: 'economy', name: 'GDP and GVA', difficulty: 'Medium', weight: 0.75,
    prerequisites: [],
    objectives: [
      'State the relationship between GVA and GDP',
      'Explain nominal against real, and the deflator',
      'Say what GDP omits and why that matters for policy',
    ],
  },
  {
    id: 'ENV001', subject: 'environment', name: 'Biodiversity', difficulty: 'Medium', weight: 0.85,
    prerequisites: ['Ecosystems'],
    objectives: [
      'Distinguish genetic, species and ecosystem diversity',
      'Explain hotspots and name those in India',
      'Describe the main conventions and what each governs',
    ],
  },
  {
    id: 'ENV002', subject: 'environment', name: 'Ecosystems', difficulty: 'Easy', weight: 0.7,
    prerequisites: [],
    objectives: [
      'Describe energy flow and the ten per cent rule',
      'Distinguish food chain from food web',
      'Explain ecological succession',
    ],
  },
  {
    id: 'ENV003', subject: 'environment', name: 'Climate Change', difficulty: 'Hard', weight: 0.9,
    prerequisites: ['Ecosystems', 'Biodiversity'],
    objectives: [
      'Separate the greenhouse effect from enhanced warming',
      'Describe the architecture from UNFCCC to Paris',
      'State India\'s commitments precisely',
    ],
  },
  {
    id: 'SCI001', subject: 'science', name: 'Biotechnology', difficulty: 'Medium', weight: 0.7,
    prerequisites: [],
    objectives: [
      'Explain recombinant DNA in one paragraph',
      'Describe CRISPR-Cas9 and where it came from',
      'State the Indian regulatory architecture for GM crops',
    ],
  },
]

export const TOPIC_BY_ID: Record<string, Topic> = Object.fromEntries(TOPICS.map((t) => [t.id, t]))

export function topicsBySubject(subject: SubjectId): Topic[] {
  return TOPICS.filter((t) => t.subject === subject)
}
