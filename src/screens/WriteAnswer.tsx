import { useEffect, useRef, useState } from 'react'
import type { ScreenProps } from '../App'
import { MAINS_BY_ID } from '../data/mains'
import { track } from '../lib/analytics'
import { evaluate, hasLiveEngine, wordCount } from '../lib/evaluator'
import { makeLibraryItem } from '../lib/reducer'
import { Annotation, Gauge, Region, Tag } from '../components/ui'
import type { MainsAttempt } from '../types'

// The flagship surface. Three choices, each argued in docs/decisions.md:
//   1. the rubric is shown before writing, not revealed with the mark
//   2. marks are written in the margin against the criterion they belong to
//   3. the engine that produced the mark is named on every result
export function WriteAnswer({ questionId, dispatch, nav }: ScreenProps & { questionId: string }) {
  const q = MAINS_BY_ID[questionId]
  const [text, setText] = useState('')
  const [phase, setPhase] = useState<'writing' | 'marking' | 'marked'>('writing')
  const [result, setResult] = useState<MainsAttempt | null>(null)
  const [showModel, setShowModel] = useState(false)
  const startedAt = useRef(Date.now())
  const announced = useRef(false)

  useEffect(() => {
    if (!q || announced.current) return
    announced.current = true
    startedAt.current = Date.now()
    track({ name: 'mains_answer_started', props: { question_id: q.id, paper: q.paper, marks: q.marks } })
  }, [q])

  useEffect(() => {
    const onLeave = () => {
      if (phase === 'writing' && text.trim().length > 0) {
        track({
          name: 'mains_answer_abandoned',
          props: { question_id: questionId, word_count: wordCount(text), ms_spent: Date.now() - startedAt.current },
        })
      }
    }
    window.addEventListener('beforeunload', onLeave)
    return () => { onLeave(); window.removeEventListener('beforeunload', onLeave) }
  }, [phase, text, questionId])

  if (!q) return <p className="muted">Question not found.</p>

  const words = wordCount(text)
  const ratio = words / q.wordLimit
  const tone = ratio > 1.2 || (ratio < 0.6 && words > 0) ? 'red' : ratio > 1.05 || ratio < 0.8 ? 'amber' : 'green'

  async function submit() {
    track({
      name: 'mains_answer_submitted',
      props: { question_id: q!.id, paper: q!.paper, word_count: words, ms_spent: Date.now() - startedAt.current, within_word_limit: words <= q!.wordLimit * 1.1 },
    })
    setPhase('marking')
    const t0 = performance.now()
    const scored = await evaluate(text, q!)
    const attempt: MainsAttempt = { ...scored, questionId: q!.id, at: new Date().toISOString() }
    track({
      name: 'mains_evaluation_received',
      props: {
        question_id: q!.id, paper: q!.paper, total_awarded: attempt.totalAwarded, total_max: attempt.totalMax,
        percentage: Math.round((attempt.totalAwarded / attempt.totalMax) * 100),
        engine: attempt.engine, latency_ms: Math.round(performance.now() - t0),
      },
    })
    setResult(attempt); setPhase('marked')
    dispatch({ type: 'recordMains', attempt })
  }

  return (
    <>
      <div className="page-head">
        <button className="btn btn-ghost btn-sm" style={{ marginBottom: 10 }} onClick={() => nav.go('dashboard')}>
          Back
        </button>
        <div className="tags" style={{ marginBottom: 14 }}>
          <Tag>{q.paper}</Tag><Tag>{q.marks} marks</Tag><Tag>{q.wordLimit} words</Tag><Tag tone="amber">{q.directive}</Tag>
        </div>
        <p className="stem" style={{ color: 'var(--ink)' }}>{q.text}</p>
      </div>

      <Region title="Where the marks are" note="Shown before you write. A marking scheme you cannot see is not feedback.">
        {q.rubric.map((c) => (
          <div key={c.id} className="crit">
            <div>
              <div className="crit-n">{c.label}</div>
              <div className="crit-d">{c.descriptor}</div>
            </div>
            <div className="crit-m" style={{ color: 'var(--ink-4)' }}>{c.weight}<small>marks</small></div>
          </div>
        ))}
      </Region>

      {phase === 'writing' && (
        <Region
          title="Your answer"
          aside={<span className="num" style={{ fontSize: 13, color: tone === 'green' ? 'var(--ink-4)' : `var(--${tone}-pen)` }}>{words} of {q.wordLimit} words</span>}
        >
          <div style={{ margin: '14px 0 12px' }}>
            <Gauge value={Math.min(words, q.wordLimit * 1.3)} max={q.wordLimit * 1.3} tone={tone} />
          </div>
          <textarea
            className="answer-box" value={text} onChange={(e) => setText(e.target.value)} aria-label="Your answer"
            placeholder={`Write as you would in the hall. Leave a blank line between paragraphs.\n\nThe directive is "${q.directive}", so a one-sided description will not reach the top band.`}
          />
          <button className="btn btn-primary btn-lg btn-block" style={{ marginTop: 18 }} disabled={words < 25} onClick={() => void submit()}>
            {words < 25 ? `${25 - words} more words before this can be marked` : 'Submit for marking'}
          </button>
        </Region>
      )}

      {phase === 'marking' && <div className="sec"><div className="load">Marking against the rubric</div></div>}

      {phase === 'marked' && result && (
        <>
          <section className="sec">
            <div className="score-wrap">
              <span className="score-n">{result.totalAwarded}</span>
              <span className="score-of">of {result.totalMax}</span>
              <span className="stat-note">
                {result.engine === 'claude-live' ? 'Marked by Claude Opus 5.5' : 'Marked by the offline rubric scorer'}
                <br />{result.wordCount} words against a {q.wordLimit}-word limit
              </span>
            </div>
            {result.engine === 'rubric-offline' && (
              <Annotation>
                <strong>Read this mark sceptically.</strong> The offline scorer measures concept
                coverage, structure and word discipline. It does not read your argument, so it caps
                every content criterion at 85% and never awards the top band — the distance between
                naming a concept and arguing with it is exactly what it cannot see. Measuring that
                gap is what{' '}
                <a href="https://github.com/Vishal-bhandary/llm-answer-eval" target="_blank" rel="noreferrer">the evaluation study</a>{' '}
                exists to do.
              </Annotation>
            )}
          </section>

          <Region title="Criterion by criterion">
            {result.criteria.map((c, idx) => {
              const def = q.rubric.find((r) => r.id === c.criterionId)
              const frac = c.awarded / c.max
              return (
                <div key={c.criterionId} className="crit" style={{ animationDelay: `${60 + idx * 100}ms` }}>
                  <div>
                    <div className="crit-n">{def?.label ?? c.criterionId}</div>
                    <div className="note">{c.note}</div>
                  </div>
                  <div className="crit-m" style={{ color: frac >= 0.7 ? 'var(--green)' : frac >= 0.45 ? 'var(--amber)' : 'var(--rose)' }}>
                    {c.awarded}<small>of {c.max}</small>
                  </div>
                </div>
              )
            })}
          </Region>

          <div className="sec grid-2">
            <div>
              <h3>What worked</h3>
              {result.strengths.length === 0
                ? <p className="sm muted" style={{ marginTop: 10 }}>Nothing reached the top band.</p>
                : <ul className="muted" style={{ marginTop: 10, paddingLeft: 18 }}>{result.strengths.map((s, i) => <li key={i} style={{ marginBottom: 7 }}>{s}</li>)}</ul>}
            </div>
            <div>
              <h3>Fix these first</h3>
              {result.improvements.length === 0
                ? <p className="sm muted" style={{ marginTop: 10 }}>Nothing this scorer can see, which is a statement about the scorer rather than a verdict on the answer.</p>
                : <ul className="muted" style={{ marginTop: 10, paddingLeft: 18 }}>{result.improvements.map((s, i) => <li key={i} style={{ marginBottom: 7 }}>{s}</li>)}</ul>}
            </div>
          </div>

          <section className="sec">
            <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
              {!showModel && <button className="btn" onClick={() => { setShowModel(true); track({ name: 'model_answer_viewed', props: { question_id: q.id, after_submission: true } }) }}>Read a model answer</button>}
              <button
                className="btn btn-ghost"
                onClick={() => dispatch({ type: 'saveToLibrary', item: makeLibraryItem('answer', q.topicId, `My answer: ${q.text.slice(0, 50)}…`, text, [q.paper]) })}
              >
                Save my answer
              </button>
              <button className="btn btn-ghost" onClick={() => { setText(''); setPhase('writing'); setResult(null); setShowModel(false); startedAt.current = Date.now() }}>
                Rewrite it
              </button>
            </div>
            {showModel && (
              <div className="" style={{ marginTop: 20 }}>
                <h3>A model answer</h3>
                <div className="prose" style={{ marginTop: 14, whiteSpace: 'pre-line' }}>{q.modelAnswer}</div>
              </div>
            )}
          </section>

          {!hasLiveEngine() && (
            <p className="xs faint sec" style={{ maxWidth: '56ch' }}>
              Set <code className="mono">VITE_AI_ENDPOINT</code> to route marking through the
              Cloudflare Worker in <code className="mono">/server</code> and have Claude mark it instead.
            </p>
          )}
        </>
      )}
    </>
  )
}
