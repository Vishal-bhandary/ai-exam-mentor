import type { DayPlan, LearnerState, PlanTask } from '../types'
import { planProgress } from '../lib/planner'
import { vitals } from '../lib/store'
import { Badge, Card, Eyebrow, Meter, Stat } from './ui'

const ICON: Record<PlanTask['kind'], string> = {
  revision: '↻',
  concept: '§',
  prelims: '?',
  mains: '✎',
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

  return (
    <div className="stack fade-in">
      <div>
        <h1>
          {greeting}, {name}.
        </h1>
        <p className="dim small" style={{ marginTop: 4 }}>
          {p.done === p.total && p.total > 0
            ? `Today's plan is done. ${state.streak.current}-day streak intact.`
            : p.done === 0
              ? `${p.total} tasks today — about ${plan.tasks.reduce((a, t) => a + t.estMinutes, 0)} minutes.`
              : `${p.total - p.done} of ${p.total} left — about ${plan.tasks.filter((t) => !t.done).reduce((a, t) => a + t.estMinutes, 0)} minutes.`}
        </p>
      </div>

      <div className="grid-4">
        <Stat
          label="Streak"
          value={state.streak.current}
          sub={state.streak.longest > state.streak.current ? `best ${state.streak.longest}` : 'days in a row'}
          tone={state.streak.current > 0 ? 'ok' : undefined}
        />
        <Stat
          label="Prelims accuracy"
          value={v.mcqAttempted === 0 ? '—' : `${Math.round(v.mcqAccuracy * 100)}%`}
          sub={`${v.mcqAttempted} attempted`}
          tone={v.mcqAccuracy >= 0.6 ? 'ok' : v.mcqAttempted > 0 ? 'warn' : undefined}
        />
        <Stat
          label="Answers evaluated"
          value={v.mainsSubmitted}
          sub={v.mainsSubmitted > 0 ? `avg ${Math.round(v.mainsAverage * 100)}% of rubric` : 'none yet'}
          tone={v.mainsSubmitted > 0 ? 'ok' : undefined}
        />
        <Stat
          label="Revision due"
          value={v.revisionDue}
          sub="cards scheduled"
          tone={v.revisionDue > 10 ? 'bad' : v.revisionDue > 0 ? 'warn' : 'ok'}
        />
      </div>

      <Card>
        <div className="row-between" style={{ marginBottom: 12 }}>
          <div>
            <Eyebrow>Today&rsquo;s plan</Eyebrow>
            <p className="xsmall faint" style={{ marginTop: 2 }}>
              Built from your revision debt, weakest topics and stated weak papers.
            </p>
          </div>
          <Badge tone={p.pct === 100 ? 'ok' : 'muted'}>
            {p.done}/{p.total}
          </Badge>
        </div>
        <Meter value={p.done} max={p.total} tone={p.pct === 100 ? 'ok' : undefined} />

        <div className="stack" style={{ marginTop: 14, gap: 10 }}>
          {plan.tasks.map((t) => (
            <button key={t.id} className="task" data-done={t.done} onClick={() => onOpen(t)} disabled={t.done}>
              <div className="task-icon">{ICON[t.kind]}</div>
              <div className="grow">
                <div className="task-title">{t.title}</div>
                <div className="task-sub">{t.subtitle}</div>
              </div>
              <div className="xsmall faint num" style={{ flex: 'none', paddingTop: 2 }}>
                {t.done ? 'done' : `${t.estMinutes} min`}
              </div>
            </button>
          ))}
        </div>
      </Card>

      {!v.isActivated && (
        <Card tight>
          <Eyebrow>Getting started</Eyebrow>
          <p className="small dim" style={{ marginTop: 6 }}>
            You are counted as activated once you have attempted 5 prelims questions
            <strong style={{ color: 'var(--text)' }}> and </strong>
            had one Mains answer evaluated. That pair is the strongest predictor of day-7 return
            in the cohort analysis — it is the point where the product has shown you both of the
            things it does.
          </p>
          <div className="row" style={{ gap: 16, marginTop: 10 }}>
            <div className="grow">
              <div className="xsmall faint">Prelims {Math.min(v.mcqAttempted, 5)}/5</div>
              <Meter value={Math.min(v.mcqAttempted, 5)} max={5} tone={v.mcqAttempted >= 5 ? 'ok' : 'warn'} />
            </div>
            <div className="grow">
              <div className="xsmall faint">Mains {Math.min(v.mainsSubmitted, 1)}/1</div>
              <Meter value={Math.min(v.mainsSubmitted, 1)} max={1} tone={v.mainsSubmitted >= 1 ? 'ok' : 'warn'} />
            </div>
          </div>
        </Card>
      )}
    </div>
  )
}
