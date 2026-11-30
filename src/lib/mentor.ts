import { ENTRY_BY_TOPIC, type Entry, type KeyGroup, type Level, type Source } from '../data/knowledge'
import { SUBJECTS, TOPICS, TOPIC_BY_ID, type Topic } from '../data/curriculum'
import { QUESTION_BY_ID, questionsForTopic } from '../data/questions'

// ---------------------------------------------------------------------------
// The mentor orchestrator (spec §14, Components 3 to 5).
//
// This is deliberately NOT a chat box wired to a model. It is the pipeline the
// spec describes:
//
//     question → classify intent → resolve topic → retrieve from the
//     knowledge base → compose a grounded reply → attach next actions
//
// Every factual block it emits comes from `data/knowledge.ts` and carries the
// sources of the entry it came from. The mentor cannot state a constitutional
// article that is not in the knowledge base, because it has no generative step
// — which is exactly the property spec §15 asks for.
//
// The cost is that it answers only what the knowledge base covers. When it
// cannot ground an answer it says so and offers what it does hold, rather than
// improvising. That is the right failure for an exam product: a confident
// wrong answer is worse than an admitted gap.
//
// With VITE_AI_ENDPOINT configured, `composeLivePrompt` hands the same
// retrieved context to Claude through the Worker in /server, which is the
// retrieval-augmented form. The retrieval stays here either way.
// ---------------------------------------------------------------------------

export type Intent =
  | 'explain' | 'compare' | 'test' | 'analyse' | 'notes'
  | 'plan' | 'motivate' | 'socratic' | 'unknown'

export type Block =
  | { kind: 'text'; text: string }
  | { kind: 'groups'; groups: KeyGroup[] }
  | { kind: 'compare'; left: string; right: string; rows: Array<[string, string]> }
  | { kind: 'list'; title: string; items: string[] }
  | { kind: 'questions'; questionIds: string[]; note: string }
  | { kind: 'caution'; text: string }
  | { kind: 'sources'; sources: Source[] }

export interface Action {
  label: string
  /** What the product should do, interpreted by the Mentor screen. */
  kind: 'practice' | 'explain-level' | 'save-note' | 'schedule-revision' | 'open-topic' | 'ask'
  topicId?: string
  level?: Level
  payload?: string
}

export interface MentorReply {
  intent: Intent
  topicId?: string
  blocks: Block[]
  actions: Action[]
  /** What the orchestrator looked at. Shown in the trace panel. */
  retrieved: string[]
  grounded: boolean
}

export interface MentorContext {
  name: string
  level: Level
  /** topicId → accuracy over recent attempts, plus count. */
  topicAccuracy: Record<string, { n: number; acc: number }>
  dueTopicIds: string[]
  studiedTopicIds: string[]
  weakSubjects: string[]
}

// --- topic resolution ------------------------------------------------------

/** Surface forms a student actually types, mapped to topic ids. */
const ALIASES: Record<string, string> = {
  'fundamental rights': 'POL001', 'fr': 'POL001', 'part iii': 'POL001', 'article 14': 'POL001',
  'article 21': 'POL001', 'right to equality': 'POL001', 'writs': 'POL005', 'article 32': 'POL005',
  'dpsp': 'POL002', 'directive principles': 'POL002', 'part iv': 'POL002',
  'parliament': 'POL003', 'lok sabha': 'POL003', 'rajya sabha': 'POL003', 'money bill': 'POL003',
  'president': 'POL004', 'ordinance': 'POL004', 'veto': 'POL004',
  'judiciary': 'POL005', 'judicial review': 'POL005', 'basic structure': 'POL005',
  'supreme court': 'POL005', 'collegium': 'POL005',
  'revolt of 1857': 'HIS001', '1857': 'HIS001', 'sepoy mutiny': 'HIS001', 'first war of independence': 'HIS001',
  'mauryan': 'HIS002', 'maurya': 'HIS002', 'ashoka': 'HIS002', 'chandragupta': 'HIS002',
  'mughal': 'HIS003', 'mansabdari': 'HIS003', 'akbar': 'HIS003', 'jagir': 'HIS003',
  'national movement': 'HIS004', 'freedom struggle': 'HIS004', 'gandhi': 'HIS004',
  'civil disobedience': 'HIS004', 'non-cooperation': 'HIS004', 'quit india': 'HIS004',
  'monsoon': 'GEO001', 'rainfall': 'GEO001', 'el nino': 'GEO001', 'el niño': 'GEO001',
  'plate tectonics': 'GEO002', 'earthquake': 'GEO002', 'himalaya': 'GEO002', 'continental drift': 'GEO002',
  'rivers': 'GEO003', 'drainage': 'GEO003', 'ganga': 'GEO003', 'narmada': 'GEO003',
  'inflation': 'ECO001', 'cpi': 'ECO001', 'wpi': 'ECO001', 'prices': 'ECO001',
  'monetary policy': 'ECO002', 'repo': 'ECO002', 'rbi': 'ECO002', 'mpc': 'ECO002', 'interest rate': 'ECO002',
  'fiscal policy': 'ECO003', 'fiscal deficit': 'ECO003', 'budget': 'ECO003', 'frbm': 'ECO003',
  'gdp': 'ECO004', 'gva': 'ECO004', 'national income': 'ECO004', 'deflator': 'ECO004',
  'biodiversity': 'ENV001', 'hotspot': 'ENV001', 'wildlife': 'ENV001', 'cites': 'ENV001',
  'ecosystem': 'ENV002', 'food chain': 'ENV002', 'trophic': 'ENV002', 'succession': 'ENV002',
  'climate change': 'ENV003', 'global warming': 'ENV003', 'paris agreement': 'ENV003',
  'net zero': 'ENV003', 'greenhouse': 'ENV003',
  'biotechnology': 'SCI001', 'crispr': 'SCI001', 'gm crop': 'SCI001', 'genetic engineering': 'SCI001',
}

function norm(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim()
}

/** All topics mentioned, in order of appearance. */
export function resolveTopics(text: string): Topic[] {
  const n = norm(text)
  const hits: Array<{ topic: Topic; at: number }> = []
  const seen = new Set<string>()

  const add = (id: string, at: number) => {
    const t = TOPIC_BY_ID[id]
    if (t && !seen.has(id)) {
      seen.add(id)
      hits.push({ topic: t, at })
    }
  }

  // Longest aliases first, so "fundamental rights" beats "rights".
  for (const alias of Object.keys(ALIASES).sort((a, b) => b.length - a.length)) {
    const at = n.indexOf(alias)
    if (at !== -1) add(ALIASES[alias]!, at)
  }
  for (const t of TOPICS) {
    const at = n.indexOf(norm(t.name))
    if (at !== -1) add(t.id, at)
  }
  return hits.sort((a, b) => a.at - b.at).map((h) => h.topic)
}

// --- intent classification -------------------------------------------------

// NOTE ON PATTERNS. These are matched against `norm()` output, which strips
// apostrophes to spaces — so "haven't" arrives as "haven t". Writing /haven'?t/
// here looks right and can never match. Every contraction below is written in
// its post-normalisation form, and the routing test covers each one.
const RULES: Array<{ intent: Intent; patterns: RegExp[] }> = [
  { intent: 'compare', patterns: [/\bdifference between\b/, /\bcompare\b/, /\bversus\b/, /\bvs\b/, /\bdistinguish\b/, /\bconfus(e|ing|ed)\b/] },
  { intent: 'test', patterns: [/\btest me\b/, /\btest my\b/, /\bquiz\b/, /\bpractice\b/, /\bpractise\b/, /\bcheck my understanding\b/, /\b(give|set|ask) me\b.*\bquestions?\b/, /\bquestions? (on|about)\b/] },
  { intent: 'analyse', patterns: [/\bmy mistakes?\b/, /\bwhy am i\b/, /\bgetting.*wrong\b/, /\banalys[ei] my\b/, /\banalyz[ei] my\b/, /\bmy (weak|performance|accuracy|progress)\b/, /\bhow am i doing\b/] },
  { intent: 'notes', patterns: [/\brevision notes?\b/, /\bsummar(y|ise|ize)\b/, /\bmake notes?\b/, /\bshort notes?\b/] },
  { intent: 'plan', patterns: [/\bstudy plan\b/, /\bwhat should i (study|do)\b/, /\bplan (for )?(today|tomorrow|this week)\b/, /\bschedule\b/] },
  { intent: 'motivate', patterns: [/\bhaven? t studied\b/, /\bhavent studied\b/, /\bnot studied\b/, /\bgiving up\b/, /\bgive up\b/, /\bdemotivat/, /\bfalling behind\b/, /\bmissed .*(days?|week)\b/, /\bcan ?t focus\b/, /\bburn(ed|t) out\b/] },
  { intent: 'explain', patterns: [/\bexplain\b/, /\bwhat (is|are)\b/, /\btell me about\b/, /\bhelp me understand\b/, /\bteach me\b/, /\bmeaning of\b/] },
]

/** Intents that are meaningless without a topic the knowledge base holds. */
const NEEDS_TOPIC = new Set<Intent>(['explain', 'compare', 'notes', 'socratic'])

export function classify(text: string): Intent {
  const n = norm(text)
  const hasTopic = resolveTopics(text).length > 0

  // A "why" question about a topic we hold is an invitation to think, not a
  // request for a paragraph — spec §6B.
  if (/^why\b/.test(n) && !/why am i\b/.test(n) && hasTopic) return 'socratic'

  for (const r of RULES) {
    if (r.patterns.some((p) => p.test(n))) {
      // "Explain quantum chromodynamics" matches the explain pattern and is
      // still something this product cannot answer. An intent that needs a
      // topic, with no topic the knowledge base holds, is unknown — and the
      // mentor then says so rather than producing a confident paragraph.
      if (NEEDS_TOPIC.has(r.intent) && !hasTopic) return 'unknown'
      return r.intent
    }
  }
  return hasTopic ? 'explain' : 'unknown'
}

// --- composition -----------------------------------------------------------

function levelText(e: Entry, level: Level): string {
  return level === 'beginner' ? e.beginner : level === 'advanced' ? e.advanced : e.standard
}

function practiceBlock(topicId: string, n = 3): Block | null {
  const qs = questionsForTopic(topicId).slice(0, n)
  if (qs.length === 0) return null
  return {
    kind: 'questions',
    questionIds: qs.map((q) => q.id),
    note: 'Authored for this product and not verified against a past paper.',
  }
}

function levelActions(topicId: string, current: Level): Action[] {
  const all: Level[] = ['beginner', 'standard', 'advanced']
  const label: Record<Level, string> = {
    beginner: 'Explain it more simply',
    standard: 'Give me the standard version',
    advanced: 'Go deeper',
  }
  return all.filter((l) => l !== current).map((l) => ({ label: label[l], kind: 'explain-level' as const, topicId, level: l }))
}

function explain(topic: Topic, entry: Entry, level: Level, ctx: MentorContext): MentorReply {
  const blocks: Block[] = [
    { kind: 'text', text: levelText(entry, level) },
    { kind: 'groups', groups: entry.groups },
  ]

  // Context engine (spec §14, Component 3): if this learner has got this topic
  // wrong before, say so, because that is the whole point of a mentor that
  // remembers.
  const acc = ctx.topicAccuracy[topic.id]
  if (acc && acc.n >= 2 && acc.acc < 0.6) {
    blocks.push({
      kind: 'text',
      text: `You have attempted ${acc.n} questions on this and got ${Math.round(acc.acc * 100)}% right, so this is one to slow down on rather than skim.`,
    })
  }
  const confusion = entry.confusions[0]
  if (confusion) {
    const other = TOPIC_BY_ID[confusion.withTopicId]
    if (other) {
      blocks.push({ kind: 'list', title: `Where this gets confused with ${other.name}`, items: [confusion.note] })
    }
  }
  if (entry.caution) blocks.push({ kind: 'caution', text: entry.caution })
  blocks.push({ kind: 'sources', sources: entry.sources })

  const actions: Action[] = [
    ...levelActions(topic.id, level),
    { label: 'Test my understanding', kind: 'practice', topicId: topic.id },
    { label: 'Save as a revision note', kind: 'save-note', topicId: topic.id },
    { label: 'Schedule this for revision', kind: 'schedule-revision', topicId: topic.id },
  ]
  if (confusion && TOPIC_BY_ID[confusion.withTopicId]) {
    actions.splice(2, 0, {
      label: `Compare with ${TOPIC_BY_ID[confusion.withTopicId]!.name}`,
      kind: 'ask',
      payload: `What is the difference between ${topic.name} and ${TOPIC_BY_ID[confusion.withTopicId]!.name}?`,
    })
  }

  return {
    intent: 'explain', topicId: topic.id, blocks, actions, grounded: true,
    retrieved: [`knowledge: ${topic.id} (${level})`, `sources: ${entry.sources.length}`],
  }
}

function compare(a: Topic, b: Topic): MentorReply {
  const ea = ENTRY_BY_TOPIC[a.id]
  const eb = ENTRY_BY_TOPIC[b.id]
  if (!ea || !eb) return ungrounded(`${a.name} and ${b.name}`)

  // The confusion note is the whole value here. It is written on the entry
  // precisely because this pair gets mixed up, so if one exists it leads.
  const note =
    ea.confusions.find((c) => c.withTopicId === b.id)?.note ??
    eb.confusions.find((c) => c.withTopicId === a.id)?.note

  const rows: Array<[string, string]> = [[ea.gist, eb.gist]]
  const maxGroups = Math.min(ea.groups.length, eb.groups.length, 3)
  for (let i = 0; i < maxGroups; i++) {
    rows.push([ea.groups[i]!.heading, eb.groups[i]!.heading])
  }

  const blocks: Block[] = []
  if (note) blocks.push({ kind: 'text', text: note })
  blocks.push({ kind: 'compare', left: a.name, right: b.name, rows })
  blocks.push({ kind: 'groups', groups: [ea.groups[0]!, eb.groups[0]!].filter(Boolean) })
  blocks.push({ kind: 'sources', sources: [...ea.sources, ...eb.sources].slice(0, 4) })

  return {
    intent: 'compare',
    topicId: a.id,
    blocks,
    actions: [
      { label: 'Test me on both', kind: 'practice', topicId: a.id },
      { label: `Explain ${a.name} fully`, kind: 'ask', payload: `Explain ${a.name}` },
      { label: `Explain ${b.name} fully`, kind: 'ask', payload: `Explain ${b.name}` },
      { label: 'Save as a revision note', kind: 'save-note', topicId: a.id },
    ],
    grounded: true,
    retrieved: [`knowledge: ${a.id}`, `knowledge: ${b.id}`, note ? 'confusion note on file' : 'no confusion note on file'],
  }
}

/**
 * `subject` is a noun phrase, never the learner's raw sentence. Echoing the
 * question back produces "I do not have verified material on What is the
 * capital of Brazil?, so..." — grammatically broken and faintly sarcastic,
 * which is the last tone a refusal should carry.
 */
function ungrounded(subject?: string): MentorReply {
  const examples = TOPICS.slice(0, 6).map((t) => t.name)
  const what = subject ? `on ${subject}` : 'on that'
  return {
    intent: 'unknown',
    blocks: [
      {
        kind: 'text',
        text: `I do not have verified material ${what}, so I am not going to improvise an answer. On constitutional articles, dates and figures a confident guess is worse than an admitted gap.`,
      },
      { kind: 'list', title: 'What I do hold, across 20 topics', items: examples },
    ],
    actions: TOPICS.slice(0, 4).map((t) => ({ label: t.name, kind: 'ask' as const, payload: `Explain ${t.name}` })),
    grounded: false,
    retrieved: ['no matching topic in the knowledge base'],
  }
}

// --- the orchestrator ------------------------------------------------------

export function respond(text: string, ctx: MentorContext, levelOverride?: Level): MentorReply {
  const intent = classify(text)
  const topics = resolveTopics(text)
  const level = levelOverride ?? ctx.level
  const topic = topics[0]
  const entry = topic ? ENTRY_BY_TOPIC[topic.id] : undefined

  switch (intent) {
    case 'compare': {
      if (topics.length >= 2) return compare(topics[0]!, topics[1]!)
      if (topic && entry) {
        const c = entry.confusions[0]
        const other = c ? TOPIC_BY_ID[c.withTopicId] : undefined
        if (other) return compare(topic, other)
        return explain(topic, entry, level, ctx)
      }
      return ungrounded('that comparison')
    }

    case 'socratic': {
      if (!topic || !entry) return ungrounded()
      const opener = entry.socratic[0] ?? 'What do you already think the answer is?'
      return {
        intent: 'socratic', topicId: topic.id, grounded: true,
        blocks: [
          { kind: 'text', text: `Before I answer that, I want to know where you are starting from. ${opener}` },
          { kind: 'text', text: 'Answer in a line or two and I will build on it. If you would rather just have the explanation, say so.' },
        ],
        actions: [
          { label: 'Just explain it', kind: 'ask', payload: `Explain ${topic.name}` },
          { label: 'Give me a second question', kind: 'ask', payload: entry.socratic[1] ?? `Explain ${topic.name}` },
        ],
        retrieved: [`knowledge: ${topic.id} (socratic openers)`],
      }
    }

    case 'test': {
      if (!topic) {
        const weakest = Object.entries(ctx.topicAccuracy)
          .filter(([, v]) => v.n >= 2)
          .sort((a, b) => a[1].acc - b[1].acc)[0]
        const pick = weakest ? TOPIC_BY_ID[weakest[0]] : TOPICS[0]
        if (!pick) return ungrounded()
        const qb = practiceBlock(pick.id, 5)
        return {
          intent: 'test', topicId: pick.id, grounded: true,
          blocks: [
            { kind: 'text', text: weakest ? `Your weakest topic on the record is ${pick.name}, at ${Math.round(weakest[1].acc * 100)}% over ${weakest[1].n} attempts. Starting there.` : `Starting with ${pick.name}.` },
            ...(qb ? [qb] : []),
          ],
          actions: [{ label: 'Start the set', kind: 'practice', topicId: pick.id }],
          retrieved: [`attempt history`, `questions: ${pick.id}`],
        }
      }
      const qb = practiceBlock(topic.id, 5)
      return {
        intent: 'test', topicId: topic.id, grounded: true,
        blocks: [{ kind: 'text', text: `Five questions on ${topic.name}. I will explain every wrong answer, including why the option you picked was tempting.` }, ...(qb ? [qb] : [])],
        actions: [
          { label: 'Start the set', kind: 'practice', topicId: topic.id },
          { label: `Explain ${topic.name} first`, kind: 'ask', payload: `Explain ${topic.name}` },
        ],
        retrieved: [`questions: ${topic.id}`],
      }
    }

    case 'analyse': {
      const ranked = Object.entries(ctx.topicAccuracy)
        .filter(([, v]) => v.n >= 1)
        .sort((a, b) => a[1].acc - b[1].acc)
      if (ranked.length === 0) {
        return {
          intent: 'analyse', grounded: true,
          blocks: [{ kind: 'text', text: 'I have no attempts on record for you yet, so anything I said about your mistakes would be invented. Attempt a set and ask me again — I will have something real to work with.' }],
          actions: [{ label: 'Start a practice set', kind: 'practice' }],
          retrieved: ['attempt history: empty'],
        }
      }
      const worst = ranked.slice(0, 3)
      return {
        intent: 'analyse', grounded: true,
        blocks: [
          { kind: 'text', text: `Across ${Object.values(ctx.topicAccuracy).reduce((a, v) => a + v.n, 0)} attempts on record, these are where you are losing marks.` },
          {
            kind: 'list',
            title: 'Weakest on the record',
            items: worst.map(([id, v]) => `${TOPIC_BY_ID[id]?.name ?? id} — ${Math.round(v.acc * 100)}% over ${v.n} attempt${v.n === 1 ? '' : 's'}`),
          },
          { kind: 'text', text: 'Everything above is computed from your own attempts. I am not going to characterise a pattern I cannot see in the data.' },
        ],
        actions: [
          ...(worst[0] ? [{ label: `Revise ${TOPIC_BY_ID[worst[0][0]]?.name ?? ''}`, kind: 'ask' as const, payload: `Explain ${TOPIC_BY_ID[worst[0][0]]?.name}` }] : []),
          ...(worst[0] ? [{ label: 'Practise the weakest', kind: 'practice' as const, topicId: worst[0][0] }] : []),
        ],
        retrieved: [`attempt history: ${ranked.length} topics`],
      }
    }

    case 'notes': {
      if (!topic || !entry) return ungrounded()
      return {
        intent: 'notes', topicId: topic.id, grounded: true,
        blocks: [
          { kind: 'text', text: `${topic.name}, condensed. ${entry.gist}` },
          { kind: 'groups', groups: entry.groups },
          { kind: 'sources', sources: entry.sources },
        ],
        actions: [
          { label: 'Save to my library', kind: 'save-note', topicId: topic.id },
          { label: 'Schedule for revision', kind: 'schedule-revision', topicId: topic.id },
          { label: 'Test me on it', kind: 'practice', topicId: topic.id },
        ],
        retrieved: [`knowledge: ${topic.id} (groups)`],
      }
    }

    case 'plan': {
      const due = ctx.dueTopicIds.map((id) => TOPIC_BY_ID[id]?.name).filter(Boolean) as string[]
      const weakest = Object.entries(ctx.topicAccuracy).filter(([, v]) => v.n >= 2).sort((a, b) => a[1].acc - b[1].acc)[0]
      const blocks: Block[] = []
      if (due.length) blocks.push({ kind: 'list', title: `Due for revision today (${due.length})`, items: due.slice(0, 6) })
      if (weakest) {
        blocks.push({ kind: 'text', text: `Your weakest topic on the record is ${TOPIC_BY_ID[weakest[0]]?.name}, at ${Math.round(weakest[1].acc * 100)}%.` })
      }
      blocks.push({
        kind: 'text',
        text: due.length
          ? 'I would clear the revision first — it is short and it protects what you already know — then move to the new topic. Stopping syllabus progress to revise is the wrong trade; skipping revision entirely is a worse one.'
          : 'Nothing is due, so today is a clean run at new material. Your plan on the Study Plan screen is already ordered by what you are weakest at.',
      })
      return {
        intent: 'plan', grounded: true, blocks,
        actions: [
          { label: 'Open my study plan', kind: 'open-topic', payload: 'plan' },
          ...(ctx.dueTopicIds[0] ? [{ label: 'Start revision', kind: 'open-topic' as const, payload: 'revision' }] : []),
        ],
        retrieved: ['revision queue', 'attempt history', 'study plan'],
      }
    }

    case 'motivate':
      return {
        intent: 'motivate', grounded: true,
        blocks: [
          { kind: 'text', text: `Missing a few days does not undo what you have already built, ${ctx.name}. The thing that actually breaks preparation is deciding you have to make it all up at once, failing at that, and then not coming back.` },
          { kind: 'text', text: 'So we are not going to make up the backlog. Pick one twenty-five minute block today. Tomorrow the plan resizes around where you actually are, not where the old schedule said you would be.' },
        ],
        actions: [
          { label: 'Give me one short session', kind: 'open-topic', payload: 'plan' },
          { label: 'Reduce this week\'s plan', kind: 'open-topic', payload: 'plan' },
        ],
        retrieved: ['no retrieval — this is a conversational response, not a factual one'],
      }

    case 'explain':
    default: {
      if (!topic || !entry) return ungrounded()
      return explain(topic, entry, level, ctx)
    }
  }
}

// --- the live path ---------------------------------------------------------

/**
 * Builds the retrieval-augmented prompt for the live engine.
 *
 * The retrieval is identical to the offline path: the same topic resolution,
 * the same entry, the same sources. Only the composition changes. That is what
 * makes the two engines comparable rather than two different products.
 */
export function composeLivePrompt(text: string, ctx: MentorContext, level: Level): string | null {
  const topic = resolveTopics(text)[0]
  const entry = topic ? ENTRY_BY_TOPIC[topic.id] : undefined
  if (!topic || !entry) return null
  return [
    `A UPSC aspirant preparing at ${ctx.level} level asks: "${text}"`,
    '',
    `RETRIEVED REFERENCE — ${topic.name} (${topic.id}). Answer only from this.`,
    levelText(entry, level),
    '',
    entry.groups.map((g) => `${g.heading}\n${g.items.map((i) => `  - ${i}`).join('\n')}`).join('\n\n'),
    '',
    `SOURCES: ${entry.sources.map((s) => s.title).join('; ')}`,
    entry.caution ? `CAUTION: ${entry.caution}` : '',
    '',
    'Rules: answer only from the reference above. If it does not cover the question, say so plainly rather than supplying the answer from memory. Never state a constitutional article, date or figure that is not in the reference.',
  ].filter(Boolean).join('\n')
}

export const SUGGESTED_PROMPTS = [
  'Explain Fundamental Rights in simple language',
  'What is the difference between Fundamental Rights and DPSPs?',
  'Why is judicial review important?',
  'Test my understanding of the monsoon',
  'Why am I getting Polity questions wrong?',
  'Make revision notes on inflation',
  "What should I study today?",
  "I haven't studied properly for three days",
]

export function subjectName(id: string): string {
  return SUBJECTS.find((s) => s.id === id)?.name ?? id
}

export { QUESTION_BY_ID }
