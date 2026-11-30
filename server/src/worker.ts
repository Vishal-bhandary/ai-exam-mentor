import Anthropic from '@anthropic-ai/sdk'
import { z } from 'zod'
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod'

// ---------------------------------------------------------------------------
// Mains answer evaluator.
//
// This Worker exists for one reason: the Anthropic API key must never reach a
// browser. The front end is a static site on GitHub Pages, so there is no
// server to hide a key in — this is that server. See docs/decisions.md ADR-001.
//
// It also enforces the three things a public LLM endpoint needs and demos
// usually skip: a strict CORS origin, an input size cap, and a per-IP rate
// limit. Without them, a portfolio link is an open bill.
// ---------------------------------------------------------------------------

export interface Env {
  ANTHROPIC_API_KEY: string
  ALLOWED_ORIGIN: string
  /** Optional KV namespace for rate limiting. Omit to disable. */
  RATE_LIMIT?: KVNamespace
}

const MAX_ANSWER_CHARS = 8_000
const RATE_LIMIT_PER_HOUR = 20

const RubricCriterionIn = z.object({
  id: z.string(),
  label: z.string(),
  weight: z.number(),
  descriptor: z.string(),
  expectedConcepts: z.array(z.string()),
})

const RequestBody = z.object({
  questionId: z.string(),
  question: z.string().max(4_000),
  answer: z.string().max(MAX_ANSWER_CHARS),
  directive: z.string().max(100),
  wordLimit: z.number().int().positive().max(1_000),
  rubric: z.array(RubricCriterionIn).min(1).max(10),
})

// The shape Claude must return. Structured outputs guarantee it validates, so
// the front end never has to defend against a half-parsed score object.
const Evaluation = z.object({
  criteria: z
    .array(
      z.object({
        criterionId: z.string().describe('The id of the rubric criterion being scored'),
        awarded: z.number().describe('Marks awarded, in increments of 0.5, never above the criterion max'),
        max: z.number().describe('The maximum marks for this criterion, copied from the rubric'),
        note: z
          .string()
          .describe('Two sentences maximum. Quote the specific phrase in the answer that earned or lost the marks.'),
      }),
    )
    .describe('One entry per rubric criterion, in the order given'),
  strengths: z.array(z.string()).max(4).describe('What the answer did well. Specific, not generic praise.'),
  improvements: z
    .array(z.string())
    .max(5)
    .describe('Actionable fixes ordered by how many marks each would recover. Name the concept or the structural move.'),
})

const SYSTEM = `You are an experienced UPSC Civil Services Mains examiner.

You mark against the supplied rubric and nothing else. Rules you follow without exception:

1. Award marks only for content present in the candidate's answer. You never award marks for what the answer implies, gestures at, or could have meant.
2. You never award more than a criterion's stated maximum, and you work in increments of 0.5.
3. You are told the directive word. "Critically examine", "Examine" and "Analyse" require the answer to state and engage a counter-position; a purely descriptive answer cannot exceed 60% of a criterion that depends on that engagement.
4. You penalise a word count more than 25% over the limit, because an examiner under time pressure stops reading.
5. In every note you quote the exact phrase from the answer that earned or lost the marks. A note that does not quote the answer is not feedback, and you do not write one.
6. You do not praise effort, encourage, or soften. The candidate is competing against 1,000,000 others and needs the mark they would actually receive.
7. If the answer is off-topic, empty or incoherent, you award zero and say so plainly.`

function cors(env: Env, origin: string | null): Record<string, string> {
  const allowed = env.ALLOWED_ORIGIN
  // Echo the origin only when it matches, so a wildcard never leaks out.
  const ok = origin && (origin === allowed || origin === 'http://localhost:5173' || origin === 'http://localhost:4173')
  return {
    'access-control-allow-origin': ok ? origin : allowed,
    'access-control-allow-methods': 'POST, OPTIONS',
    'access-control-allow-headers': 'content-type',
    'access-control-max-age': '86400',
    vary: 'origin',
  }
}

async function underRateLimit(env: Env, ip: string): Promise<boolean> {
  if (!env.RATE_LIMIT) return true
  const key = `rl:${ip}:${new Date().toISOString().slice(0, 13)}` // per hour
  const current = Number((await env.RATE_LIMIT.get(key)) ?? '0')
  if (current >= RATE_LIMIT_PER_HOUR) return false
  await env.RATE_LIMIT.put(key, String(current + 1), { expirationTtl: 3_600 })
  return true
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const origin = request.headers.get('origin')
    const headers = { ...cors(env, origin), 'content-type': 'application/json' }

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(env, origin) })
    if (request.method !== 'POST') {
      return new Response(JSON.stringify({ error: 'method_not_allowed' }), { status: 405, headers })
    }

    const ip = request.headers.get('cf-connecting-ip') ?? 'unknown'
    if (!(await underRateLimit(env, ip))) {
      return new Response(
        JSON.stringify({ error: 'rate_limited', message: `Limit is ${RATE_LIMIT_PER_HOUR} evaluations per hour.` }),
        { status: 429, headers },
      )
    }

    let body: z.infer<typeof RequestBody>
    try {
      body = RequestBody.parse(await request.json())
    } catch (err) {
      return new Response(
        JSON.stringify({ error: 'invalid_request', detail: err instanceof Error ? err.message : 'unparseable' }),
        { status: 400, headers },
      )
    }

    const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY })
    const rubricText = body.rubric
      .map(
        (c) =>
          `- id: ${c.id}\n  criterion: ${c.label} (maximum ${c.weight} marks)\n  what earns the marks: ${c.descriptor}\n  concepts an examiner expects: ${c.expectedConcepts.map((k) => k.split('|')[0]).join('; ')}`,
      )
      .join('\n')

    try {
      const response = await client.messages.parse({
        model: 'claude-opus-5-5',
        max_tokens: 16_000,
        // Adaptive thinking: marking a long-form answer against four weighted
        // criteria is exactly the kind of task where the model benefits from
        // reasoning before committing to a number.
        thinking: { type: 'adaptive' },
        output_config: { effort: 'high', format: zodOutputFormat(Evaluation) },
        system: SYSTEM,
        messages: [
          {
            role: 'user',
            content: `QUESTION (${body.directive}, word limit ${body.wordLimit}):
${body.question}

RUBRIC:
${rubricText}

CANDIDATE'S ANSWER (${body.answer.trim().split(/\s+/).length} words):
"""
${body.answer}
"""

Mark this answer against each rubric criterion.`,
          },
        ],
      })

      if (response.stop_reason === 'refusal') {
        return new Response(JSON.stringify({ error: 'refused', detail: response.stop_details }), { status: 422, headers })
      }

      const parsed = response.parsed_output
      if (!parsed) {
        return new Response(JSON.stringify({ error: 'unparsed_output' }), { status: 502, headers })
      }

      // Defence in depth: clamp to the rubric maxima even though structured
      // outputs validated the shape. The schema guarantees a number; it does
      // not guarantee the model respected the ceiling.
      const maxById = new Map(body.rubric.map((c) => [c.id, c.weight]))
      const criteria = parsed.criteria
        .filter((c) => maxById.has(c.criterionId))
        .map((c) => {
          const max = maxById.get(c.criterionId)!
          return {
            criterionId: c.criterionId,
            awarded: Math.max(0, Math.min(max, Math.round(c.awarded * 2) / 2)),
            max,
            note: c.note,
          }
        })

      return new Response(
        JSON.stringify({
          criteria,
          strengths: parsed.strengths,
          improvements: parsed.improvements,
          usage: {
            input_tokens: response.usage.input_tokens,
            output_tokens: response.usage.output_tokens,
          },
        }),
        { status: 200, headers },
      )
    } catch (err) {
      // Most-specific first. A single broad catch would collapse "retry in a
      // moment" and "your key is wrong" into one response, and the client
      // needs to tell them apart to decide whether falling back to the
      // offline scorer is the right move.
      if (err instanceof Anthropic.RateLimitError) {
        return new Response(JSON.stringify({ error: 'upstream_rate_limited', retryable: true }), { status: 429, headers })
      }
      if (err instanceof Anthropic.AuthenticationError) {
        console.error('ANTHROPIC_API_KEY is missing or invalid')
        return new Response(JSON.stringify({ error: 'misconfigured', retryable: false }), { status: 500, headers })
      }
      if (err instanceof Anthropic.APIConnectionError) {
        return new Response(JSON.stringify({ error: 'upstream_unreachable', retryable: true }), { status: 503, headers })
      }
      if (err instanceof Anthropic.APIError) {
        return new Response(
          JSON.stringify({ error: 'upstream_error', status: err.status ?? null, retryable: (err.status ?? 500) >= 500 }),
          { status: 502, headers },
        )
      }
      console.error('evaluation failed', err)
      return new Response(JSON.stringify({ error: 'internal', retryable: false }), { status: 500, headers })
    }
  },
}
