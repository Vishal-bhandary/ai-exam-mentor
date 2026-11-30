import { getEventLog, isLiveAnalytics } from '../lib/analytics'
import { Badge, Eyebrow } from './ui'

// ---------------------------------------------------------------------------
// Event Inspector.
//
// An in-product view of the analytics stream. It exists for two reasons:
//   1. It makes the instrumentation reviewable by anyone opening the demo
//      link, without a PostHog login.
//   2. During development it is how you catch an event firing twice, or a
//      property that silently went undefined — the two failure modes that
//      quietly corrupt a funnel for weeks.
// ---------------------------------------------------------------------------

export function EventInspector({ onClose }: { onClose: () => void }) {
  const events = [...getEventLog()].reverse()
  return (
    <aside className="inspector fade-in" aria-label="Analytics event inspector">
      <div className="inspector-head row-between">
        <div>
          <Eyebrow>Event stream</Eyebrow>
          <div className="xsmall faint" style={{ marginTop: 2 }}>
            {events.length} event{events.length === 1 ? '' : 's'} this session
          </div>
        </div>
        <div className="row" style={{ gap: 8 }}>
          <Badge tone={isLiveAnalytics() ? 'ok' : 'muted'}>
            {isLiveAnalytics() ? 'sending to PostHog' : 'local only'}
          </Badge>
          <button className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close inspector">
            ✕
          </button>
        </div>
      </div>
      <div className="inspector-body">
        {events.length === 0 && <p className="small faint">No events yet. Interact with the app.</p>}
        {events.map((e, i) => (
          <div key={i} className="event-row">
            <div className="row-between">
              <span className="event-name">{e.name}</span>
              <span className="faint">{new Date(e.at).toLocaleTimeString()}</span>
            </div>
            {Object.keys(e.props).length > 0 && (
              <div className="event-props">{JSON.stringify(e.props)}</div>
            )}
          </div>
        ))}
      </div>
    </aside>
  )
}
