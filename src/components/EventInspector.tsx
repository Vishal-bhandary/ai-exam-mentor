import { getEventLog, isLiveAnalytics } from '../lib/analytics'
import { Tag } from './ui'

// An in-product view of the analytics stream. It makes the instrumentation
// reviewable by anyone opening the link without a PostHog login, and during
// development it is how you catch an event firing twice or a property that
// silently went undefined — the two failures that quietly corrupt a funnel.

export function EventInspector({ onClose }: { onClose: () => void }) {
  const events = [...getEventLog()].reverse()
  return (
    <aside className="inspector" aria-label="Analytics event stream">
      <div className="inspector-head">
        <div>
          <h3>Event stream</h3>
          <p className="xsmall faint" style={{ margin: '3px 0 0' }}>
            {events.length} event{events.length === 1 ? '' : 's'} this session
          </p>
        </div>
        <div className="inline" style={{ gap: 8 }}>
          <Tag tone={isLiveAnalytics() ? 'green' : undefined}>
            {isLiveAnalytics() ? 'sending' : 'local only'}
          </Tag>
          <button className="btn btn-quiet btn-sm" onClick={onClose} aria-label="Close event stream">
            Close
          </button>
        </div>
      </div>
      <div className="inspector-body">
        {events.length === 0 && (
          <p className="small faint" style={{ marginTop: 14 }}>
            Nothing yet. Use the product and events will appear here as they fire.
          </p>
        )}
        {events.map((e, i) => (
          <div key={i} className="event-row">
            <div className="between">
              <span className="event-name">{e.name}</span>
              <span className="xsmall faint num">{new Date(e.at).toLocaleTimeString()}</span>
            </div>
            {Object.keys(e.props).length > 0 && <div className="event-props">{JSON.stringify(e.props)}</div>}
          </div>
        ))}
      </div>
    </aside>
  )
}
