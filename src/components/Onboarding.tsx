import { useEffect, useRef, useState } from 'react'
import type { OnboardingProfile, Paper } from '../types'
import { track } from '../lib/analytics'
import { Annotation } from './ui'

// Three steps, one question each. Every step emits a completion event carrying
// time-on-step, which is what makes per-question drop-off computable. A single
// long form would be quicker to build and would tell us nothing about where
// people quit.

const STEPS = ['identity', 'commitment', 'diagnosis'] as const
type Step = (typeof STEPS)[number]

const PAPERS: Array<{ id: Paper; label: string; hint: string }> = [
  { id: 'GS1', label: 'General Studies I', hint: 'History, geography, society' },
  { id: 'GS2', label: 'General Studies II', hint: 'Polity, governance, international relations' },
  { id: 'GS3', label: 'General Studies III', hint: 'Economy, environment, science and technology' },
  { id: 'GS4', label: 'General Studies IV', hint: 'Ethics, integrity and aptitude' },
  { id: 'CSAT', label: 'CSAT', hint: 'Comprehension and aptitude' },
]

const BUDGETS = [
  { v: 30 as const, label: 'Half an hour', detail: 'Five prelims questions and your revision. No answer writing.' },
  { v: 60 as const, label: 'An hour', detail: 'Ten prelims questions, one written answer, revision.' },
  { v: 120 as const, label: 'Two hours', detail: 'Fifteen prelims questions, one written answer, a longer revision block.' },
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
    const onLeave = () =>
      track({ name: 'onboarding_abandoned', props: { last_step: step, step_index: STEPS.indexOf(step) } })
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
    if (to === 'done') onDone({ name: name.trim() || 'Aspirant', attemptYear, dailyMinutes, stage, weakPapers })
    else setStep(to)
  }

  return (
    <div style={{ maxWidth: 560, margin: '7vh auto 0', padding: '0 24px' }}>
      <div className="progress-ticks" aria-hidden="true">
        {STEPS.map((s, i) => (
          <span key={s} data-on={i <= index} />
        ))}
      </div>

      {step === 'identity' && (
        <div className="written">
          <h1>Let&rsquo;s set up your sheet.</h1>
          <p className="dim" style={{ marginTop: 8, marginBottom: 30 }}>
            Three questions. Everything stays in this browser — nothing is sent anywhere.
          </p>

          <label className="field">
            <span className="field-label">What should I call you?</span>
            <input
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your first name"
              autoFocus
              autoComplete="given-name"
            />
          </label>

          <label className="field">
            <span className="field-label">Which attempt are you preparing for?</span>
            <select className="select" value={attemptYear} onChange={(e) => setAttemptYear(Number(e.target.value))}>
              {[0, 1, 2, 3].map((o) => {
                const y = new Date().getFullYear() + o
                return (
                  <option key={y} value={y}>
                    Civil Services {y}
                  </option>
                )
              })}
            </select>
          </label>

          <div className="field">
            <span className="field-label">Where are you in this?</span>
            <div className="choices">
              {(
                [
                  ['first-attempt', 'First attempt'],
                  ['repeater', 'Preparing again'],
                  ['working-professional', 'Alongside a job'],
                ] as const
              ).map(([v, l]) => (
                <button key={v} type="button" className="choice" aria-pressed={stage === v} onClick={() => setStage(v)}>
                  {l}
                </button>
              ))}
            </div>
          </div>

          <button className="btn btn-ink btn-lg btn-block" style={{ marginTop: 14 }} onClick={() => advance('commitment')}>
            Continue
          </button>
        </div>
      )}

      {step === 'commitment' && (
        <div className="written">
          <h1>How much time, honestly?</h1>
          <p className="dim" style={{ marginTop: 8, marginBottom: 26 }}>
            Pick the number you will hit on a bad day, not a good one. The sheet is sized to this,
            and a sheet you cannot finish is the fastest way to stop opening it.
          </p>

          {BUDGETS.map((b) => (
            <button
              key={b.v}
              type="button"
              className="pick"
              aria-pressed={dailyMinutes === b.v}
              onClick={() => setDailyMinutes(b.v)}
            >
              <span>
                <span className="pick-title">{b.label}</span>
                <span className="pick-sub">{b.detail}</span>
              </span>
            </button>
          ))}

          <div className="inline" style={{ marginTop: 26 }}>
            <button className="btn btn-quiet" onClick={() => setStep('identity')}>
              Back
            </button>
            <button className="btn btn-ink btn-lg grow" onClick={() => advance('diagnosis')}>
              Continue
            </button>
          </div>
        </div>
      )}

      {step === 'diagnosis' && (
        <div className="written">
          <h1>Which papers worry you?</h1>
          <p className="dim" style={{ marginTop: 8, marginBottom: 26 }}>
            Pick any number, or none. This only seeds your first week — after that your actual
            accuracy decides what comes up.
          </p>

          {PAPERS.map((p) => {
            const on = weakPapers.includes(p.id)
            return (
              <button
                key={p.id}
                type="button"
                className="pick"
                aria-pressed={on}
                onClick={() => setWeakPapers((w) => (on ? w.filter((x) => x !== p.id) : [...w, p.id]))}
              >
                <span>
                  <span className="pick-title">{p.label}</span>
                  <span className="pick-sub">{p.hint}</span>
                </span>
                <span style={{ color: on ? 'var(--red-pen)' : 'var(--rule-strong)', fontSize: 15 }}>
                  {on ? '✓' : ''}
                </span>
              </button>
            )
          })}

          <Annotation pen="blue">
            <strong>Why this is three screens and not one.</strong> Each step emits a completion
            event carrying time-on-step, so drop-off is attributable to a specific question rather
            than to &ldquo;the form&rdquo;.
          </Annotation>

          <div className="inline" style={{ marginTop: 20 }}>
            <button className="btn btn-quiet" onClick={() => setStep('commitment')}>
              Back
            </button>
            <button className="btn btn-ink btn-lg grow" onClick={() => advance('done')}>
              Build my first sheet
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
