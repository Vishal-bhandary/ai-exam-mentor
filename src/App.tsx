import { useEffect, useMemo, useReducer, useState } from 'react'
import { EventInspector } from './components/EventInspector'
import { Dashboard } from './screens/Dashboard'
import { Learn } from './screens/Learn'
import { Library } from './screens/Library'
import { Mentor } from './screens/Mentor'
import { MockTests } from './screens/MockTests'
import { Onboarding } from './screens/Onboarding'
import { Performance } from './screens/Performance'
import { Practice } from './screens/Practice'
import { Profile } from './screens/Profile'
import { Revision } from './screens/Revision'
import { StudyPlan } from './screens/StudyPlan'
import { WriteAnswer } from './screens/WriteAnswer'
import { getDistinctId, initAnalytics, track } from './lib/analytics'
import { dueItems, ensurePlan, loadState, saveState, vitals } from './lib/session'
import { isoDate, daysBetween } from './lib/srs'
import { PERSONA_BY_ID } from './data/personas'
import { reducer, type Action } from './lib/reducer'
import type { AppState } from './types'

export type Route =
  | 'dashboard' | 'mentor' | 'plan' | 'learn' | 'practice'
  | 'mock' | 'revision' | 'performance' | 'library' | 'profile'

export interface Nav {
  go: (route: Route, arg?: string) => void
  route: Route
  arg?: string
}

const DESTINATIONS: Array<{ id: Route; label: string; glyph: string; group: 'study' | 'review' | 'you' }> = [
  { id: 'dashboard', label: 'Dashboard', glyph: '◉', group: 'study' },
  { id: 'mentor', label: 'AI Mentor', glyph: '¶', group: 'study' },
  { id: 'plan', label: 'My Study Plan', glyph: '☰', group: 'study' },
  { id: 'learn', label: 'Learn', glyph: '§', group: 'study' },
  { id: 'practice', label: 'Practice', glyph: '?', group: 'study' },
  { id: 'mock', label: 'Mock Tests', glyph: '⏱', group: 'review' },
  { id: 'revision', label: 'Revision', glyph: '↻', group: 'review' },
  { id: 'performance', label: 'Performance', glyph: '◢', group: 'review' },
  { id: 'library', label: 'My Library', glyph: '❏', group: 'you' },
  { id: 'profile', label: 'Profile & Settings', glyph: '◌', group: 'you' },
]

const MOBILE_TABS: Route[] = ['dashboard', 'learn', 'mentor', 'practice', 'profile']

export function App() {
  const [state, dispatch] = useReducer(reducer, undefined, loadState)
  const [route, setRoute] = useState<Route>('dashboard')
  const [arg, setArg] = useState<string | undefined>()
  const [inspector, setInspector] = useState(false)
  const today = isoDate()

  useEffect(() => {
    const id = getDistinctId()
    initAnalytics(id)
    const existing = loadState()
    track({
      name: 'app_opened',
      props: {
        is_first_open: existing.profile === null,
        days_since_signup: existing.profile ? daysBetween(existing.createdAt.slice(0, 10), today) : 0,
      },
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => saveState(state), [state])
  useEffect(() => {
    if (state.profile) dispatch({ type: 'ensurePlan', date: today })
  }, [state.profile, today])

  const nav: Nav = useMemo(
    () => ({
      route,
      arg,
      go: (r, a) => {
        setRoute(r)
        setArg(a)
        track({ name: 'screen_viewed', props: { screen: r, arg: a ?? '' } })
        window.scrollTo({ top: 0 })
      },
    }),
    [route, arg],
  )

  if (!state.profile) {
    return <Onboarding onDone={(action) => dispatch(action)} />
  }

  const due = dueItems(state, today).length
  const plan = ensurePlan(state, today).plans[today]
  const planLeft = plan ? plan.tasks.filter((t) => !t.done).length : 0
  const v = vitals(state)
  const persona = state.personaId ? PERSONA_BY_ID[state.personaId] : null

  const props = { state, dispatch, nav } as ScreenProps

  return (
    <div className="app">
      <aside className="index">
        <div className="index-head">
          <span className="wordmark">Mentor</span>
          <div className="index-sub">{state.profile.name}</div>
        </div>

        <nav className="index-nav" aria-label="Sections">
          {(['study', 'review', 'you'] as const).map((group) => (
            <div className="index-group" key={group}>
              <div className="index-group-label">
                {group === 'study' ? 'Studying' : group === 'review' ? 'Checking' : 'Yours'}
              </div>
              {DESTINATIONS.filter((d) => d.group === group).map((d) => {
                const count = d.id === 'revision' ? due : d.id === 'plan' ? planLeft : 0
                // The count badge is part of the button's text, so without an
                // explicit label a screen reader announces "My Study Plan 3"
                // and a test matching the label exactly fails. Both are the
                // same bug: the name has to say what the number means.
                const label =
                  count > 0
                    ? `${d.label}, ${count} ${d.id === 'revision' ? 'due' : 'remaining'}`
                    : d.label
                return (
                  <button
                    key={d.id}
                    className="index-item"
                    aria-label={label}
                    aria-current={route === d.id ? 'page' : undefined}
                    onClick={() => nav.go(d.id)}
                  >
                    <span className="index-item-glyph" aria-hidden="true">{d.glyph}</span>
                    {d.label}
                    {count > 0 && <span className="index-item-count" aria-hidden="true">{count}</span>}
                  </button>
                )
              })}
            </div>
          ))}
        </nav>

        <div className="index-foot">
          <div className="index-streak">
            <span className="index-streak-n">{state.streak.current}</span>
            <span className="index-streak-l">
              day{state.streak.current === 1 ? '' : 's'} in a row
            </span>
          </div>
          <div className="index-goal">
            UPSC Civil Services {state.profile.examYear} · {state.profile.dailyHours} hours a day
          </div>
          <div className="index-foot-links">
            <button onClick={() => nav.go('profile')}>Settings</button>
            <button onClick={() => setInspector(true)}>Event stream</button>
          </div>
        </div>
      </aside>

      <div className="canvas">
        {persona && (
          <div className="persona-bar">
            <span>
              Demo data loaded: <strong>{persona.name}</strong>, {persona.level.toLowerCase()},{' '}
              {persona.dailyHours} hours a day. Every figure below is computed from her seeded
              attempts and activity, not asserted.
            </span>
            <button onClick={() => dispatch({ type: 'clearPersona' })}>Start empty instead</button>
          </div>
        )}

        <header className="topbar">
          <span className="topbar-exam">
            {DESTINATIONS.find((d) => d.id === route)?.label}
          </span>
          <span style={{ marginLeft: 'auto' }} className="topbar-exam">
            {new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}
          </span>
          {!v.activated && (
            <span className="tag tag-amber" style={{ marginLeft: 12 }}>
              {Math.min(v.attempted, 5)} of 5 questions, {v.mainsSubmitted} of 1 answer
            </span>
          )}
        </header>

        <main className="sheet">
          {route === 'dashboard' && <Dashboard {...props} />}
          {route === 'mentor' && <Mentor {...props} />}
          {route === 'plan' && <StudyPlan {...props} />}
          {route === 'learn' && <Learn {...props} />}
          {route === 'practice' && <Practice {...props} />}
          {route === 'mock' && <MockTests {...props} />}
          {route === 'revision' && <Revision {...props} />}
          {route === 'performance' && <Performance {...props} />}
          {route === 'library' && <Library {...props} />}
          {route === 'profile' && <Profile {...props} />}
        </main>
      </div>

      <nav className="tabbar" aria-label="Main">
        {MOBILE_TABS.map((id) => {
          const d = DESTINATIONS.find((x) => x.id === id)!
          return (
            <button key={id} aria-current={route === id ? 'page' : undefined} onClick={() => nav.go(id)}>
              <span className="tab-glyph" aria-hidden="true">{d.glyph}</span>
              {d.label.replace('AI ', '').replace('Profile & Settings', 'Profile')}
            </button>
          )
        })}
      </nav>

      {inspector && <EventInspector onClose={() => setInspector(false)} />}
    </div>
  )
}

export interface ScreenProps {
  state: AppState
  dispatch: (a: Action) => void
  nav: Nav
}

export { WriteAnswer }
