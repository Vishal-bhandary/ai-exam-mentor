import { useEffect, useMemo, useReducer, useState, type ReactNode } from 'react'
import { EventInspector } from './components/EventInspector'
import {
  IconBell, IconBook, IconBookmark, IconCalendar, IconChart, IconClock, IconCog, IconHelp,
  IconHome, IconRefresh, IconSearch, IconSpark, IconTarget, IconUser,
} from './components/icons'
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

interface Destination {
  id: Route
  label: string
  short: string
  icon: ReactNode
  group: 'study' | 'review' | 'you'
}

const DESTINATIONS: Destination[] = [
  { id: 'dashboard',   label: 'Dashboard',          short: 'Home',     icon: <IconHome />,     group: 'study' },
  { id: 'mentor',      label: 'AI Mentor',          short: 'Mentor',   icon: <IconSpark />,    group: 'study' },
  { id: 'plan',        label: 'My Study Plan',      short: 'Plan',     icon: <IconCalendar />, group: 'study' },
  { id: 'learn',       label: 'Learn',              short: 'Learn',    icon: <IconBook />,     group: 'study' },
  { id: 'practice',    label: 'Practice',           short: 'Practise', icon: <IconTarget />,   group: 'study' },
  { id: 'mock',        label: 'Mock Tests',         short: 'Mocks',    icon: <IconClock />,    group: 'review' },
  { id: 'revision',    label: 'Revision',           short: 'Revise',   icon: <IconRefresh />,  group: 'review' },
  { id: 'performance', label: 'Performance',        short: 'Stats',    icon: <IconChart />,    group: 'review' },
  { id: 'library',     label: 'My Library',         short: 'Saved',    icon: <IconBookmark />, group: 'you' },
  { id: 'profile',     label: 'Profile & Settings', short: 'Profile',  icon: <IconUser />,     group: 'you' },
]

const GROUP_LABEL: Record<Destination['group'], string> = {
  study: 'Study',
  review: 'Assess',
  you: 'Yours',
}

const MOBILE_TABS: Route[] = ['dashboard', 'learn', 'mentor', 'practice', 'profile']

function initials(name: string): string {
  return name.trim().split(/\s+/).slice(0, 2).map((p) => p[0] ?? '').join('').toUpperCase() || '?'
}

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
  const profile = state.profile

  const props = { state, dispatch, nav } as ScreenProps

  return (
    <div className="app">
      <aside className="nav">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">M</div>
          <div>
            <div className="brand-name">Mentor</div>
            <div className="brand-tag">Learn · Practise · Excel</div>
          </div>
        </div>

        <nav className="nav-list" aria-label="Sections">
          {(['study', 'review', 'you'] as const).map((group) => (
            <div key={group}>
              <div className="nav-label">{GROUP_LABEL[group]}</div>
              {DESTINATIONS.filter((d) => d.group === group).map((d) => {
                const count = d.id === 'revision' ? due : d.id === 'plan' ? planLeft : 0
                // The count badge is part of the button's text, so without an
                // explicit label a screen reader announces "My Study Plan 3".
                // The label has to say what the number means.
                const label =
                  count > 0
                    ? `${d.label}, ${count} ${d.id === 'revision' ? 'due' : 'remaining'}`
                    : d.label
                return (
                  <button
                    key={d.id}
                    className="nav-item"
                    aria-label={label}
                    aria-current={route === d.id ? 'page' : undefined}
                    onClick={() => nav.go(d.id)}
                  >
                    <span className="nav-ico">{d.icon}</span>
                    {d.label}
                    {count > 0 && <span className="nav-count" aria-hidden="true">{count}</span>}
                  </button>
                )
              })}
            </div>
          ))}
        </nav>

        <div className="nav-foot">
          <div className="mini-card">
            <span className="mini-card-ico" aria-hidden="true">🔥</span>
            <div>
              <div className="mini-card-t">
                {state.streak.current} day{state.streak.current === 1 ? '' : 's'} in a row
              </div>
              <div className="mini-card-s">
                {state.streak.current === 0 ? 'Start one today' : 'Keep it going'}
              </div>
            </div>
          </div>
          <div className="mini-card">
            <span className="mini-card-ico" aria-hidden="true">🎯</span>
            <div>
              <div className="mini-card-t">UPSC CSE {profile.examYear}</div>
              <div className="mini-card-s">{profile.dailyHours} hours a day</div>
            </div>
          </div>
          <button className="nav-item" onClick={() => nav.go('profile')}>
            <span className="nav-ico"><IconCog /></span>
            Settings
          </button>
          <button className="nav-item" onClick={() => setInspector(true)}>
            <span className="nav-ico"><IconHelp /></span>
            Event stream
          </button>
        </div>
      </aside>

      <div className={`main ${route === 'mentor' ? 'main-fixed' : ''}`.trim()}>
        <header className="top">
          <div className="search">
            <IconSearch />
            <input
              placeholder="Search topics, questions or notes…"
              aria-label="Search"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  const q = (e.target as HTMLInputElement).value.trim()
                  if (q) nav.go('learn')
                }
              }}
            />
          </div>
          <div className="top-right">
            {!v.activated && (
              <span className="tag tag-a">
                {Math.min(v.attempted, 5)}/5 questions · {v.mainsSubmitted}/1 answer
              </span>
            )}
            <button className="icon-btn" aria-label={`Notifications${due > 0 ? `, ${due} items due` : ''}`} onClick={() => nav.go('revision')}>
              <IconBell />
              {due > 0 && <span className="dot" />}
            </button>
            <button className="avatar" aria-label="Profile and settings" onClick={() => nav.go('profile')}>
              {initials(profile.name)}
            </button>
          </div>
        </header>

        {persona && (
          <div className="banner">
            <span className="grow">
              Demo data loaded: <strong>{persona.name}</strong>, {persona.level.toLowerCase()},{' '}
              {persona.dailyHours} hours a day. Every figure below is computed from her seeded
              attempts, not asserted.
            </span>
            <button className="btn btn-sm" onClick={() => dispatch({ type: 'clearPersona' })}>
              Start empty instead
            </button>
          </div>
        )}

        <main className={`page ${route === 'mentor' ? 'page-fill' : ''}`.trim()}>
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
              {d.icon}
              {d.short}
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
