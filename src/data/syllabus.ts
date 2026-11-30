import type { Topic } from '../types'

// ---------------------------------------------------------------------------
// UPSC CSE topic tree.
//
// `pyqWeight` is an INDICATIVE ordering weight used to decide what the planner
// surfaces first. It is NOT a published UPSC statistic and is not presented as
// one anywhere in the UI — it is a product heuristic. Replacing it with a real
// PYQ-frequency table computed from past papers is tracked in docs/PRD.md
// under "Known gaps".
// ---------------------------------------------------------------------------

export const TOPICS: Topic[] = [
  // GS1 — Heritage, History, Society, Geography
  { id: 'gs1.modern-history', paper: 'GS1', name: 'Modern Indian History', pyqWeight: 0.9 },
  { id: 'gs1.freedom-struggle', paper: 'GS1', name: 'Freedom Struggle', pyqWeight: 0.85 },
  { id: 'gs1.art-culture', paper: 'GS1', name: 'Indian Art & Culture', pyqWeight: 0.7 },
  { id: 'gs1.society', paper: 'GS1', name: 'Indian Society', pyqWeight: 0.6 },
  { id: 'gs1.physical-geo', paper: 'GS1', name: 'Physical Geography', pyqWeight: 0.8 },
  { id: 'gs1.indian-geo', paper: 'GS1', name: 'Geography of India', pyqWeight: 0.75 },

  // GS2 — Polity, Governance, IR
  { id: 'gs2.constitution', paper: 'GS2', name: 'Constitutional Framework', pyqWeight: 1.0 },
  { id: 'gs2.parliament', paper: 'GS2', name: 'Parliament & State Legislatures', pyqWeight: 0.9 },
  { id: 'gs2.judiciary', paper: 'GS2', name: 'Judiciary', pyqWeight: 0.8 },
  { id: 'gs2.federalism', paper: 'GS2', name: 'Federalism & Centre-State Relations', pyqWeight: 0.85 },
  { id: 'gs2.governance', paper: 'GS2', name: 'Governance & Transparency', pyqWeight: 0.7 },
  { id: 'gs2.ir', paper: 'GS2', name: 'International Relations', pyqWeight: 0.65 },

  // GS3 — Economy, Environment, S&T, Security
  { id: 'gs3.macro', paper: 'GS3', name: 'Indian Economy & Macro Policy', pyqWeight: 1.0 },
  { id: 'gs3.monetary', paper: 'GS3', name: 'Monetary Policy & Banking', pyqWeight: 0.9 },
  { id: 'gs3.agri', paper: 'GS3', name: 'Agriculture & Food Security', pyqWeight: 0.7 },
  { id: 'gs3.environment', paper: 'GS3', name: 'Environment & Ecology', pyqWeight: 0.95 },
  { id: 'gs3.scitech', paper: 'GS3', name: 'Science & Technology', pyqWeight: 0.75 },
  { id: 'gs3.security', paper: 'GS3', name: 'Internal Security', pyqWeight: 0.55 },

  // GS4 — Ethics
  { id: 'gs4.foundations', paper: 'GS4', name: 'Ethics: Foundational Concepts', pyqWeight: 0.8 },
  { id: 'gs4.probity', paper: 'GS4', name: 'Probity in Governance', pyqWeight: 0.85 },
  { id: 'gs4.case-studies', paper: 'GS4', name: 'Case Studies', pyqWeight: 1.0 },

  // CSAT
  { id: 'csat.comprehension', paper: 'CSAT', name: 'Reading Comprehension', pyqWeight: 0.9 },
  { id: 'csat.reasoning', paper: 'CSAT', name: 'Logical Reasoning', pyqWeight: 0.8 },
  { id: 'csat.quant', paper: 'CSAT', name: 'Quantitative Aptitude', pyqWeight: 0.7 },
]

export const TOPIC_BY_ID: Record<string, Topic> = Object.fromEntries(
  TOPICS.map((t) => [t.id, t]),
)

export const PAPER_LABEL: Record<string, string> = {
  GS1: 'GS Paper I',
  GS2: 'GS Paper II',
  GS3: 'GS Paper III',
  GS4: 'GS Paper IV — Ethics',
  CSAT: 'CSAT',
  CA: 'Current Affairs',
}
