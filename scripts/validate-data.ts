import { ENTRIES, ENTRY_BY_TOPIC } from '../src/data/knowledge'
import { SUBJECTS, TOPICS, TOPIC_BY_ID } from '../src/data/curriculum'
import { QUESTIONS } from '../src/data/questions'
import { PERSONAS, SEED_ACTIVITY, SEED_ATTEMPTS, SEED_PLAN, SEED_RECOMMENDATIONS } from '../src/data/personas'

// ---------------------------------------------------------------------------
// Data integrity.
//
// The mentor retrieves from this data at runtime. A topic with no knowledge
// entry produces a mentor that says "I don't have anything on that", and a
// question pointing at a topic that does not exist produces a practice set
// that cannot be scored by topic. Neither fails the type checker and neither
// is visible until someone opens that exact screen.
//
// Run: npm run test:data
// ---------------------------------------------------------------------------

const errors: string[] = []
const warnings: string[] = []
const fail = (m: string) => errors.push(m)
const warn = (m: string) => warnings.push(m)

// --- every topic belongs to a declared subject
for (const t of TOPICS) {
  if (!SUBJECTS.some((s) => s.id === t.subject)) fail(`${t.id}: unknown subject "${t.subject}"`)
  if (t.objectives.length < 2) warn(`${t.id}: only ${t.objectives.length} learning objective(s)`)
}

// --- every topic has a knowledge entry at all three levels
for (const t of TOPICS) {
  const e = ENTRY_BY_TOPIC[t.id]
  if (!e) {
    fail(`${t.id} (${t.name}): no knowledge entry — the mentor cannot teach this topic`)
    continue
  }
  for (const level of ['beginner', 'standard', 'advanced'] as const) {
    const words = e[level].trim().split(/\s+/).length
    if (words < 40) fail(`${t.id}.${level}: only ${words} words`)
  }
  if (e.groups.length === 0) fail(`${t.id}: no key groups, so the mentor has nothing structured to show`)
  if (e.sources.length === 0) fail(`${t.id}: no sources — §15 requires a reference for factual explanation`)
  if (e.socratic.length < 2) warn(`${t.id}: fewer than two Socratic openers`)
  // Beginner should be the most approachable, advanced the densest.
  if (e.beginner.length > e.advanced.length * 1.4) {
    warn(`${t.id}: the beginner explanation is longer than the advanced one`)
  }
}

// --- confusions must point at real topics, and should be reciprocal
for (const e of ENTRIES) {
  for (const c of e.confusions) {
    if (!TOPIC_BY_ID[c.withTopicId]) fail(`${e.topicId}: confusion points at unknown topic ${c.withTopicId}`)
  }
}

// --- questions
const byTopic: Record<string, number> = {}
for (const q of QUESTIONS) {
  if (!TOPIC_BY_ID[q.topicId]) fail(`${q.id}: unknown topic ${q.topicId}`)
  byTopic[q.topicId] = (byTopic[q.topicId] ?? 0) + 1
  if (q.options.length !== 4) fail(`${q.id}: ${q.options.length} options`)
  if (q.distractors[q.answer] !== '') {
    fail(`${q.id}: the correct option carries a distractor rationale, which would be shown as a reason it was wrong`)
  }
  const wrongWithoutReason = q.distractors.filter((d, i) => i !== q.answer && d.trim() === '').length
  if (wrongWithoutReason > 1) {
    warn(`${q.id}: ${wrongWithoutReason} wrong options have no rationale`)
  }
  if (q.explanation.trim().split(/\s+/).length < 15) warn(`${q.id}: explanation is very short`)
  // §15 and §20: nothing here has been verified against a real paper.
  if (q.source === 'pyq-verified') {
    fail(`${q.id}: marked pyq-verified, but no question in this repository has been verified against a real paper`)
  }
}
for (const t of TOPICS) {
  if (!byTopic[t.id]) fail(`${t.id} (${t.name}): no practice questions — the topic cannot be practised`)
  else if (byTopic[t.id]! < 2) warn(`${t.id}: only ${byTopic[t.id]} question`)
}

// --- seed data references
const personaIds = new Set(PERSONAS.map((p) => p.id))
const questionIds = new Set(QUESTIONS.map((q) => q.id))
for (const a of SEED_ATTEMPTS) {
  if (!personaIds.has(a.studentId)) fail(`${a.id}: unknown student ${a.studentId}`)
  if (!questionIds.has(a.questionId)) fail(`${a.id}: unknown question ${a.questionId}`)
}
for (const a of SEED_ACTIVITY) {
  if (!personaIds.has(a.studentId)) fail(`activity: unknown student ${a.studentId}`)
  if (!TOPIC_BY_ID[a.topicId]) fail(`activity: unknown topic ${a.topicId}`)
}
for (const r of SEED_RECOMMENDATIONS) {
  if (!personaIds.has(r.studentId)) fail(`${r.id}: unknown student ${r.studentId}`)
  if (r.topicId && !TOPIC_BY_ID[r.topicId]) fail(`${r.id}: unknown topic ${r.topicId}`)
}
for (const t of SEED_PLAN) {
  if (!personaIds.has(t.studentId)) fail(`plan: unknown student ${t.studentId}`)
  if (!TOPIC_BY_ID[t.topicId]) fail(`plan: unknown topic ${t.topicId}`)
}
// Every persona the demo can load needs enough seeded behaviour to show
// something that is not an empty state.
for (const p of PERSONAS.filter((x) => x.featured)) {
  const n = SEED_ATTEMPTS.filter((a) => a.studentId === p.id).length
  if (n < 3) fail(`${p.id} (${p.name}) is a featured persona with only ${n} attempt(s)`)
  if (!SEED_ACTIVITY.some((a) => a.studentId === p.id)) fail(`${p.id}: featured persona with no study activity`)
  if (!SEED_RECOMMENDATIONS.some((r) => r.studentId === p.id)) fail(`${p.id}: featured persona with no recommendation`)
}

// --- report
const pad = (s: string, n: number) => s.padEnd(n)
console.log(`\n  ${pad('subjects', 22)} ${SUBJECTS.length}`)
console.log(`  ${pad('topics', 22)} ${TOPICS.length}`)
console.log(`  ${pad('knowledge entries', 22)} ${ENTRIES.length}`)
console.log(`  ${pad('practice questions', 22)} ${QUESTIONS.length}`)
console.log(`  ${pad('demo personas', 22)} ${PERSONAS.length} (${PERSONAS.filter((p) => p.featured).length} featured)`)
console.log(`  ${pad('seeded attempts', 22)} ${SEED_ATTEMPTS.length}`)

const thin = TOPICS.filter((t) => (byTopic[t.id] ?? 0) < 3).map((t) => `${t.id}:${byTopic[t.id] ?? 0}`)
if (thin.length) console.log(`\n  topics with fewer than 3 questions: ${thin.join('  ')}`)

if (warnings.length) {
  console.log(`\n  ${warnings.length} warning(s):`)
  for (const w of warnings) console.log(`    · ${w}`)
}
if (errors.length) {
  console.error(`\n  ${errors.length} ERROR(S):`)
  for (const e of errors) console.error(`    ✗ ${e}`)
  console.error('')
  process.exit(1)
}
console.log('\n  data is consistent\n')
