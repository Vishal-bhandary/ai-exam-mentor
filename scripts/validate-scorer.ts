import { MAINS } from '../src/data/mains'
import { scoreOffline } from '../src/lib/evaluator'

// ---------------------------------------------------------------------------
// Calibration check for the offline rubric scorer.
//
// A scorer that returns 0 for everything is "safe" and useless; one that
// returns 70% for everything is worse. This asserts the scorer separates three
// bands we can construct with certainty:
//
//   GOLD      the model answer for the question         -> content >= 70%
//   OFF_TOPIC the model answer for a DIFFERENT question -> content <= 20%
//   PADDED    the question restated plus filler         -> content <= 25%
//
// CONTENT vs TOTAL. Criteria with no `expectedConcepts` (structure, judgement)
// are scored on paragraphing, conclusion and word discipline, which are by
// design topic-independent: a well-built answer to the wrong question still
// earns them. Measuring the off-topic band against the TOTAL therefore
// measures the structure floor, not the scorer. The bands below are asserted
// against content criteria only, and the structure floor is reported
// separately so it stays visible rather than hidden inside a headline number.
//
// Run: npm run test:scorer
// ---------------------------------------------------------------------------

interface Band { content: number; total: number }

function score(answer: string, qIndex: number): Band {
  const q = MAINS[qIndex]!
  const r = scoreOffline(answer, q)
  const contentIds = new Set(q.rubric.filter((c) => c.expectedConcepts.length > 0).map((c) => c.id))
  const content = r.criteria.filter((c) => contentIds.has(c.criterionId))
  const cAwarded = content.reduce((a, c) => a + c.awarded, 0)
  const cMax = content.reduce((a, c) => a + c.max, 0)
  return {
    content: cMax === 0 ? 0 : cAwarded / cMax,
    total: r.totalAwarded / r.totalMax,
  }
}

interface Row { id: string; paper: string; gold: Band; off: Band; pad: Band; floor: number }

const rows: Row[] = []
let failures = 0
const fail = (m: string) => { console.error(`  FAIL  ${m}`); failures++ }

for (let i = 0; i < MAINS.length; i++) {
  const q = MAINS[i]!
  const other = MAINS[(i + 1) % MAINS.length]!

  const gold = score(q.modelAnswer, i)
  const off = score(other.modelAnswer, i)
  const pad = score(
    `${q.text}\n\n${q.text}\n\nThis is an important issue in India today. It has many dimensions and needs careful consideration from all sides. The government should take steps to address it. In conclusion, a balanced approach is required.`,
    i,
  )
  const structureMax = q.rubric.filter((c) => c.expectedConcepts.length === 0).reduce((a, c) => a + c.weight, 0)
  const floor = structureMax / q.rubric.reduce((a, c) => a + c.weight, 0)

  rows.push({ id: q.id, paper: q.paper, gold, off, pad, floor })

  if (gold.content < 0.7) fail(`${q.id}: gold content ${(gold.content * 100).toFixed(0)}%, expected >= 70%`)
  if (off.content > 0.2) fail(`${q.id}: off-topic content ${(off.content * 100).toFixed(0)}%, expected <= 20%`)
  if (pad.content > 0.25) fail(`${q.id}: padded content ${(pad.content * 100).toFixed(0)}%, expected <= 25%`)
}

const avg = (f: (r: Row) => number) => rows.reduce((a, r) => a + f(r), 0) / rows.length
const p = (n: number, w = 4) => `${(n * 100).toFixed(0).padStart(w)}%`

console.log('\n  CONTENT CRITERIA ONLY (concept coverage)            TOTAL (incl. structure)')
console.log('  question       paper    gold   off-topic  padded      gold  structure floor')
console.log('  ' + '-'.repeat(76))
for (const r of rows) {
  console.log(
    `  ${r.id.padEnd(14)} ${r.paper.padEnd(6)} ${p(r.gold.content)} ${p(r.off.content, 10)} ${p(r.pad.content, 7)}` +
    `   ${p(r.gold.total, 8)} ${p(r.floor, 11)}`,
  )
}
console.log('  ' + '-'.repeat(76))
console.log(
  `  ${'MEAN'.padEnd(21)} ${p(avg((r) => r.gold.content))} ${p(avg((r) => r.off.content), 10)} ${p(avg((r) => r.pad.content), 7)}` +
  `   ${p(avg((r) => r.gold.total), 8)} ${p(avg((r) => r.floor), 11)}`,
)
console.log(
  `\n  Content separation (gold - off-topic): ${((avg((r) => r.gold.content) - avg((r) => r.off.content)) * 100).toFixed(0)} points`,
)
console.log(
  `  Structure floor means an off-topic answer still scores ~${(avg((r) => r.floor) * 100).toFixed(0)}% of TOTAL.`,
)
console.log('  That floor is a property of the rubric, not a scorer defect — but it is the')
console.log('  reason the UI must never present the total alone as "how good your answer is".\n')

if (failures > 0) {
  console.error(`${failures} calibration assertion(s) failed.\n`)
  process.exit(1)
}
console.log('  All calibration bands hold.\n')
