import { useState } from 'react'
import { MAINS_BY_ID } from '../data/mains'
import { MCQ_BY_ID } from '../data/mcqs'
import { track } from '../lib/analytics'
import { dueCards, isoDate, type Recall } from '../lib/srs'
import type { LearnerState } from '../types'
import { Annotation, Empty, Region, Tag } from './ui'

// Shows the answer and asks the learner to grade their own recall. That is the
// SM-2 protocol, and it is deliberately unlike the prelims screen: retrieval
// with self-assessment beats re-answering a question whose shape you have
// memorised.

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
  const [shown, setShown] = useState(false)
  const [recalled, setRecalled] = useState(0)

  if (queue.length === 0) {
    return (
      <Empty
        title="Nothing is due"
        body="Questions you get wrong come back here on a schedule that stretches each time you remember them. Finish a prelims set and the first ones will appear tomorrow."
      />
    )
  }

  const card = queue[i]
  if (!card) return null
  const mcq = card.kind === 'mcq' ? MCQ_BY_ID[card.itemId] : undefined
  const mains = card.kind === 'mains' ? MAINS_BY_ID[card.itemId] : undefined

  function grade(r: Recall) {
    onReview(card!.itemId, r)
    const next = recalled + (r !== 'forgot' ? 1 : 0)
    setRecalled(next)
    if (i + 1 >= queue.length) {
      track({ name: 'revision_session_completed', props: { item_count: queue.length, recalled: next } })
      onFinish({ item_count: queue.length, recalled: next })
      return
    }
    setI((n) => n + 1)
    setShown(false)
  }

  return (
    <Region
      title="Revision"
      note="Scheduled by SM-2. The ones you keep losing come first."
      aside={
        <span className="num faint" style={{ fontSize: 13 }}>
          {i + 1}/{queue.length}
        </span>
      }
    >
      <div className="tags" style={{ marginTop: 18, marginBottom: 18 }}>
        <Tag>Seen again after {card.intervalDays} days</Tag>
        <Tag>Ease {card.easeFactor.toFixed(2)}</Tag>
        {card.lapses > 0 && (
          <Tag tone="red">
            Lost {card.lapses} time{card.lapses > 1 ? 's' : ''}
          </Tag>
        )}
      </div>

      {mcq && (
        <>
          <p className="stem">{mcq.stem}</p>
          {shown && (
            <div className="written">
              <Annotation>
                <strong>
                  {String.fromCharCode(65 + mcq.answer)}. {mcq.options[mcq.answer]}
                </strong>
              </Annotation>
              <p className="prose-sm dim">{mcq.explanation}</p>
            </div>
          )}
        </>
      )}

      {mains && (
        <>
          <p className="stem">{mains.text}</p>
          {shown && (
            <div className="written" style={{ marginTop: 20 }}>
              <h3>Where the marks are</h3>
              <div style={{ marginTop: 10 }}>
                {mains.rubric.map((r) => (
                  <div key={r.id} className="criterion">
                    <div>
                      <div className="criterion-name">{r.label}</div>
                      <div className="criterion-desc">{r.descriptor}</div>
                    </div>
                    <div className="criterion-mark">
                      {r.weight}
                      <small>marks</small>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {!shown ? (
        <button className="btn btn-lg" style={{ marginTop: 26 }} onClick={() => setShown(true)}>
          Show the answer
        </button>
      ) : (
        <div className="inline" style={{ marginTop: 26, gap: 8 }}>
          <button className="btn grow" onClick={() => grade('forgot')} style={{ color: 'var(--red-pen)' }}>
            Lost it
          </button>
          <button className="btn grow" onClick={() => grade('hard')}>
            Came back slowly
          </button>
          <button className="btn grow" onClick={() => grade('easy')} style={{ color: 'var(--green-pen)' }}>
            Knew it
          </button>
        </div>
      )}

      <p className="xsmall faint" style={{ marginTop: 20, maxWidth: '52ch' }}>
        Grade yourself honestly. Marking something you guessed as &ldquo;knew it&rdquo; pushes it out
        of sight for weeks, and the scheduler has no way to find out you were wrong.
      </p>
    </Region>
  )
}
