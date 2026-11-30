import { useState } from 'react'
import type { ScreenProps } from '../App'
import { TOPIC_BY_ID } from '../data/curriculum'
import { ENTRY_BY_TOPIC } from '../data/knowledge'
import { QUESTION_BY_ID } from '../data/questions'
import { track } from '../lib/analytics'
import { dueItems, overdueItems, topicAccuracy } from '../lib/session'
import { isoDate, type Recall } from '../lib/srs'
import { Annotation, Empty, Region, Tag } from '../components/ui'

export function Revision({ state, dispatch, nav }: ScreenProps) {
  const today = isoDate()
  const [queue, setQueue] = useState(() => dueItems(state, today).slice(0, 20))
  const [i, setI] = useState(0)
  const [shown, setShown] = useState(false)
  const [recalled, setRecalled] = useState(0)
  const [finished, setFinished] = useState(false)

  const all = Object.values(state.srs)
  const overdue = overdueItems(state, today)
  const acc = topicAccuracy(state.attempts)
  const mastered = all.filter((c) => c.repetitions >= 3 && c.lapses === 0)
  const troublesome = all.filter((c) => c.lapses >= 2)

  if (finished) {
    return (
      <Region title="Done" note={`${recalled} of ${queue.length} recalled`}>
        <Annotation>
          Items you recalled move further out. Items you lost come back tomorrow. The interval
          adapts per item rather than running everyone on the same schedule, which is the whole
          point of scheduling rather than simply listing.
        </Annotation>
        <div className="inline" style={{ marginTop: 18, gap: 10 }}>
          <button className="btn btn-ink" onClick={() => nav.go('dashboard')}>Back to today</button>
          <button className="btn" onClick={() => { setQueue(dueItems(state, today).slice(0, 20)); setI(0); setShown(false); setRecalled(0); setFinished(false) }}>
            Any more?
          </button>
        </div>
      </Region>
    )
  }

  if (queue.length === 0) {
    return (
      <>
        <div className="page-head">
          <h1>Revision</h1>
          <p>Nothing is due today.</p>
        </div>
        <Empty
          title="The queue is empty"
          body="Questions you get wrong come back on a schedule that stretches each time you remember them. Attempt a set and the first items will appear tomorrow."
          action={<button className="btn btn-ink" onClick={() => nav.go('practice')}>Start a practice set</button>}
        />
        {all.length > 0 && <Buckets all={all} overdue={overdue} mastered={mastered} troublesome={troublesome} />}
      </>
    )
  }

  const card = queue[i]!
  const question = card.kind === 'question' ? QUESTION_BY_ID[card.itemId] : undefined
  const topic = TOPIC_BY_ID[card.itemId]
  const entry = topic ? ENTRY_BY_TOPIC[topic.id] : undefined

  function grade(r: Recall) {
    dispatch({ type: 'reviewItem', itemId: card.itemId, recall: r })
    const next = recalled + (r !== 'forgot' ? 1 : 0)
    setRecalled(next)
    if (i + 1 >= queue.length) {
      track({ name: 'revision_session_completed', props: { item_count: queue.length, recalled: next } })
      setFinished(true)
      return
    }
    setI(i + 1); setShown(false)
  }

  return (
    <Region
      title="Revision"
      note="Scheduled by SM-2. The items you keep losing come first."
      aside={<span className="num faint" style={{ fontSize: 13 }}>{i + 1}/{queue.length}</span>}
    >
      <div className="tags" style={{ marginTop: 16, marginBottom: 20 }}>
        <Tag>Interval {card.intervalDays}d</Tag>
        <Tag>Ease {card.easeFactor.toFixed(2)}</Tag>
        {card.lapses > 0 && <Tag tone="red">Lost {card.lapses}×</Tag>}
        {card.dueOn < today && <Tag tone="amber">Overdue</Tag>}
      </div>

      {question && (
        <>
          <p className="stem">{question.stem}</p>
          {shown && (
            <div className="written">
              <Annotation>
                <strong>{String.fromCharCode(65 + question.answer)}. {question.options[question.answer]}</strong>
              </Annotation>
              <p className="prose-sm dim">{question.explanation}</p>
            </div>
          )}
        </>
      )}

      {topic && entry && (
        <>
          <h2>{topic.name}</h2>
          <p className="prose-sm dim" style={{ marginTop: 10 }}>
            Recall what an examiner looks for here before you look.
            {acc[topic.id] ? ` You are at ${Math.round(acc[topic.id]!.acc * 100)}% on this topic.` : ''}
          </p>
          {shown && (
            <div className="written mentor-groups">
              {entry.groups.map((g) => (
                <div className="mentor-group" key={g.heading}>
                  <h4>{g.heading}</h4>
                  <ul>{g.items.map((it) => <li key={it}>{it}</li>)}</ul>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {!shown ? (
        <button className="btn btn-lg" style={{ marginTop: 26 }} onClick={() => setShown(true)}>Show it</button>
      ) : (
        <div className="inline" style={{ marginTop: 26, gap: 8 }}>
          <button className="btn grow" style={{ color: 'var(--red-pen)' }} onClick={() => grade('forgot')}>Lost it</button>
          <button className="btn grow" onClick={() => grade('hard')}>Came back slowly</button>
          <button className="btn grow" style={{ color: 'var(--green-pen)' }} onClick={() => grade('easy')}>Knew it</button>
        </div>
      )}

      <p className="xsmall faint" style={{ marginTop: 20, maxWidth: '54ch' }}>
        Grade honestly. Marking something you guessed as &ldquo;knew it&rdquo; pushes it out of
        sight for weeks, and the scheduler has no way to find out you were wrong.
      </p>
    </Region>
  )
}

function Buckets({ all, overdue, mastered, troublesome }: {
  all: Array<{ itemId: string; dueOn: string; lapses: number }>
  overdue: unknown[]; mastered: unknown[]; troublesome: unknown[]
}) {
  const today = isoDate()
  const week = new Date(); week.setDate(week.getDate() + 7)
  const thisWeek = all.filter((c) => c.dueOn > today && c.dueOn <= isoDate(week))
  return (
    <Region title="The whole queue">
      <div className="vitals" style={{ marginTop: 10 }}>
        <div className="vital"><div className="vital-n">{overdue.length}</div><div className="vital-label">Overdue</div></div>
        <div className="vital"><div className="vital-n">{thisWeek.length}</div><div className="vital-label">Due this week</div></div>
        <div className="vital"><div className="vital-n">{mastered.length}</div><div className="vital-label">Settled</div></div>
        <div className="vital"><div className="vital-n">{troublesome.length}</div><div className="vital-label">Keep losing</div></div>
      </div>
    </Region>
  )
}
