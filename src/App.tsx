import { useEffect, useMemo, useReducer, useState } from 'react'
import { EventInspector } from './components/EventInspector'
import { MainsAnswer } from './components/MainsAnswer'
import { Onboarding } from './components/Onboarding'
import { PracticeMCQ } from './components/PracticeMCQ'
import { Progress } from './components/Progress'
import { Revision } from './components/Revision'
import { Today } from './components/Today'
import { Annotation, Region } from './components/ui'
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
        <main className="sheet">
          <Onboarding onDone={(profile) => dispatch({ type: 'completeOnboarding', profile })} />
        </main>
      </div>
    )
  }

  return (
    <div className="shell">
      <Topbar view={view} setView={setView} streak={state.streak.current} />
      <main className="sheet">
        {view.name === 'today' && plan && (
          <Today state={state} plan={plan} onOpen={openTask} />
        )}

        {view.name === 'progress' && <Progress state={state} />}

        {view.name === 'about' && <About />}

        {view.name === 'task' && (
          <>
            <button className="btn btn-quiet btn-sm" style={{ margin: '26px 0 0 26px' }} onClick={() => setView({ name: 'today' })}>
              Back to today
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
        <button className="ledger-toggle" onClick={() => setInspector(true)}>
          Event stream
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
      <span className="wordmark">Mentor</span>
      <span className="topbar-exam">Civil Services Examination</span>
      {!minimal && (
        <>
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
          </nav>
          {typeof streak === 'number' && streak > 0 && (
            <span className="streak-mark" title={`${streak}-day streak`}>
              {streak}d
            </span>
          )}
        </>
      )}
    </header>
  )
}

function ConceptBlock({ task, onDone }: { task: PlanTask; onDone: () => void }) {
  return (
    <Region title={task.title} note="Concept block">
      <p className="prose dim" style={{ marginTop: 16 }}>
        This slot is where a curated note or a short explainer belongs. In this version it is a
        prompt and a timer, because building a content pipeline before the practice loop has shown
        it retains anyone is the wrong order of work. That reasoning is written up in{' '}
        <code className="mono">docs/PRD.md</code>.
      </p>
      <Annotation pen="blue">
        Spend {task.estMinutes} minutes on your own material for this topic, then mark it done. The
        planner only needs to know you touched it.
      </Annotation>
      <button className="btn btn-ink btn-lg" style={{ marginTop: 10 }} onClick={onDone}>
        Mark it done
      </button>
    </Region>
  )
}

function About() {
  return (
    <>
      <div className="page-head">
        <h1>How this works</h1>
        <p>Four things worth knowing before you trust anything it tells you.</p>
      </div>

      <Region title="The loop">
        <p className="prose dim" style={{ marginTop: 14 }}>
          Each morning the planner reads three things: revision you owe, scheduled by SM-2; your
          rolling accuracy by topic; and the papers you flagged when you set up. It builds a sheet
          sized to the time you committed to. Finishing anything on it keeps your streak. Getting a
          question wrong puts it back in the queue on an interval that adapts to how often you lose
          that particular item.
        </p>
      </Region>

      <Region title="How answers are marked">
        <p className="prose dim" style={{ marginTop: 14 }}>
          Every Mains question carries a published, weighted rubric, and you see it before you
          write. By default your answer is marked by a transparent offline scorer that measures
          concept coverage against that rubric, structure, directive alignment and word discipline.
          It does not read your argument, and the result says so. With an evaluation endpoint
          configured, the same rubric goes to Claude Opus 5.5 instead.
        </p>
      </Region>

      <Region title="What is measured">
        <p className="prose dim" style={{ marginTop: 14 }}>
          Open the event stream in the bottom corner. Every event this product emits is declared in
          one file with a typed property shape, so a funnel built on it cannot quietly break when a
          property is renamed. The funnel, retention and cohort SQL built on these events lives in
          a companion repository.
        </p>
      </Region>

      <Region title="What is wrong with it">
        <ul className="prose dim" style={{ marginTop: 14, paddingLeft: 20 }}>
          <li style={{ marginBottom: 9 }}>
            The question bank was generated by a language model and has not been reviewed by a
            subject expert. It is good enough to exercise the loop and not good enough to prepare
            from.
          </li>
          <li style={{ marginBottom: 9 }}>
            Everything lives in this browser. Clear your site data and it is gone. There is no
            account and no sync.
          </li>
          <li>
            The offline scorer is a lexical proxy for an examiner&rsquo;s judgement, not a
            substitute for one.
          </li>
        </ul>
      </Region>
    </>
  )
}
