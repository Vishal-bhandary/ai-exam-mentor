import { useEffect, useRef, useState } from 'react'
import { MAINS_BY_ID } from '../data/mains'
import { PAPER_LABEL } from '../data/syllabus'
import { track } from '../lib/analytics'
import { evaluate, hasLiveEngine, wordCount } from '../lib/evaluator'
import type { MainsAttempt } from '../types'
import { Badge, Callout, Card, Eyebrow, Meter, ScoreRing } from './ui'

// ---------------------------------------------------------------------------
// The Mains answer surface.
//
// This is the highest-value and highest-risk screen in the product: it is the
// one place where the model makes a judgement a learner will act on. Three
// deliberate choices follow from that:
//
//   1. The rubric is shown BEFORE writing, not revealed after scoring. A
//      learner who cannot see the criteria cannot learn from the score.
//   2. The engine that produced the score is labelled on the result, always.
//   3. The model answer is gated until after submission — reading it first
//      turns answer-writing practice into transcription.
// ---------------------------------------------------------------------------

export function MainsAnswer({
  questionId,
  onComplete,
}: {
  questionId: string
  onComplete: (a: MainsAttempt) => void
}) {
  const q = MAINS_BY_ID[questionId]
  const [text, setText] = useState('')
  const [phase, setPhase] = useState<'writing' | 'scoring' | 'result'>('writing')
  const [result, setResult] = useState<MainsAttempt | null>(null)
  const [showModel, setShowModel] = useState(false)
  const started = useRef(Date.now())
  const fired = useRef(false)

  useEffect(() => {
    if (!q || fired.current) return
    fired.current = true
    started.current = Date.now()
    track({ name: 'mains_answer_started', props: { question_id: q.id, paper: q.paper, marks: q.marks } })
  }, [q])

  // Abandonment is a first-class event here: a half-written answer that never
  // reaches the evaluator is the single clearest activation failure signal in
  // this product, and it is invisible unless you capture it explicitly.
  useEffect(() => {
    const onLeave = () => {
      if (phase === 'writing' && text.trim().length > 0) {
        track({
          name: 'mains_answer_abandoned',
          props: { question_id: questionId, word_count: wordCount(text), ms_spent: Date.now() - started.current },
        })
      }
    }
    window.addEventListener('beforeunload', onLeave)
    return () => {
      onLeave()
      window.removeEventListener('beforeunload', onLeave)
    }
  }, [phase, text, questionId])

  if (!q) return <Card><p className="dim">Question not found.</p></Card>

  const words = wordCount(text)
  const ratio = words / q.wordLimit
  const wordTone = ratio > 1.2 || (ratio < 0.6 && words > 0) ? 'bad' : ratio > 1.05 || ratio < 0.8 ? 'warn' : 'ok'

  async function submit() {
    const ms = Date.now() - started.current
    track({
      name: 'mains_answer_submitted',
      props: {
        question_id: q!.id,
        paper: q!.paper,
        word_count: words,
        ms_spent: ms,
        within_word_limit: words <= q!.wordLimit * 1.1,
      },
    })
    setPhase('scoring')
    const t0 = performance.now()
    const scored = await evaluate(text, q!)
    const attempt: MainsAttempt = { ...scored, questionId: q!.id, at: new Date().toISOString() }
    track({
      name: 'mains_evaluation_received',
      props: {
        question_id: q!.id,
        paper: q!.paper,
        total_awarded: attempt.totalAwarded,
        total_max: attempt.totalMax,
        percentage: Math.round((attempt.totalAwarded / attempt.totalMax) * 100),
        engine: attempt.engine,
        latency_ms: Math.round(performance.now() - t0),
      },
    })
    setResult(attempt)
    setPhase('result')
    onComplete(attempt)
  }

  return (
    <div className="stack fade-in">
      <Card>
        <div className="row-between wrap" style={{ marginBottom: 10 }}>
          <div className="row" style={{ gap: 8 }}>
            <Badge tone="accent">{PAPER_LABEL[q.paper] ?? q.paper}</Badge>
            <Badge tone="muted">{q.marks} marks</Badge>
            <Badge tone="muted">{q.wordLimit} words</Badge>
            <Badge tone="warn">{q.directive}</Badge>
          </div>
        </div>
        <p className="stem">{q.text}</p>
      </Card>

      <Card>
        <Eyebrow>The rubric you will be marked against</Eyebrow>
        <p className="xsmall faint" style={{ marginTop: 4, marginBottom: 12 }}>
          Shown before you write, not after. A marking scheme you cannot see is not feedback.
        </p>
        {q.rubric.map((c) => (
          <div key={c.id} className="criterion">
            <div className="row-between">
              <strong style={{ fontSize: 13.5 }}>{c.label}</strong>
              <span className="xsmall faint num">{c.weight} marks</span>
            </div>
            <p className="small dim" style={{ marginTop: 3 }}>{c.descriptor}</p>
          </div>
        ))}
      </Card>

      {phase === 'writing' && (
        <Card>
          <div className="row-between" style={{ marginBottom: 8 }}>
            <span className="label">Your answer</span>
            <span className={`xsmall num ${wordTone === 'ok' ? 'faint' : ''}`} style={{ color: wordTone === 'bad' ? 'var(--bad)' : wordTone === 'warn' ? 'var(--warn)' : undefined }}>
              {words} / {q.wordLimit} words
            </span>
          </div>
          <Meter value={Math.min(words, q.wordLimit * 1.3)} max={q.wordLimit * 1.3} tone={wordTone} />
          <textarea
            className="textarea textarea-answer"
            style={{ marginTop: 10 }}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={`Write as you would in the exam hall. Separate paragraphs with a blank line.\n\nThe directive is "${q.directive}" — a one-sided description will not score the top band.`}
            aria-label="Your answer"
          />
          <button
            className="btn btn-primary btn-lg btn-block"
            style={{ marginTop: 14 }}
            disabled={words < 25}
            onClick={() => void submit()}
          >
            {words < 25 ? `Write at least 25 words (${words} so far)` : 'Submit for evaluation'}
          </button>
        </Card>
      )}

      {phase === 'scoring' && (
        <Card>
          <div className="row" style={{ justifyContent: 'center', padding: '28px 0', gap: 10 }}>
            <span className="spin" />
            <span className="dim small">Evaluating against the rubric…</span>
          </div>
        </Card>
      )}

      {phase === 'result' && result && (
        <>
          <Card className="fade-in">
            <div className="row wrap" style={{ gap: 20, alignItems: 'flex-start' }}>
              <ScoreRing value={result.totalAwarded} max={result.totalMax} />
              <div className="grow">
                <h2>
                  {Math.round((result.totalAwarded / result.totalMax) * 100)}% of the rubric
                </h2>
                <div className="row wrap" style={{ gap: 6, marginTop: 8 }}>
                  <Badge tone={result.engine === 'claude-live' ? 'accent' : 'muted'}>
                    {result.engine === 'claude-live' ? 'Claude Opus 5.5' : 'offline rubric scorer'}
                  </Badge>
                  <Badge tone={result.wordCount <= q.wordLimit * 1.1 ? 'ok' : 'warn'}>
                    {result.wordCount} words
                  </Badge>
                </div>
              </div>
            </div>

            {result.engine === 'rubric-offline' && (
              <Callout tone="warn">
                <strong>Read this score sceptically.</strong> The offline engine measures concept
                coverage, structure and word discipline. It does not read your argument, so it caps
                every content criterion at 85% and never awards the top band — the distance between
                mentioning a concept and arguing with it is exactly what it cannot see. An answer
                that name-drops every expected concept without connecting them will score well here
                and badly in the exam. Quantifying that gap is what the{' '}
                <a href="https://github.com/Vishal-bhandary/llm-answer-eval" target="_blank" rel="noreferrer">
                  llm-answer-eval
                </a>{' '}
                repo exists to do.
              </Callout>
            )}
          </Card>

          <Card>
            <Eyebrow>Criterion by criterion</Eyebrow>
            <div style={{ marginTop: 10 }}>
              {result.criteria.map((c) => {
                const def = q.rubric.find((r) => r.id === c.criterionId)
                const pct = c.awarded / c.max
                return (
                  <div key={c.criterionId} className="criterion">
                    <div className="row-between" style={{ marginBottom: 5 }}>
                      <strong style={{ fontSize: 13.5 }}>{def?.label ?? c.criterionId}</strong>
                      <span className="xsmall num" style={{ color: pct >= 0.7 ? 'var(--ok)' : pct >= 0.45 ? 'var(--warn)' : 'var(--bad)' }}>
                        {c.awarded} / {c.max}
                      </span>
                    </div>
                    <Meter value={c.awarded} max={c.max} tone={pct >= 0.7 ? 'ok' : pct >= 0.45 ? 'warn' : 'bad'} />
                    <p className="small dim" style={{ marginTop: 7 }}>{c.note}</p>
                  </div>
                )
              })}
            </div>
          </Card>

          <div className="grid-2">
            <Card>
              <Eyebrow>What worked</Eyebrow>
              {result.strengths.length === 0 ? (
                <p className="small faint" style={{ marginTop: 8 }}>Nothing scored in the top band yet.</p>
              ) : (
                <ul className="small dim" style={{ marginTop: 8, paddingLeft: 18 }}>
                  {result.strengths.map((s, i) => <li key={i} style={{ marginBottom: 6 }}>{s}</li>)}
                </ul>
              )}
            </Card>
            <Card>
              <Eyebrow>Fix these first</Eyebrow>
              {result.improvements.length === 0 ? (
                <p className="small dim" style={{ marginTop: 8 }}>
                  Nothing the offline engine can see. That is a statement about this engine, not a
                  verdict on the answer — the marks it withholds by design are exactly the ones it
                  has no way to assess. Write a second answer on the same theme and compare.
                </p>
              ) : (
                <ul className="small dim" style={{ marginTop: 8, paddingLeft: 18 }}>
                  {result.improvements.map((s, i) => <li key={i} style={{ marginBottom: 6 }}>{s}</li>)}
                </ul>
              )}
            </Card>
          </div>

          <Card>
            {!showModel ? (
              <button
                className="btn btn-block"
                onClick={() => {
                  setShowModel(true)
                  track({ name: 'model_answer_viewed', props: { question_id: q.id, after_submission: true } })
                }}
              >
                Show a model answer
              </button>
            ) : (
              <div className="fade-in">
                <Eyebrow>Model answer</Eyebrow>
                <div style={{ marginTop: 10, fontFamily: 'var(--serif)', fontSize: 15.5, lineHeight: 1.75, whiteSpace: 'pre-line' }}>
                  {q.modelAnswer}
                </div>
              </div>
            )}
          </Card>

          {!hasLiveEngine() && (
            <p className="xsmall faint" style={{ textAlign: 'center' }}>
              Set <code className="mono">VITE_AI_ENDPOINT</code> to route evaluation through the
              Cloudflare Worker in <code className="mono">/server</code> and score with Claude instead.
            </p>
          )}
        </>
      )}
    </div>
  )
}
