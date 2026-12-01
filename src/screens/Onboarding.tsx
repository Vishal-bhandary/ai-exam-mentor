import { useEffect, useRef, useState } from 'react'
import { PERSONAS } from '../data/personas'
import { QUESTIONS } from '../data/questions'
import { SUBJECTS, TOPIC_BY_ID } from '../data/curriculum'
import { track } from '../lib/analytics'
import type { Action } from '../lib/reducer'
import { Annotation, Tag } from '../components/ui'
import type { ExamId, PrepLevel, Profile, SubjectId } from '../types'

// ---------------------------------------------------------------------------
// Onboarding (spec §4).
//
// Seven steps, each asking one thing. Every step emits a completion event
// carrying time-on-step, which is what makes per-question drop-off computable
// — a single long form is faster to build and tells you nothing about where
// people quit.
//
// The diagnostic (step 6) is not a ranking. It exists to put real attempts on
// the record before the first recommendation, so that recommendation is
// derived rather than asserted. Spec §5 forbids invented performance data, and
// this is how the product avoids having any on day one.
// ---------------------------------------------------------------------------

const STEPS = ['welcome', 'exam', 'attempt', 'assessment', 'preferences', 'diagnostic', 'profile'] as const
type Step = (typeof STEPS)[number]

const EXAMS: Array<{ id: ExamId; name: string; note: string; available: boolean }> = [
  { id: 'upsc-cse', name: 'UPSC Civil Services', note: 'Prelims, Mains and the interview', available: true },
  { id: 'state-psc', name: 'State Public Service', note: 'State-level commissions', available: false },
  { id: 'ssc-cgl', name: 'SSC CGL', note: 'Combined Graduate Level', available: false },
  { id: 'banking', name: 'Banking', note: 'IBPS and SBI', available: false },
]

const PREFERENCES: Array<{ id: string; label: string; note: string }> = [
  { id: 'simple', label: 'Keep explanations simple', note: 'Plain language first, detail on request' },
  { id: 'detailed', label: 'Give me the full version', note: 'Standard depth, with the nuance' },
  { id: 'examples', label: 'Use examples', note: 'Concrete cases over abstractions' },
  { id: 'practice-first', label: 'Practice before theory', note: 'Attempt questions, then read' },
  { id: 'visual', label: 'Structure over prose', note: 'Grouped points rather than paragraphs' },
  { id: 'short-notes', label: 'Short revision notes', note: 'Condensed, for the second pass' },
]

const CHALLENGES = [
  'I do not know where to start',
  'I cannot keep a routine',
  'I forget what I studied',
  'My test scores swing wildly',
  'My answer writing is weak',
  'I have very little time',
]

/** Ten diagnostic questions spread across subjects, easiest first. */
function diagnosticSet() {
  const bySubject = new Map<string, typeof QUESTIONS>()
  for (const q of QUESTIONS) {
    const s = TOPIC_BY_ID[q.topicId]?.subject
    if (!s) continue
    const list = bySubject.get(s) ?? []
    list.push(q)
    bySubject.set(s, list)
  }
  const out: typeof QUESTIONS = []
  const order = ['Easy', 'Medium', 'Hard'] as const
  for (const d of order) {
    for (const [, list] of bySubject) {
      const pick = list.find((q) => q.difficulty === d && !out.includes(q))
      if (pick && out.length < 10) out.push(pick)
    }
  }
  return out.slice(0, 10)
}

export function Onboarding({ onDone }: { onDone: (a: Action) => void }) {
  const [step, setStep] = useState<Step>('welcome')
  const [name, setName] = useState('')
  const [examId, setExamId] = useState<ExamId>('upsc-cse')
  const [examYear, setExamYear] = useState(new Date().getFullYear() + 1)
  const [attempt, setAttempt] = useState<'first' | 'repeat'>('first')
  const [level, setLevel] = useState<PrepLevel>('Beginner')
  const [dailyHours, setDailyHours] = useState(4)
  const [syllabusDone, setSyllabusDone] = useState<Profile['syllabusDone']>('none')
  const [strong, setStrong] = useState<SubjectId[]>([])
  const [weak, setWeak] = useState<SubjectId[]>([])
  const [attemptedMocks, setAttemptedMocks] = useState(false)
  const [challenge, setChallenge] = useState(CHALLENGES[0]!)
  const [preferences, setPreferences] = useState<string[]>(['simple', 'examples'])

  const [qs] = useState(diagnosticSet)
  const [dx, setDx] = useState(0)
  const [dxAnswers, setDxAnswers] = useState<Array<{ id: string; correct: boolean }>>([])
  const dxStart = useRef(Date.now())

  const stepStart = useRef(Date.now())
  const started = useRef(false)
  const index = STEPS.indexOf(step)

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

  function advance(to: Step) {
    track({
      name: 'onboarding_step_completed',
      props: { step, step_index: index, ms_on_step: Date.now() - stepStart.current },
    })
    stepStart.current = Date.now()
    setStep(to)
  }

  const correct = dxAnswers.filter((a) => a.correct).length
  const diagnosticLevel: PrepLevel =
    dxAnswers.length === 0 ? level : correct >= 7 ? 'Advanced' : correct >= 4 ? 'Intermediate' : 'Beginner'

  const weakestSubject =
    weak[0] ?? SUBJECTS.find((s) => !strong.includes(s.id))?.id ?? 'polity'
  const firstTopic = Object.values(TOPIC_BY_ID)
    .filter((t) => t.subject === weakestSubject)
    .sort((a, b) => b.weight - a.weight)[0]

  function finish() {
    const profile: Profile = {
      name: name.trim() || 'Aspirant',
      examId, examYear, attempt,
      level: diagnosticLevel,
      dailyHours, syllabusDone, strong, weak, attemptedMocks, challenge, preferences,
      explanationLevel:
        preferences.includes('simple') ? 'beginner'
          : diagnosticLevel === 'Advanced' ? 'advanced' : 'standard',
    }
    track({
      name: 'onboarding_step_completed',
      props: { step, step_index: index, ms_on_step: Date.now() - stepStart.current },
    })
    onDone({ type: 'completeOnboarding', profile })
  }

  const toggle = <T,>(list: T[], v: T): T[] => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v])

  return (
    <div className="app" style={{ gridTemplateColumns: 'minmax(0,1fr)' }}>
      <div className="main">
        <header className="top">
          <div className="brand-mark" aria-hidden="true">M</div>
          <span className="wordmark">Mentor</span>
          <span className="top-label">Setting up</span>
        </header>

        <main className="page">
          <div className="onboard-wrap">
            <div className="progress-ticks" aria-hidden="true">
              {STEPS.map((s, i) => <span key={s} data-on={i <= index} />)}
            </div>

            {step === 'welcome' && (
              <div className="card onboard-step in">
                <h1>Your preparation deserves a mentor that remembers.</h1>
                <p className="prose muted" style={{ marginTop: 14 }}>
                  Seven questions. Three of them are one tap. At the end you will attempt ten
                  questions so that the first thing this product tells you about your preparation
                  is something it measured, not something it guessed.
                </p>
                <label className="field" style={{ marginTop: 26, maxWidth: 420 }}>
                  <span className="field-l">What should I call you?</span>
                  <input
                    className="input" value={name} autoFocus autoComplete="given-name"
                    onChange={(e) => setName(e.target.value)} placeholder="Your first name"
                  />
                </label>
                <button className="btn btn-primary btn-lg" onClick={() => advance('exam')}>Get started</button>

                <hr className="rule" />
                <h3>Or look around with someone else&rsquo;s data</h3>
                <p className="sm muted" style={{ marginTop: 8, maxWidth: '62ch' }}>
                  Three worked examples from the product spec. Loading one seeds their attempts and
                  study history, and everything the product then shows is computed from those
                  records. The interface says whose data you are looking at for as long as it is
                  loaded.
                </p>
                <div className="stack" style={{ marginTop: 14 }}>
                  {PERSONAS.filter((p) => p.featured).map((p) => (
                    <button key={p.id} className="item" onClick={() => onDone({ type: 'loadPersona', personaId: p.id })}>
                      <span className="grow">
                        <span className="item-t">{p.name}</span>
                        <span className="item-s">{p.challenge}</span>
                      </span>
                      <span className="tag">{p.level}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {step === 'exam' && (
              <div className="card onboard-step in">
                <h1>Which examination?</h1>
                <div className="stack" style={{ marginTop: 22 }}>
                  {EXAMS.map((e) => (
                    <button
                      key={e.id} className="item" aria-pressed={examId === e.id}
                      disabled={!e.available} onClick={() => setExamId(e.id)}
                    >
                      <span className="grow">
                        <span className="item-t">{e.name}</span>
                        <span className="item-s">{e.note}</span>
                      </span>
                      {!e.available && <span className="tag">Not in this build</span>}
                    </button>
                  ))}
                </div>
                <p className="xs faint" style={{ marginTop: 14, maxWidth: '58ch' }}>
                  Only the Civil Services content exists here. The others are listed because the
                  architecture is exam-agnostic, and greying them out is more honest than offering
                  a choice that leads nowhere.
                </p>
                <div className="row" style={{ marginTop: 22 }}>
                  <button className="btn btn-ghost" onClick={() => setStep('welcome')}>Back</button>
                  <button className="btn btn-primary btn-lg grow" onClick={() => advance('attempt')}>Continue</button>
                </div>
              </div>
            )}

            {step === 'attempt' && (
              <div className="card onboard-step in">
                <h1>Which attempt, and when?</h1>
                <label className="field" style={{ marginTop: 22, maxWidth: 340 }}>
                  <span className="field-l">Target year</span>
                  <select className="select" value={examYear} onChange={(e) => setExamYear(Number(e.target.value))}>
                    {[0, 1, 2, 3].map((o) => {
                      const y = new Date().getFullYear() + o
                      return <option key={y} value={y}>Civil Services {y}</option>
                    })}
                  </select>
                </label>
                <div className="field">
                  <span className="field-l">Is this your first attempt?</span>
                  <div className="chips">
                    {([['first', 'First attempt'], ['repeat', 'I have attempted before']] as const).map(([v, l]) => (
                      <button key={v} className="chip" aria-pressed={attempt === v} onClick={() => setAttempt(v)}>{l}</button>
                    ))}
                  </div>
                </div>
                <div className="field">
                  <span className="field-l">Where would you place yourself today?</span>
                  <div className="chips">
                    {(['Beginner', 'Intermediate', 'Advanced'] as const).map((l) => (
                      <button key={l} className="chip" aria-pressed={level === l} onClick={() => setLevel(l)}>{l}</button>
                    ))}
                  </div>
                  <p className="field-h" style={{ marginTop: 8 }}>
                    The diagnostic will check this. If it disagrees with you, it wins.
                  </p>
                </div>
                <div className="row" style={{ marginTop: 18 }}>
                  <button className="btn btn-ghost" onClick={() => setStep('exam')}>Back</button>
                  <button className="btn btn-primary btn-lg grow" onClick={() => advance('assessment')}>Continue</button>
                </div>
              </div>
            )}

            {step === 'assessment' && (
              <div className="card onboard-step in">
                <h1>Where are you now?</h1>
                <div className="field" style={{ marginTop: 22 }}>
                  <span className="field-l">How much of the syllabus have you covered?</span>
                  <div className="chips">
                    {([['none', 'Barely started'], ['partial', 'Some of it'], ['most', 'Most of it']] as const).map(([v, l]) => (
                      <button key={v} className="chip" aria-pressed={syllabusDone === v} onClick={() => setSyllabusDone(v)}>{l}</button>
                    ))}
                  </div>
                </div>
                <div className="field">
                  <span className="field-l">Hours a day, on a bad day rather than a good one</span>
                  <div className="chips">
                    {[3, 4, 5, 6, 7, 8].map((h) => (
                      <button key={h} className="chip" aria-pressed={dailyHours === h} onClick={() => setDailyHours(h)}>{h} hours</button>
                    ))}
                  </div>
                  <p className="field-h" style={{ marginTop: 8 }}>
                    Your daily plan is sized to this. A plan you cannot finish is the fastest way to
                    stop opening the app, so the number that helps is the honest one.
                  </p>
                </div>
                <div className="field">
                  <span className="field-l">Which subjects are you comfortable with?</span>
                  <div className="chips">
                    {SUBJECTS.map((s) => (
                      <button key={s.id} className="chip" aria-pressed={strong.includes(s.id)}
                        onClick={() => { setStrong(toggle(strong, s.id)); setWeak(weak.filter((w) => w !== s.id)) }}>
                        {s.short}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="field">
                  <span className="field-l">And which do you find difficult?</span>
                  <div className="chips">
                    {SUBJECTS.filter((s) => !strong.includes(s.id)).map((s) => (
                      <button key={s.id} className="chip" aria-pressed={weak.includes(s.id)} onClick={() => setWeak(toggle(weak, s.id))}>
                        {s.short}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="field">
                  <span className="field-l">Have you attempted mock tests before?</span>
                  <div className="chips">
                    {([[true, 'Yes'], [false, 'Not yet']] as const).map(([v, l]) => (
                      <button key={String(v)} className="chip" aria-pressed={attemptedMocks === v} onClick={() => setAttemptedMocks(v)}>{l}</button>
                    ))}
                  </div>
                </div>
                <div className="field">
                  <span className="field-l">What is actually getting in the way?</span>
                  <div className="chips">
                    {CHALLENGES.map((c) => (
                      <button key={c} className="chip" aria-pressed={challenge === c} onClick={() => setChallenge(c)}>{c}</button>
                    ))}
                  </div>
                </div>
                <div className="row" style={{ marginTop: 18 }}>
                  <button className="btn btn-ghost" onClick={() => setStep('attempt')}>Back</button>
                  <button className="btn btn-primary btn-lg grow" onClick={() => advance('preferences')}>Continue</button>
                </div>
              </div>
            )}

            {step === 'preferences' && (
              <div className="card onboard-step in">
                <h1>How do you like to be taught?</h1>
                <p className="muted" style={{ marginTop: 8 }}>Pick any that apply. You can change these later.</p>
                <div className="stack" style={{ marginTop: 20 }}>
                  {PREFERENCES.map((p) => (
                    <button key={p.id} className="item" aria-pressed={preferences.includes(p.id)}
                      onClick={() => setPreferences(toggle(preferences, p.id))}>
                      <span className="grow">
                        <span className="item-t">{p.label}</span>
                        <span className="item-s">{p.note}</span>
                      </span>
                      <span style={{ color: preferences.includes(p.id) ? 'var(--rose)' : 'var(--line-2)' }}>
                        {preferences.includes(p.id) ? '✓' : ''}
                      </span>
                    </button>
                  ))}
                </div>
                <div className="row" style={{ marginTop: 22 }}>
                  <button className="btn btn-ghost" onClick={() => setStep('assessment')}>Back</button>
                  <button
                    className="btn btn-primary btn-lg grow"
                    onClick={() => { track({ name: 'diagnostic_started', props: { question_count: qs.length } }); dxStart.current = Date.now(); advance('diagnostic') }}
                  >
                    Start the diagnostic
                  </button>
                </div>
              </div>
            )}

            {step === 'diagnostic' && (
              <DiagnosticStep
                questions={qs} index={dx}
                onAnswer={(id, isCorrect) => {
                  const next = [...dxAnswers, { id, correct: isCorrect }]
                  setDxAnswers(next)
                  if (dx + 1 >= qs.length) {
                    track({
                      name: 'diagnostic_completed',
                      props: { score: next.filter((a) => a.correct).length, of: qs.length, duration_ms: Date.now() - dxStart.current },
                    })
                    advance('profile')
                  } else setDx(dx + 1)
                }}
                onSkip={() => { track({ name: 'diagnostic_completed', props: { score: correct, of: dxAnswers.length, duration_ms: Date.now() - dxStart.current } }); advance('profile') }}
              />
            )}

            {step === 'profile' && (
              <div className="card onboard-step in">
                <h1>Here is what I have.</h1>
                <p className="muted" style={{ marginTop: 8, maxWidth: '58ch' }}>
                  {dxAnswers.length > 0
                    ? `Measured from ${dxAnswers.length} questions you just attempted, not from what you told me.`
                    : 'You skipped the diagnostic, so this is based on what you told me. It will re-rank as soon as you attempt questions.'}
                </p>

                <div className="grid-4" style={{ marginTop: 24 }}>
                  <div className="stat-row">
                    <div className="stat-n">{diagnosticLevel}</div>
                    <div className="stat-l">Starting level</div>
                    {dxAnswers.length > 0 && <div className="stat-note">{correct} of {dxAnswers.length} correct</div>}
                  </div>
                  <div className="stat-row">
                    <div className="stat-n">{dailyHours}h</div>
                    <div className="stat-l">Daily commitment</div>
                  </div>
                  <div className="stat-row">
                    <div className="stat-n">{examYear}</div>
                    <div className="stat-l">Target attempt</div>
                  </div>
                  <div className="stat-row">
                    <div className="stat-n">{weak.length || '—'}</div>
                    <div className="stat-l">Flagged as difficult</div>
                  </div>
                </div>

                {firstTopic && (
                  <Annotation>
                    <strong>First thing tomorrow: {firstTopic.name}.</strong> It is the
                    highest-yield topic in the subject you flagged as hardest, and nothing in your
                    record contradicts that yet. Once you have attempts down, this re-ranks on
                    measured accuracy instead.
                  </Annotation>
                )}

                <div className="tags" style={{ marginTop: 18 }}>
                  {strong.map((s) => <Tag key={s} tone="green">{SUBJECTS.find((x) => x.id === s)?.short} — comfortable</Tag>)}
                  {weak.map((s) => <Tag key={s} tone="red">{SUBJECTS.find((x) => x.id === s)?.short} — difficult</Tag>)}
                </div>

                <button className="btn btn-primary btn-lg" style={{ marginTop: 26 }} onClick={finish}>
                  Start my preparation
                </button>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  )
}

function DiagnosticStep({
  questions, index, onAnswer, onSkip,
}: {
  questions: typeof QUESTIONS
  index: number
  onAnswer: (id: string, correct: boolean) => void
  onSkip: () => void
}) {
  const q = questions[index]
  const [chosen, setChosen] = useState<number | null>(null)
  useEffect(() => setChosen(null), [index])
  if (!q) return null
  const topic = TOPIC_BY_ID[q.topicId]

  return (
    <div className="card onboard-step in">
      <div className="row-b" style={{ marginBottom: 6 }}>
        <h1 style={{ fontSize: '1.3rem' }}>Where are you starting from?</h1>
        <span className="sm faint num">{index + 1} of {questions.length}</span>
      </div>
      <p className="sm muted" style={{ marginBottom: 18 }}>
        Not a ranking. It puts real attempts on the record so the first thing I tell you is measured.
        {topic ? ` This one is ${topic.name}.` : ''}
      </p>

      <p className="stem">{q.stem}</p>
      <div className="opts">
        {q.options.map((opt, i) => (
          <button
            key={i} className="opt" disabled={chosen !== null}
            data-state={chosen === null ? undefined : i === q.answer ? 'correct' : i === chosen ? 'wrong' : 'muted'}
            onClick={() => { setChosen(i); window.setTimeout(() => onAnswer(q.id, i === q.answer), 650) }}
          >
            <span className="opt-k">{['A', 'B', 'C', 'D'][i]}</span>
            <span className="opt-txt">{opt}</span>
          </button>
        ))}
      </div>
      <button className="btn btn-ghost btn-sm" style={{ marginTop: 18 }} onClick={onSkip}>
        Skip the diagnostic
      </button>
    </div>
  )
}
