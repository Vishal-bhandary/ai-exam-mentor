import { useEffect, useMemo, useReducer, useState } from 'react'
import { EventInspector } from './components/EventInspector'
import { MainsAnswer } from './components/MainsAnswer'
import { Onboarding } from './components/Onboarding'
import { PracticeMCQ } from './components/PracticeMCQ'
import { Progress } from './components/Progress'
import { Revision } from './components/Revision'
import { Today } from './components/Today'
import { Card, Eyebrow } from './components/ui'
import { getDistinctId, initAnalytics, track } from './lib/analytics'
import { isoDate, daysBetween } from './lib/srs'
import { loadState, reducer, saveState } from './lib/store'
import type { PlanTask } from './types'

type View =
  | { name: 'today' }
  | { name: 'progress' }
  | { name: 'about' }
  | { name: 'task'; task: PlanTask }

export function App() {
  const [state, dispatch] = useReducer(reducer, undefined, loadState)
  const [view, setView] = useState<View>({ name: 'today' })
  const [inspector, setInspector] = useState(false)
  const today = isoDate()

  // --- bootstrap -----------------------------------------------------------
  useEffect(() => {
    const id = getDistinctId()
    initAnalytics(id)
    const existing = loadState()
    const daysSince = existing.profile
      ? daysBetween(existing.createdAt.slice(0, 10), today)
      : 0
    track({
      name: 'app_opened',
      props: { is_first_open: existing.profile === null, days_since_signup: daysSince },
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => saveState(state), [state])

  useEffect(() => {
    if (state.profile) dispatch({ type: 'ensurePlan', date: today })
  }, [state.profile, today])

  const plan = state.plans[today]

  // Surface the revision count once per day, which is the hook the
  // notification-copy experiment in docs/experiments.md is written against.
  useEffect(() => {
    if (!plan) return
    const due = Object.values(state.srs).filter((c) => c.dueOn <= today).length
    if (due > 0) track({ name: 'revision_due_shown', props: { due_count: due } })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan?.date])

  const openTask = useMemo(
    () => (task: PlanTask) => {
      track({ name: 'task_started', props: { task_id: task.id, kind: task.kind, topic_id: task.topicId } })
      setView({ name: 'task', task })
    },
    [],
  )

  if (!state.profile) {
    return (
      <div className="shell">
        <Topbar view={view} setView={setView} minimal />
        <main className="main">
          <Onboarding onDone={(profile) => dispatch({ type: 'completeOnboarding', profile })} />
        </main>
      </div>
    )
  }

  return (
    <div className="shell">
      <Topbar view={view} setView={setView} streak={state.streak.current} />
      <main className="main">
        {view.name === 'today' && plan && (
          <Today state={state} plan={plan} onOpen={openTask} />
        )}

        {view.name === 'progress' && <Progress state={state} />}

        {view.name === 'about' && <About />}

        {view.name === 'task' && (
          <>
            <button className="btn btn-ghost btn-sm" style={{ marginBottom: 14 }} onClick={() => setView({ name: 'today' })}>
              ← Back to today
            </button>

            {view.task.kind === 'prelims' && (
              <PracticeMCQ
                ids={view.task.payloadIds}
                onAttempt={(attempt, recall) => dispatch({ type: 'recordMCQ', attempt, recall })}
                onFinish={() => {
                  dispatch({ type: 'completeTask', taskId: view.task.id, msSpent: 0 })
                  setView({ name: 'today' })
                }}
              />
            )}

            {view.task.kind === 'revision' && (
              <Revision
                state={state}
                onReview={(itemId, recall) => dispatch({ type: 'reviewCard', itemId, recall })}
                onFinish={() => {
                  dispatch({ type: 'completeTask', taskId: view.task.id, msSpent: 0 })
                  setView({ name: 'today' })
                }}
              />
            )}

            {view.task.kind === 'mains' && view.task.payloadIds[0] && (
              <MainsAnswer
                questionId={view.task.payloadIds[0]}
                onComplete={(attempt) => {
                  dispatch({ type: 'recordMains', attempt })
                  dispatch({ type: 'completeTask', taskId: view.task.id, msSpent: 0 })
                }}
              />
            )}

            {view.task.kind === 'concept' && (
              <ConceptBlock
                task={view.task}
                onDone={() => {
                  dispatch({ type: 'completeTask', taskId: view.task.id, msSpent: 0 })
                  setView({ name: 'today' })
                }}
              />
            )}
          </>
        )}
      </main>

      {inspector && <EventInspector onClose={() => setInspector(false)} />}
      {!inspector && (
        <button className="fab" onClick={() => setInspector(true)}>
          ◍ Event stream
        </button>
      )}
    </div>
  )
}

function Topbar({
  view,
  setView,
  streak,
  minimal,
}: {
  view: View
  setView: (v: View) => void
  streak?: number
  minimal?: boolean
}) {
  return (
    <header className="topbar">
      <div className="brand">
        <span className="brand-mark" aria-hidden="true">M</span>
        <span>Mentor</span>
        <span className="brand-sub">· UPSC CSE</span>
      </div>
      {!minimal && (
        <nav className="nav" aria-label="Main">
          <button aria-current={view.name === 'today' ? 'page' : undefined} onClick={() => setView({ name: 'today' })}>
            Today
          </button>
          <button aria-current={view.name === 'progress' ? 'page' : undefined} onClick={() => setView({ name: 'progress' })}>
            Progress
          </button>
          <button aria-current={view.name === 'about' ? 'page' : undefined} onClick={() => setView({ name: 'about' })}>
            How it works
          </button>
          {typeof streak === 'number' && streak > 0 && (
            <span className="badge badge-ok" style={{ alignSelf: 'center', marginLeft: 6 }}>
              {streak}d
            </span>
          )}
        </nav>
      )}
    </header>
  )
}

function ConceptBlock({ task, onDone }: { task: PlanTask; onDone: () => void }) {
  return (
    <div className="stack fade-in">
      <Card>
        <Eyebrow>Concept block</Eyebrow>
        <h1 style={{ marginTop: 6 }}>{task.title}</h1>
        <p className="dim small" style={{ marginTop: 8 }}>
          This slot is where a curated note or a short explainer would sit. In the MVP it is a
          timer and a prompt, because building a content pipeline before proving the practice loop
          retains anyone is the wrong order of work — that reasoning is written up in{' '}
          <code className="mono">docs/PRD.md</code> under &ldquo;What we deliberately did not build&rdquo;.
        </p>
        <div className="callout" style={{ marginTop: 14 }}>
          Spend {task.estMinutes} minutes on your own material for this topic, then mark it done.
          The planner only needs the signal that you touched it.
        </div>
        <button className="btn btn-primary btn-block" style={{ marginTop: 16 }} onClick={onDone}>
          Mark complete
        </button>
      </Card>
    </div>
  )
}

function About() {
  return (
    <div className="stack fade-in" style={{ maxWidth: 720 }}>
      <h1>How this works</h1>
      <Card>
        <Eyebrow>The loop</Eyebrow>
        <p className="small dim" style={{ marginTop: 8 }}>
          Every day the planner reads three signals — revision debt scheduled by SM-2, your rolling
          accuracy per topic, and the papers you flagged at onboarding — and produces a plan sized
          to the time budget you committed to. Finishing any task extends the streak. Getting a
          question wrong puts it back in the revision queue on an interval that adapts to how often
          you lapse on it.
        </p>
      </Card>
      <Card>
        <Eyebrow>How answers are scored</Eyebrow>
        <p className="small dim" style={{ marginTop: 8 }}>
          Every Mains question carries a published, weighted rubric. By default your answer is
          scored by a transparent offline engine that measures concept coverage against that rubric,
          structure, directive alignment and word discipline. It does not read your argument, and
          the result says so. With an evaluation endpoint configured, the same rubric is sent to
          Claude Opus 5.5 instead.
        </p>
      </Card>
      <Card>
        <Eyebrow>What is measured</Eyebrow>
        <p className="small dim" style={{ marginTop: 8 }}>
          Open the event stream in the bottom-right corner. Every event this product emits is
          declared in one file with a typed property shape, so a funnel built on it cannot silently
          break when a property is renamed. The funnel, retention and cohort SQL built on these
          events lives in a companion repository.
        </p>
      </Card>
      <Card>
        <Eyebrow>Honest limitations</Eyebrow>
        <ul className="small dim" style={{ marginTop: 8, paddingLeft: 18 }}>
          <li style={{ marginBottom: 6 }}>
            The question bank is LLM-generated and not reviewed by a subject expert. Do not prepare
            from it.
          </li>
          <li style={{ marginBottom: 6 }}>
            All state is local to this browser. Clearing site data resets everything; there is no
            account and no sync.
          </li>
          <li style={{ marginBottom: 6 }}>
            The offline scorer is a lexical proxy for examiner judgement, not a substitute for it.
          </li>
        </ul>
      </Card>
    </div>
  )
}
