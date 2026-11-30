import { useState } from 'react'
import { MAINS_BY_ID } from '../data/mains'
import { MCQ_BY_ID } from '../data/mcqs'
import { track } from '../lib/analytics'
import { dueCards, isoDate, type Recall } from '../lib/srs'
import type { LearnerState } from '../types'
import { Badge, Card, Empty, Eyebrow } from './ui'

// ---------------------------------------------------------------------------
// Revision.
//
// Shows the answer first and asks the learner to grade their own recall. That
// is the SM-2 protocol, and it is deliberately different from the prelims
// screen: retrieval practice with self-assessment beats re-answering a
// question you have memorised the shape of.
// ---------------------------------------------------------------------------

export function Revision({
  state,
  onReview,
  onFinish,
}: {
  state: LearnerState
  onReview: (itemId: string, recall: Recall) => void
  onFinish: (summary: { item_count: number; recalled: number }) => void
}) {
  const today = isoDate()
  const [queue] = useState(() => dueCards(state.srs, today).slice(0, 20))
  const [i, setI] = useState(0)
  const [revealed, setRevealed] = useState(false)
  const [recalled, setRecalled] = useState(0)

  if (queue.length === 0) {
    return (
      <Empty
        title="Nothing due today"
        body="Items you answer incorrectly are scheduled back here by SM-2. Clear a prelims set and they will start appearing."
      />
    )
  }

  const card = queue[i]
  if (!card) return null

  const mcq = card.kind === 'mcq' ? MCQ_BY_ID[card.itemId] : undefined
  const mains = card.kind === 'mains' ? MAINS_BY_ID[card.itemId] : undefined

  function grade(r: Recall) {
    onReview(card!.itemId, r)
    if (r !== 'forgot') setRecalled((n) => n + 1)
    if (i + 1 >= queue.length) {
      const summary = { item_count: queue.length, recalled: recalled + (r !== 'forgot' ? 1 : 0) }
      track({ name: 'revision_session_completed', props: summary })
      onFinish(summary)
      return
    }
    setI((n) => n + 1)
    setRevealed(false)
  }

  return (
    <div className="stack fade-in">
      <div className="row-between">
        <Eyebrow>Revision · SM-2 scheduled</Eyebrow>
        <span className="small faint num">
          {i + 1} / {queue.length}
        </span>
      </div>

      <Card>
        <div className="row" style={{ gap: 8, marginBottom: 10 }}>
          <Badge tone="muted">interval {card.intervalDays}d</Badge>
          <Badge tone="muted">ease {card.easeFactor.toFixed(2)}</Badge>
          {card.lapses > 0 && <Badge tone="bad">{card.lapses} lapse{card.lapses > 1 ? 's' : ''}</Badge>}
        </div>

        {mcq && (
          <>
            <p className="stem">{mcq.stem}</p>
            {revealed && (
              <div className="fade-in" style={{ marginTop: 16 }}>
                <div className="callout">
                  <strong>{String.fromCharCode(65 + mcq.answer)}. {mcq.options[mcq.answer]}</strong>
                </div>
                <p className="small dim" style={{ marginTop: 10 }}>{mcq.explanation}</p>
              </div>
            )}
          </>
        )}

        {mains && (
          <>
            <p className="stem">{mains.text}</p>
            {revealed && (
              <div className="fade-in" style={{ marginTop: 16 }}>
                <Eyebrow>The marks are here</Eyebrow>
                <ul className="small dim" style={{ marginTop: 8, paddingLeft: 18 }}>
                  {mains.rubric.map((r) => (
                    <li key={r.id} style={{ marginBottom: 5 }}>
                      <strong style={{ color: 'var(--text)' }}>{r.label} ({r.weight}):</strong> {r.descriptor}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}

        {!revealed ? (
          <button className="btn btn-block btn-lg" style={{ marginTop: 18 }} onClick={() => setRevealed(true)}>
            Show answer
          </button>
        ) : (
          <div className="row" style={{ marginTop: 18, gap: 8 }}>
            <button className="btn grow" onClick={() => grade('forgot')} style={{ borderColor: 'var(--bad)', color: 'var(--bad)' }}>
              Forgot
            </button>
            <button className="btn grow" onClick={() => grade('hard')} style={{ borderColor: 'var(--warn)', color: 'var(--warn)' }}>
              Hard
            </button>
            <button className="btn grow" onClick={() => grade('easy')} style={{ borderColor: 'var(--ok)', color: 'var(--ok)' }}>
              Easy
            </button>
          </div>
        )}
      </Card>

      <p className="xsmall faint" style={{ textAlign: 'center' }}>
        Grading honestly is the whole mechanism. &ldquo;Easy&rdquo; on something you guessed pushes
        it out of sight for weeks.
      </p>
    </div>
  )
}
