import { useEffect, useRef, useState } from 'react'
import type { OnboardingProfile, Paper } from '../types'
import { track } from '../lib/analytics'
import { Callout, Card, Eyebrow } from './ui'

// ---------------------------------------------------------------------------
// Onboarding.
//
// Three steps, each one question. Every step fires a completion event with the
// time spent on it, which is what makes the per-step drop-off in the
// `mentor-analytics` funnel computable. A single long form would be faster to
// build and would tell us nothing about where people quit.
// ---------------------------------------------------------------------------

const STEPS = ['identity', 'commitment', 'diagnosis'] as const
type Step = (typeof STEPS)[number]

const PAPERS: Array<{ id: Paper; label: string; hint: string }> = [
  { id: 'GS1', label: 'GS I', hint: 'History, Geography, Society' },
  { id: 'GS2', label: 'GS II', hint: 'Polity, Governance, IR' },
  { id: 'GS3', label: 'GS III', hint: 'Economy, Environment, S&T' },
  { id: 'GS4', label: 'GS IV', hint: 'Ethics' },
  { id: 'CSAT', label: 'CSAT', hint: 'Aptitude' },
]

export function Onboarding({ onDone }: { onDone: (p: OnboardingProfile) => void }) {
  const [step, setStep] = useState<Step>('identity')
  const [name, setName] = useState('')
  const [attemptYear, setAttemptYear] = useState(new Date().getFullYear() + 1)
  const [dailyMinutes, setDailyMinutes] = useState<30 | 60 | 120>(60)
  const [stage, setStage] = useState<OnboardingProfile['stage']>('first-attempt')
  const [weakPapers, setWeakPapers] = useState<Paper[]>([])
  const stepStart = useRef(Date.now())
  const started = useRef(false)

  useEffect(() => {
    if (!started.current) {
      started.current = true
      track({ name: 'onboarding_started', props: {} })
    }
    // Fire the abandonment event if the tab closes mid-flow. This is what
    // separates "drop-off" from "still thinking about it" in the funnel.
    const onLeave = () => {
      track({ name: 'onboarding_abandoned', props: { last_step: step, step_index: STEPS.indexOf(step) } })
    }
    window.addEventListener('beforeunload', onLeave)
    return () => window.removeEventListener('beforeunload', onLeave)
  }, [step])

  const index = STEPS.indexOf(step)

  function advance(to: Step | 'done') {
    track({
      name: 'onboarding_step_completed',
      props: { step, step_index: index, ms_on_step: Date.now() - stepStart.current },
    })
    stepStart.current = Date.now()
    if (to === 'done') {
      onDone({ name: name.trim() || 'Aspirant', attemptYear, dailyMinutes, stage, weakPapers })
    } else {
      setStep(to)
    }
  }

  return (
    <div style={{ maxWidth: 560, margin: '4vh auto 0' }} className="fade-in">
      <div className="row" style={{ gap: 6, marginBottom: 20 }}>
        {STEPS.map((s, i) => (
          <div
            key={s}
            className="grow meter"
            style={{ opacity: i <= index ? 1 : 0.4 }}
            aria-hidden="true"
          >
            <span style={{ width: i <= index ? '100%' : '0%' }} />
          </div>
        ))}
      </div>

      {step === 'identity' && (
        <Card>
          <Eyebrow>Step 1 of 3</Eyebrow>
          <h1 style={{ marginTop: 6 }}>Let&rsquo;s set up your prep.</h1>
          <p className="dim small" style={{ marginTop: 8 }}>
            Three questions. Everything stays on this device — nothing is sent to a server.
          </p>
          <div className="stack" style={{ marginTop: 20 }}>
            <div className="field">
              <label className="label" htmlFor="ob-name">What should I call you?</label>
              <input
                id="ob-name"
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your first name"
                autoFocus
                autoComplete="given-name"
              />
            </div>
            <div className="field">
              <label className="label" htmlFor="ob-year">Which attempt are you targeting?</label>
              <select
                id="ob-year"
                className="select"
                value={attemptYear}
                onChange={(e) => setAttemptYear(Number(e.target.value))}
              >
                {[0, 1, 2, 3].map((o) => {
                  const y = new Date().getFullYear() + o
                  return <option key={y} value={y}>CSE {y}</option>
                })}
              </select>
            </div>
            <div className="field">
              <span className="label">Where are you in the journey?</span>
              <div className="chips">
                {([
                  ['first-attempt', 'First attempt'],
                  ['repeater', 'Repeating'],
                  ['working-professional', 'Working professional'],
                ] as const).map(([v, l]) => (
                  <button key={v} type="button" className="chip" aria-pressed={stage === v} onClick={() => setStage(v)}>
                    {l}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <button className="btn btn-primary btn-lg btn-block" style={{ marginTop: 22 }} onClick={() => advance('commitment')}>
            Continue
          </button>
        </Card>
      )}

      {step === 'commitment' && (
        <Card>
          <Eyebrow>Step 2 of 3</Eyebrow>
          <h1 style={{ marginTop: 6 }}>How much time, honestly?</h1>
          <p className="dim small" style={{ marginTop: 8 }}>
            Pick the number you will hit on a bad day, not a good one. The plan is sized to this,
            and an unfinishable plan is the fastest way to quit.
          </p>
          <div className="stack" style={{ marginTop: 20 }}>
            {([
              [30, '30 minutes', '5 prelims questions + revision. No answer writing.'],
              [60, '1 hour', '10 prelims questions + one Mains answer + revision.'],
              [120, '2 hours', '15 prelims questions + one Mains answer + extended revision.'],
            ] as const).map(([v, l, d]) => (
              <button
                key={v}
                type="button"
                className="task"
                data-done="false"
                aria-pressed={dailyMinutes === v}
                onClick={() => setDailyMinutes(v)}
                style={dailyMinutes === v ? { borderColor: 'var(--accent-line)', background: 'var(--accent-soft)' } : undefined}
              >
                <div className="task-icon">{v === 30 ? '◔' : v === 60 ? '◑' : '●'}</div>
                <div className="grow">
                  <div className="task-title">{l}</div>
                  <div className="task-sub">{d}</div>
                </div>
              </button>
            ))}
          </div>
          <div className="row" style={{ marginTop: 22, gap: 10 }}>
            <button className="btn btn-ghost" onClick={() => setStep('identity')}>Back</button>
            <button className="btn btn-primary btn-lg grow" onClick={() => advance('diagnosis')}>Continue</button>
          </div>
        </Card>
      )}

      {step === 'diagnosis' && (
        <Card>
          <Eyebrow>Step 3 of 3</Eyebrow>
          <h1 style={{ marginTop: 6 }}>Which papers worry you most?</h1>
          <p className="dim small" style={{ marginTop: 8 }}>
            Pick any number. This only seeds the first week — after that your actual accuracy
            decides what the plan surfaces.
          </p>
          <div className="stack" style={{ marginTop: 20 }}>
            {PAPERS.map((p) => {
              const on = weakPapers.includes(p.id)
              return (
                <button
                  key={p.id}
                  type="button"
                  className="task"
                  data-done="false"
                  aria-pressed={on}
                  onClick={() => setWeakPapers((w) => (on ? w.filter((x) => x !== p.id) : [...w, p.id]))}
                  style={on ? { borderColor: 'var(--accent-line)', background: 'var(--accent-soft)' } : undefined}
                >
                  <div className="task-icon">{on ? '✓' : ''}</div>
                  <div className="grow">
                    <div className="task-title">{p.label}</div>
                    <div className="task-sub">{p.hint}</div>
                  </div>
                </button>
              )
            })}
          </div>
          <Callout>
            <strong>Why this is three screens and not one.</strong> Each step emits a
            <code className="mono"> onboarding_step_completed </code> event with time-on-step, so the
            drop-off is attributable to a specific question rather than to &ldquo;the form&rdquo;.
          </Callout>
          <div className="row" style={{ marginTop: 18, gap: 10 }}>
            <button className="btn btn-ghost" onClick={() => setStep('commitment')}>Back</button>
            <button className="btn btn-primary btn-lg grow" onClick={() => advance('done')}>
              Build my plan
            </button>
          </div>
        </Card>
      )}
    </div>
  )
}
