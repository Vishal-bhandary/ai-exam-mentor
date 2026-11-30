import { MAINS_BY_ID } from '../data/mains'
import { TOPIC_BY_ID } from '../data/syllabus'
import { topicAccuracy } from '../lib/planner'
import { vitals } from '../lib/store'
import type { LearnerState } from '../types'
import { BarChart, Card, Empty, Eyebrow, Heatmap, Meter, Stat } from './ui'

export function Progress({ state }: { state: LearnerState }) {
  const v = vitals(state)
  const acc = topicAccuracy(state.mcqAttempts)

  const ranked = Object.entries(acc)
    .filter(([, a]) => a.n >= 2)
    .sort((a, b) => a[1].acc - b[1].acc)

  const weakest = ranked.slice(0, 5)
  const chart = weakest.map(([id, a]) => ({
    label: TOPIC_BY_ID[id]?.name.split(' ').slice(0, 2).join(' ') ?? id,
    value: a.acc,
    tone: a.acc >= 0.6 ? 'var(--ok)' : a.acc >= 0.4 ? 'var(--warn)' : 'var(--bad)',
  }))

  if (state.mcqAttempts.length === 0 && state.mainsAttempts.length === 0) {
    return (
      <Empty
        title="Nothing to show yet"
        body="Finish a task on the Today tab and your accuracy by topic, answer-writing trend and consistency heatmap will appear here."
      />
    )
  }

  return (
    <div className="stack fade-in">
      <h1>Progress</h1>

      <div className="grid-4">
        <Stat label="Questions attempted" value={v.mcqAttempted} />
        <Stat
          label="Overall accuracy"
          value={`${Math.round(v.mcqAccuracy * 100)}%`}
          tone={v.mcqAccuracy >= 0.6 ? 'ok' : 'warn'}
        />
        <Stat label="Answers evaluated" value={v.mainsSubmitted} />
        <Stat label="Active days" value={state.streak.activeDates.length} sub={`longest streak ${state.streak.longest}`} />
      </div>

      <Card>
        <Eyebrow>Consistency</Eyebrow>
        <p className="xsmall faint" style={{ marginTop: 2, marginBottom: 12 }}>
          Last 14 weeks. One filled cell = at least one task completed that day.
        </p>
        <div style={{ overflowX: 'auto', paddingBottom: 4 }}>
          <Heatmap dates={state.streak.activeDates} />
        </div>
      </Card>

      {chart.length > 0 && (
        <Card>
          <Eyebrow>Weakest topics by rolling accuracy</Eyebrow>
          <p className="xsmall faint" style={{ marginTop: 2, marginBottom: 10 }}>
            Minimum two attempts. These drive what tomorrow&rsquo;s plan surfaces first.
          </p>
          <BarChart data={chart} />
        </Card>
      )}

      {state.mainsAttempts.length > 0 && (
        <Card>
          <Eyebrow>Answer writing</Eyebrow>
          <div className="stack" style={{ marginTop: 12, gap: 14 }}>
            {[...state.mainsAttempts].reverse().slice(0, 8).map((a, i) => {
              const q = MAINS_BY_ID[a.questionId]
              const pct = a.totalAwarded / a.totalMax
              return (
                <div key={`${a.questionId}-${i}`}>
                  <div className="row-between" style={{ marginBottom: 4 }}>
                    <span className="small" style={{ maxWidth: '72%' }}>
                      {q ? `${q.paper} · ${q.text.slice(0, 62)}…` : a.questionId}
                    </span>
                    <span className="xsmall num" style={{ color: pct >= 0.7 ? 'var(--ok)' : pct >= 0.45 ? 'var(--warn)' : 'var(--bad)' }}>
                      {a.totalAwarded}/{a.totalMax}
                    </span>
                  </div>
                  <Meter value={a.totalAwarded} max={a.totalMax} tone={pct >= 0.7 ? 'ok' : pct >= 0.45 ? 'warn' : 'bad'} />
                  <div className="xsmall faint" style={{ marginTop: 3 }}>
                    {new Date(a.at).toLocaleDateString()} · {a.wordCount} words · {a.engine}
                  </div>
                </div>
              )
            })}
          </div>
        </Card>
      )}
    </div>
  )
}
