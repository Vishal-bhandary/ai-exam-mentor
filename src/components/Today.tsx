import type { DayPlan, LearnerState, PlanTask } from '../types'
import { planProgress } from '../lib/planner'
import { vitals } from '../lib/store'
import { Annotation, Gauge, Region, Vital } from './ui'

// The glyph that hangs in the margin beside each task, in the reading face.
const GLYPH: Record<PlanTask['kind'], string> = {
  revision: '↻',
  concept: '§',
  prelims: '?',
  mains: '¶',
}

export function Today({
  state,
  plan,
  onOpen,
}: {
  state: LearnerState
  plan: DayPlan
  onOpen: (task: PlanTask) => void
}) {
  const v = vitals(state)
  const p = planProgress(plan)
  const name = state.profile?.name ?? 'there'
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
  const minutesLeft = plan.tasks.filter((t) => !t.done).reduce((a, t) => a + t.estMinutes, 0)

  return (
    <>
      <div className="page-head">
        <h1>
          {greeting}, {name}.
        </h1>
        <p>
          {p.total === 0
            ? 'Nothing scheduled today.'
            : p.done === p.total
              ? `Everything on today's sheet is done. That is ${state.streak.current} day${state.streak.current === 1 ? '' : 's'} in a row.`
              : `${p.total - p.done} of ${p.total} left, about ${minutesLeft} minutes.`}
        </p>
      </div>

      <section className="region">
        <div className="vitals">
          <Vital
            n={state.streak.current}
            label="Day streak"
            note={state.streak.longest > state.streak.current ? `best ${state.streak.longest}` : undefined}
          />
          <Vital
            n={v.mcqAttempted === 0 ? '—' : `${Math.round(v.mcqAccuracy * 100)}%`}
            label="Prelims accuracy"
            note={`${v.mcqAttempted} attempted`}
          />
          <Vital
            n={v.mainsSubmitted}
            label="Answers marked"
            note={v.mainsSubmitted > 0 ? `${Math.round(v.mainsAverage * 100)}% of rubric` : undefined}
          />
          <Vital n={v.revisionDue} label="Revision due" note={v.revisionDue > 0 ? 'questions waiting' : undefined} />
        </div>
      </section>

      <Region
        title="Today"
        note="Ordered by revision debt, then measured weakness, then syllabus yield."
        aside={
          <span className="num faint" style={{ fontSize: 13 }}>
            {p.done}/{p.total}
          </span>
        }
      >
        <div className="row-list">
          {plan.tasks.map((t) => (
            <button
              key={t.id}
              className="entry"
              data-done={t.done}
              onClick={() => onOpen(t)}
              disabled={t.done}
            >
              <span className="entry-glyph" aria-hidden="true">
                {t.done ? '✓' : GLYPH[t.kind]}
              </span>
              <span>
                <span className="entry-title">{t.title}</span>
                <span className="entry-sub">{t.subtitle}</span>
              </span>
              <span className="entry-meta">{t.done ? 'done' : `${t.estMinutes} min`}</span>
            </button>
          ))}
        </div>
      </Region>

      {!v.isActivated && (
        <Region title="Before this product can prove anything to you">
          <Annotation>
            Two things, and the order does not matter: five prelims questions, and one answer put
            through the marker. Learners who do both inside two days come back at roughly twice the
            rate of learners who only do the quiz. That is the whole bet.
          </Annotation>
          <div className="cols-2" style={{ marginTop: 20 }}>
            <div>
              <div className="between" style={{ marginBottom: 7 }}>
                <span className="small">Prelims questions</span>
                <span className="small num faint">{Math.min(v.mcqAttempted, 5)} of 5</span>
              </div>
              <Gauge value={Math.min(v.mcqAttempted, 5)} max={5} tone={v.mcqAttempted >= 5 ? 'green' : 'red'} />
            </div>
            <div>
              <div className="between" style={{ marginBottom: 7 }}>
                <span className="small">Answer marked</span>
                <span className="small num faint">{Math.min(v.mainsSubmitted, 1)} of 1</span>
              </div>
              <Gauge value={Math.min(v.mainsSubmitted, 1)} max={1} tone={v.mainsSubmitted >= 1 ? 'green' : 'red'} />
            </div>
          </div>
        </Region>
      )}
    </>
  )
}
