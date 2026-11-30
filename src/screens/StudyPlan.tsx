import type { ScreenProps } from '../App'
import { generatePlan } from '../lib/session'
import { isoDate } from '../lib/srs'
import { Annotation, Region } from '../components/ui'

const GLYPH: Record<string, string> = { revision: '↻', concept: '§', practice: '?', mains: '¶', mock: '⏱' }

function addDays(n: number): string {
  const d = new Date(); d.setDate(d.getDate() + n); return isoDate(d)
}

export function StudyPlan({ state, dispatch, nav }: ScreenProps) {
  const today = isoDate()
  const days = Array.from({ length: 7 }, (_, i) => addDays(i))
  const todayPlan = state.plans[today]
  const remaining = todayPlan ? todayPlan.tasks.filter((t) => !t.done) : []

  return (
    <>
      <div className="page-head">
        <h1>Your plan</h1>
        <p>
          Built from your revision debt, your weakest measured topics, the subjects you flagged, and
          the {state.profile?.dailyHours} hours a day you committed to. It regenerates each morning
          rather than accumulating a backlog.
        </p>
      </div>

      {remaining.length > 0 && (
        <Region title="Today is not going to happen?">
          <Annotation>
            <strong>Then move it or shrink it — do not just miss it.</strong> A plan that silently
            grows is how preparation gets abandoned. Moving a task carries it forward and labels it;
            shrinking drops everything after the first item so tomorrow starts clean.
          </Annotation>
          <div className="inline" style={{ marginTop: 16, gap: 8, flexWrap: 'wrap' }}>
            <button className="btn" onClick={() => remaining.forEach((t) => dispatch({ type: 'rescheduleTask', taskId: t.id, toDate: addDays(1) }))}>
              Move the rest to tomorrow
            </button>
            <button className="btn" onClick={() => dispatch({ type: 'shrinkPlan', date: today })}>
              Keep only the first task
            </button>
          </div>
        </Region>
      )}

      {days.map((date, i) => {
        const plan = state.plans[date] ?? generatePlan(state, date)
        const label = i === 0 ? 'Today' : i === 1 ? 'Tomorrow'
          : new Date(`${date}T00:00:00`).toLocaleDateString(undefined, { weekday: 'long' })
        const mins = plan.tasks.reduce((a, t) => a + t.estMinutes, 0)
        const done = plan.tasks.filter((t) => t.done).length
        return (
          <Region
            key={date}
            title={label}
            note={`${plan.tasks.length} task${plan.tasks.length === 1 ? '' : 's'}, about ${mins} minutes`}
            aside={i === 0 ? <span className="num faint" style={{ fontSize: 13 }}>{done}/{plan.tasks.length}</span> : undefined}
          >
            <div className="row-list">
              {plan.tasks.map((t) => (
                <div key={t.id} className="entry" style={{ cursor: 'default' }} data-done={t.done}>
                  <span className="entry-glyph" aria-hidden="true">{t.done ? '✓' : GLYPH[t.kind] ?? '·'}</span>
                  <span>
                    <span className="entry-title">{t.title}</span>
                    <span className="entry-sub">
                      {t.movedFrom ? `Moved from ${t.movedFrom}. ` : ''}{t.subtitle}
                    </span>
                  </span>
                  <span className="inline" style={{ gap: 10 }}>
                    {i === 0 && !t.done && (
                      <>
                        <button className="btn btn-quiet btn-sm" onClick={() => dispatch({ type: 'rescheduleTask', taskId: t.id, toDate: addDays(1) })}>
                          Move
                        </button>
                        <button
                          className="btn btn-sm"
                          onClick={() => {
                            if (t.kind === 'revision') nav.go('revision')
                            else if (t.kind === 'practice') nav.go('practice', t.topicId)
                            else if (t.kind === 'mains') nav.go('practice', `mains:${t.topicId}`)
                            else if (t.kind === 'mock') nav.go('mock')
                            else nav.go('learn', t.topicId)
                          }}
                        >
                          Start
                        </button>
                      </>
                    )}
                    <span className="entry-meta">{t.estMinutes} min</span>
                  </span>
                </div>
              ))}
            </div>
          </Region>
        )
      })}

      <Region title="What this plan is not">
        <p className="prose-sm dim" style={{ marginTop: 12, maxWidth: '62ch' }}>
          It is not a syllabus completion schedule. It does not know how long the whole syllabus
          will take you, and a product that promises that on day one is guessing. It decides what
          to put in front of you tomorrow, which is the only question it has the evidence to answer.
        </p>
      </Region>
    </>
  )
}
