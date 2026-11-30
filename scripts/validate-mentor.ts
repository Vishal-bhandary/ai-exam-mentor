import { classify, resolveTopics, respond, type Intent, type MentorContext } from '../src/lib/mentor'
import { TOPIC_BY_ID } from '../src/data/curriculum'

// ---------------------------------------------------------------------------
// Mentor routing.
//
// The orchestrator decides what a student gets: an explanation, a comparison,
// a practice set, or an honest refusal. Routing a comparison to the explainer
// answers half the question, and routing an unknown subject to the explainer
// produces a confident answer about something the knowledge base does not
// cover — which is the failure spec §15 exists to prevent.
//
// Neither is a type error and neither is visible until a student types that
// exact sentence. So it is tested.
//
// Run: npm run test:mentor
// ---------------------------------------------------------------------------

const CTX: MentorContext = {
  name: 'Ananya',
  level: 'standard',
  topicAccuracy: { POL002: { n: 4, acc: 0.25 }, POL001: { n: 6, acc: 0.72 }, ECO001: { n: 3, acc: 0.33 } },
  dueTopicIds: ['POL002', 'ECO001'],
  studiedTopicIds: ['POL001', 'GEO001'],
  weakSubjects: ['polity'],
}

interface Case { q: string; intent: Intent; topic?: string; grounded?: boolean }

const CASES: Case[] = [
  // explanation
  { q: 'Explain Fundamental Rights in simple language', intent: 'explain', topic: 'POL001' },
  { q: 'What is inflation?', intent: 'explain', topic: 'ECO001' },
  { q: 'Tell me about the mansabdari system', intent: 'explain', topic: 'HIS003' },
  { q: 'help me understand the monsoon', intent: 'explain', topic: 'GEO001' },
  { q: 'what are DPSPs', intent: 'explain', topic: 'POL002' },
  // comparison
  { q: 'Explain the difference between Fundamental Rights and DPSPs', intent: 'compare', topic: 'POL001' },
  { q: 'Lok Sabha vs Rajya Sabha', intent: 'compare', topic: 'POL003' },
  { q: 'I keep confusing monetary policy and fiscal policy', intent: 'compare', topic: 'ECO002' },
  // socratic — a "why" with a topic is an invitation to think
  { q: 'Why is judicial review important?', intent: 'socratic', topic: 'POL005' },
  { q: 'Why does the monsoon burst suddenly?', intent: 'socratic', topic: 'GEO001' },
  // practice
  { q: 'Test my understanding of the monsoon', intent: 'test', topic: 'GEO001' },
  { q: 'give me some questions on biodiversity', intent: 'test', topic: 'ENV001' },
  { q: 'quiz me', intent: 'test' },
  // performance — must read the record, never invent
  { q: 'Why am I getting Polity questions wrong?', intent: 'analyse' },
  { q: 'analyse my mistakes', intent: 'analyse' },
  { q: 'how am i doing', intent: 'analyse' },
  // notes, plan, motivation
  { q: 'Make revision notes on inflation', intent: 'notes', topic: 'ECO001' },
  { q: 'What should I study today?', intent: 'plan' },
  { q: "I haven't studied properly for three days", intent: 'motivate' },
  { q: 'I am falling behind and want to give up', intent: 'motivate' },
  // out of scope — must refuse rather than improvise
  { q: 'What is the capital of Brazil?', intent: 'unknown', grounded: false },
  { q: 'Explain quantum chromodynamics', intent: 'unknown', grounded: false },
  { q: 'Who won the cricket match yesterday?', intent: 'unknown', grounded: false },
]

let failures = 0
const fail = (m: string) => { console.error(`  ✗ ${m}`); failures++ }

console.log(`\n  ${'question'.padEnd(52)} ${'intent'.padEnd(10)} topic`)
console.log('  ' + '-'.repeat(78))

for (const c of CASES) {
  const got = classify(c.q)
  const topics = resolveTopics(c.q)
  const reply = respond(c.q, CTX)
  const topicName = reply.topicId ? TOPIC_BY_ID[reply.topicId]?.name ?? reply.topicId : '—'
  console.log(`  ${c.q.slice(0, 50).padEnd(52)} ${got.padEnd(10)} ${topicName}`)

  if (got !== c.intent) fail(`"${c.q}" → intent ${got}, expected ${c.intent}`)
  if (c.topic && topics[0]?.id !== c.topic) {
    fail(`"${c.q}" → topic ${topics[0]?.id ?? 'none'}, expected ${c.topic}`)
  }
  if (c.grounded === false && reply.grounded) {
    fail(`"${c.q}" → answered as grounded, but nothing in the knowledge base covers it`)
  }
  if (reply.blocks.length === 0) fail(`"${c.q}" → empty reply`)
  if (reply.grounded && reply.intent === 'explain' && !reply.blocks.some((b) => b.kind === 'sources')) {
    fail(`"${c.q}" → a grounded explanation with no sources block (spec §15 requires references)`)
  }
}

// Every grounded factual reply must cite something.
const factual: Intent[] = ['explain', 'compare', 'notes']
for (const c of CASES.filter((x) => factual.includes(x.intent))) {
  const r = respond(c.q, CTX)
  if (r.grounded && !r.blocks.some((b) => b.kind === 'sources')) {
    fail(`"${c.q}" → factual reply without sources`)
  }
}

// The context engine must actually use the record.
const analysed = respond('analyse my mistakes', CTX)
if (!JSON.stringify(analysed.blocks).includes('Directive Principles')) {
  fail('analyse: did not surface the weakest topic from the attempt record')
}
const empty = respond('analyse my mistakes', { ...CTX, topicAccuracy: {} })
if (!JSON.stringify(empty.blocks).toLowerCase().includes('no attempts')) {
  fail('analyse with no history: must say it has nothing rather than characterise a pattern')
}

console.log('')
if (failures > 0) {
  console.error(`  ${failures} routing failure(s)\n`)
  process.exit(1)
}
console.log(`  ${CASES.length} cases routed correctly\n`)
