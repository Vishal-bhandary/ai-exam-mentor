import type { MainsQuestion } from '../data/mains'
import type { CriterionScore, MainsAttempt } from '../types'

// ---------------------------------------------------------------------------
// Mains answer evaluation — two engines behind one interface.
//
// ENGINE A  `rubric-offline` (default, always available)
//   A transparent lexical scorer. It measures concept coverage against the
//   rubric's `expectedConcepts`, plus structure, directive alignment and word
//   discipline. It is NOT reading comprehension and the UI says so in those
//   words. It exists because a static demo must work for every visitor with no
//   key, and because a deterministic baseline is the only honest way to
//   measure what the LLM adds — see the `llm-answer-eval` repo.
//
// ENGINE B  `claude-live` (optional)
//   Calls the Cloudflare Worker in /server, which holds the Anthropic key
//   server-side and runs the rubric prompt on claude-opus-5-5 with structured
//   outputs. Enabled by setting VITE_AI_ENDPOINT. See docs/decisions.md ADR-001
//   for why the key is never in the browser.
// ---------------------------------------------------------------------------

const AI_ENDPOINT = import.meta.env.VITE_AI_ENDPOINT as string | undefined

export function hasLiveEngine(): boolean {
  return Boolean(AI_ENDPOINT)
}

// --- text utilities --------------------------------------------------------

const STOP = new Set([
  'the', 'a', 'an', 'of', 'and', 'or', 'in', 'on', 'to', 'for', 'is', 'are', 'was',
  'were', 'be', 'been', 'it', 'its', 'as', 'by', 'with', 'that', 'this', 'from',
  'at', 'has', 'have', 'had', 'but', 'not', 'their', 'which', 'these', 'those',
])

function normalise(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9\s-]/g, ' ').replace(/\s+/g, ' ').trim()
}

function tokens(s: string): string[] {
  return normalise(s).split(' ').filter((t) => t.length > 2 && !STOP.has(t))
}

/**
 * Remove sentences that merely echo the question.
 *
 * Found by the calibration check in scripts/validate-scorer.ts: a "padded"
 * answer that restates the prompt scored 45% on one GS4 question, because the
 * question text contains the rubric's own keywords. Quoting the question back
 * is therefore a free-marks exploit, and any learner would find it within a
 * week. A sentence whose significant tokens are >=70% contained in the
 * question is dropped before concept matching.
 */
export function stripQuestionEcho(answer: string, question: string): string {
  const qTokens = new Set(tokens(question))
  if (qTokens.size === 0) return answer
  return answer
    .split(/(?<=[.!?])\s+/)
    .filter((sentence) => {
      const t = tokens(sentence)
      if (t.length < 4) return true
      const overlap = t.filter((x) => qTokens.has(x)).length / t.length
      return overlap < 0.7
    })
    .join(' ')
}

export function wordCount(s: string): number {
  return normalise(s).split(' ').filter(Boolean).length
}

/**
 * Does the answer evidence this concept?
 *
 * Multi-word concepts match if every significant token appears within a
 * 60-character window, which tolerates "Commission on Agricultural Costs" for
 * "agricultural costs commission" without matching two unrelated mentions
 * three paragraphs apart.
 */
function evidences(answerNorm: string, concept: string): boolean {
  // A concept may list alternative surface forms separated by `|`. An examiner
  // credits "legality versus expediency" for the rule-of-law criterion; a
  // substring matcher will not unless the alternatives are declared. This is
  // the cheap half of the synonym problem — the expensive half is why the
  // live engine exists.
  if (concept.includes('|')) {
    return concept.split('|').some((alt) => evidences(answerNorm, alt.trim()))
  }
  const tokens = normalise(concept).split(' ').filter((t) => t.length > 2 && !STOP.has(t))
  if (tokens.length === 0) return false
  if (tokens.length === 1) return answerNorm.includes(tokens[0]!)

  const first = tokens[0]!
  let from = 0
  for (;;) {
    const idx = answerNorm.indexOf(first, from)
    if (idx === -1) return false
    const window = answerNorm.slice(Math.max(0, idx - 20), idx + 60 + first.length)
    if (tokens.every((t) => window.includes(t))) return true
    from = idx + 1
  }
}

// --- structural signals ----------------------------------------------------

const EVALUATIVE = [
  'however', 'nevertheless', 'conversely', 'critique', 'criticis', 'limitation',
  'shortcoming', 'on the other hand', 'although', 'despite', 'whereas', 'tension',
  'trade-off', 'tradeoff', 'contested', 'counter', 'but ',
]
const CONCLUSIVE = [
  'conclusion', 'to conclude', 'therefore', 'thus', 'the way forward', 'going forward',
  'the agenda', 'in sum', 'verdict', 'judgement', 'judgment', 'must', 'should',
]

interface Signals {
  paragraphs: number
  hasIntro: boolean
  hasConclusion: boolean
  evaluativeHits: number
  words: number
  withinLimit: boolean
  overLimitRatio: number
}

function signals(answer: string, q: MainsQuestion): Signals {
  const paras = answer.split(/\n\s*\n/).map((p) => p.trim()).filter((p) => p.length > 40)
  const norm = normalise(answer)
  const words = wordCount(answer)
  const tail = norm.slice(Math.floor(norm.length * 0.7))
  return {
    paragraphs: paras.length,
    hasIntro: (paras[0]?.length ?? 0) > 60,
    hasConclusion: CONCLUSIVE.some((c) => tail.includes(c)),
    evaluativeHits: EVALUATIVE.filter((e) => norm.includes(e)).length,
    words,
    withinLimit: words <= q.wordLimit * 1.1,
    overLimitRatio: words / q.wordLimit,
  }
}

/** Directives that demand two-sided treatment, not description. */
const CRITICAL_DIRECTIVES = new Set(['Critically examine', 'Examine', 'Analyse'])

/**
 * The offline engine never awards the top band on a content criterion.
 *
 * It can verify that a concept is PRESENT. It cannot verify that the concept
 * was used well, and the distance between "mentions fiscal federalism" and
 * "argues about fiscal federalism" is exactly where the last marks live. A
 * lexical scorer that hands out full marks is making a claim about
 * comprehension it has no basis for.
 *
 * Reserving this band costs nothing a learner needs — the ordering and the
 * criterion-level diagnosis are unaffected — and it stops the product
 * asserting a certainty it does not have. Structure criteria are exempt:
 * paragraphing, a conclusion and word count ARE lexically verifiable.
 */
const OFFLINE_CONTENT_CEILING = 0.85

// --- engine A: offline rubric scorer ---------------------------------------

export function scoreOffline(answer: string, q: MainsQuestion): Omit<MainsAttempt, 'at' | 'questionId'> {
  // Concept credit is assessed on the learner's own prose, not on the question
  // quoted back at us. Structure and word count are assessed on the full text,
  // because padding is a real cost to the examiner either way.
  const norm = normalise(stripQuestionEcho(answer, q.text))
  const sig = signals(answer, q)
  const criteria: CriterionScore[] = []
  const strengths: string[] = []
  const improvements: string[] = []

  for (const c of q.rubric) {
    let fraction: number
    let note: string

    if (c.expectedConcepts.length === 0) {
      // Structure-type criterion: scored purely on the structural signals.
      let s = 0
      if (sig.paragraphs >= 3) s += 0.4
      else if (sig.paragraphs >= 2) s += 0.2
      if (sig.hasIntro) s += 0.2
      if (sig.hasConclusion) s += 0.3
      if (sig.withinLimit) s += 0.1
      fraction = Math.min(1, s)
      note =
        `${sig.paragraphs} developed paragraph(s); ` +
        `${sig.hasIntro ? 'opens with a substantive introduction' : 'no substantive introduction'}; ` +
        `${sig.hasConclusion ? 'closes with a stated position' : 'no clear conclusion'}.`
    } else {
      const label = (k: string) => k.split('|')[0]!
      const hit = c.expectedConcepts.filter((k) => evidences(norm, k)).map(label)
      const missed = c.expectedConcepts.filter((k) => !evidences(norm, k)).map(label)
      fraction = hit.length / c.expectedConcepts.length

      // An examiner does not require every listed concept. Full marks from
      // ~70% coverage, scaled below that.
      fraction = Math.min(1, fraction / 0.7)

      // Two-sided directives need evaluative language to score the top band.
      if (CRITICAL_DIRECTIVES.has(q.directive) && sig.evaluativeHits === 0) {
        fraction = Math.min(fraction, 0.6)
      }

      fraction = Math.min(fraction, OFFLINE_CONTENT_CEILING)

      note =
        hit.length > 0
          ? `Evidenced: ${hit.slice(0, 5).join(', ')}${hit.length > 5 ? `, +${hit.length - 5} more` : ''}.` +
            (missed.length ? ` Not evidenced: ${missed.slice(0, 4).join(', ')}.` : '')
          : `None of the expected concepts for this criterion were evidenced (${c.expectedConcepts.slice(0, 4).join(', ')}…).`

      if (fraction >= OFFLINE_CONTENT_CEILING) {
        strengths.push(`${c.label}: ${hit.slice(0, 3).join(', ')} all evidenced.`)
        note += ' Coverage is complete; the reserved top band needs an examiner (or the live engine) to judge how well the concepts were used.'
      }
      if (fraction < 0.5 && missed.length) {
        improvements.push(`${c.label}: bring in ${missed.slice(0, 3).join(', ')}.`)
      }
    }

    criteria.push({
      criterionId: c.id,
      awarded: Math.round(fraction * c.weight * 2) / 2, // half-mark granularity
      max: c.weight,
      note,
    })
  }

  // Word discipline is scored as a penalty, the way an examiner applies it.
  if (sig.overLimitRatio > 1.25) {
    improvements.unshift(
      `At ${sig.words} words you are ${Math.round((sig.overLimitRatio - 1) * 100)}% over the ${q.wordLimit}-word limit. Examiners stop reading; cut the weakest paragraph rather than trimming every sentence.`,
    )
  } else if (sig.overLimitRatio < 0.6) {
    improvements.unshift(
      `At ${sig.words} words against a ${q.wordLimit}-word limit the answer is underwritten — you are leaving marks on the table, not saving time.`,
    )
  } else if (sig.withinLimit) {
    strengths.push(`Word discipline: ${sig.words} words against a limit of ${q.wordLimit}.`)
  }

  if (CRITICAL_DIRECTIVES.has(q.directive) && sig.evaluativeHits === 0) {
    improvements.push(
      `The directive is "${q.directive}" but the answer reads as description. Add at least one paragraph that states the counter-position before you resolve it.`,
    )
  }
  if (!sig.hasConclusion) {
    improvements.push('End with a stated position or a way forward, not a restatement of the introduction.')
  }

  const totalAwarded = criteria.reduce((a, c) => a + c.awarded, 0)
  const totalMax = criteria.reduce((a, c) => a + c.max, 0)

  return {
    text: answer,
    wordCount: sig.words,
    totalAwarded: Math.round(totalAwarded * 2) / 2,
    totalMax,
    criteria,
    strengths: strengths.slice(0, 4),
    improvements: improvements.slice(0, 5),
    engine: 'rubric-offline',
  }
}

// --- engine B: live Claude evaluation --------------------------------------

export async function scoreLive(
  answer: string,
  q: MainsQuestion,
  signal?: AbortSignal,
): Promise<Omit<MainsAttempt, 'at' | 'questionId'>> {
  if (!AI_ENDPOINT) throw new Error('VITE_AI_ENDPOINT is not configured')
  const res = await fetch(AI_ENDPOINT, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ questionId: q.id, answer, rubric: q.rubric, question: q.text, directive: q.directive, wordLimit: q.wordLimit }),
    signal,
  })
  if (!res.ok) throw new Error(`Evaluation service returned ${res.status}`)
  const data = (await res.json()) as {
    criteria: CriterionScore[]
    strengths: string[]
    improvements: string[]
  }
  const totalAwarded = data.criteria.reduce((a, c) => a + c.awarded, 0)
  const totalMax = q.rubric.reduce((a, c) => a + c.weight, 0)
  return {
    text: answer,
    wordCount: wordCount(answer),
    totalAwarded,
    totalMax,
    criteria: data.criteria,
    strengths: data.strengths,
    improvements: data.improvements,
    engine: 'claude-live',
  }
}

/** Picks the live engine when configured and falls back on any failure. */
export async function evaluate(
  answer: string,
  q: MainsQuestion,
): Promise<Omit<MainsAttempt, 'at' | 'questionId'>> {
  if (hasLiveEngine()) {
    try {
      return await scoreLive(answer, q)
    } catch (err) {
      console.warn('[evaluator] live engine failed, falling back to offline rubric', err)
    }
  }
  return scoreOffline(answer, q)
}
