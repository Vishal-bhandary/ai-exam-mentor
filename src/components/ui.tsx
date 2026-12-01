import type { ReactNode } from 'react'

/**
 * A titled section. The title sits above the card rather than inside it, so a
 * page of six sections reads as six things, not as one long scroll of boxes.
 */
export function Region({
  title,
  note,
  aside,
  children,
  bare,
}: {
  title: string
  note?: string
  aside?: ReactNode
  children: ReactNode
  /** Skip the card shell — for sections whose children are already cards. */
  bare?: boolean
}) {
  return (
    <section className="sec">
      <div className="sec-head">
        <div>
          <h2>{title}</h2>
          {note && <p className="sec-sub">{note}</p>}
        </div>
        {aside}
      </div>
      {bare ? children : <div className="card">{children}</div>}
    </section>
  )
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`card ${className}`.trim()}>{children}</div>
}

const TONE: Record<string, string> = { red: 'r', green: 'g', amber: 'a', blue: 'b', primary: 'p' }

export function Tag({
  children,
  tone,
}: {
  children: ReactNode
  tone?: 'red' | 'green' | 'amber' | 'blue' | 'primary'
}) {
  return <span className={`tag ${tone ? `tag-${TONE[tone]}` : ''}`.trim()}>{children}</span>
}

export function Gauge({ value, max, tone }: { value: number; max: number; tone?: 'red' | 'green' | 'amber' }) {
  const pct = max === 0 ? 0 : Math.max(0, Math.min(100, (value / max) * 100))
  return (
    <div
      className={`bar ${tone ? `bar-${TONE[tone]}` : ''}`.trim()}
      role="progressbar"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <span style={{ width: `${pct}%` }} />
    </div>
  )
}

/** One headline number in a card, with an icon tile. */
export function Vital({
  n,
  label,
  note,
  icon,
  tone,
}: {
  n: ReactNode
  label: string
  note?: string
  icon?: ReactNode
  tone?: 'green' | 'amber' | 'red' | 'blue'
}) {
  return (
    <div className="card card-pad-sm">
      <div className="row" style={{ gap: 12 }}>
        {icon && <div className={`stat-ico ${tone ? TONE[tone]! : ''}`.trim()} aria-hidden="true">{icon}</div>}
        <div className="grow">
          <div className="stat-n">{n}</div>
          <div className="stat-l">{label}</div>
        </div>
      </div>
      {note && <div className="stat-note" style={{ marginTop: 8 }}>{note}</div>}
    </div>
  )
}

/** A called-out caveat. Not decoration — these carry the product's refusals. */
export function Annotation({ children, pen = 'red' }: { children: ReactNode; pen?: 'red' | 'blue' }) {
  return <div className={`note ${pen === 'blue' ? '' : 'note-a'}`.trim()}>{children}</div>
}

export function Empty({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="card empty">
      <div className="empty-e" aria-hidden="true">📭</div>
      <h2>{title}</h2>
      <p>{body}</p>
      {action}
    </div>
  )
}

/** A progress ring. Pure SVG — a chart library for one arc is not a trade worth making. */
export function Ring({
  value,
  label,
  size = 118,
  tone = 'primary',
}: {
  value: number
  label: string
  size?: number
  tone?: 'primary' | 'green' | 'amber' | 'red'
}) {
  const pct = Math.max(0, Math.min(1, value))
  const r = size / 2 - 8
  const c = 2 * Math.PI * r
  const stroke = tone === 'primary' ? 'var(--primary)' : `var(--${tone})`
  return (
    <div className="ring" style={{ width: size, height: size }} role="img" aria-label={`${label}: ${Math.round(pct * 100)}%`}>
      <svg width={size} height={size} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-sunk)" strokeWidth={9} />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none" stroke={stroke} strokeWidth={9}
          strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct)}
          style={{ transition: 'stroke-dashoffset .6s cubic-bezier(.22,1,.36,1)' }}
        />
      </svg>
      <div style={{ textAlign: 'center' }}>
        <div className="ring-n">{Math.round(pct * 100)}%</div>
        <div className="ring-l">{label}</div>
      </div>
    </div>
  )
}

/** Days worked, as a sheet of marks. */
export function Heatmap({ dates, weeks = 16 }: { dates: string[]; weeks?: number }) {
  const set = new Set(dates)
  const cells: Array<{ date: string; on: boolean }> = []
  const today = new Date()
  const start = new Date(today)
  start.setDate(start.getDate() - (weeks * 7 - 1))
  start.setDate(start.getDate() - start.getDay())
  for (const d = new Date(start); d <= today; d.setDate(d.getDate() + 1)) {
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    cells.push({ date: iso, on: set.has(iso) })
  }
  return (
    <div className="heat" role="img" aria-label={`Worked on ${dates.length} days in the last ${weeks} weeks`}>
      {cells.map((c) => (
        <div key={c.date} className="heat-c" data-on={c.on} title={c.on ? `${c.date} — worked` : c.date} />
      ))}
    </div>
  )
}

/**
 * Accuracy by topic, as a ranked list rather than a bar chart.
 *
 * The learner's question is "which topic is worst and by how much"; an ordered
 * list with the figure beside the bar answers it more precisely than a chart.
 */
export function RankedAccuracy({ rows }: { rows: Array<{ label: string; value: number; n: number }> }) {
  return (
    <div>
      {rows.map((r, i) => {
        const pct = Math.round(r.value * 100)
        const tone = r.value >= 0.6 ? 'green' : r.value >= 0.4 ? 'amber' : 'red'
        return (
          <div
            key={r.label}
            style={{ padding: '13px 0', borderBottom: i === rows.length - 1 ? 0 : '1px solid var(--line)' }}
          >
            <div className="row-b" style={{ marginBottom: 7 }}>
              <span style={{ fontSize: 13.5, fontWeight: 600 }}>{r.label}</span>
              <span className="num" style={{ fontSize: 13.5, fontWeight: 700, color: `var(--${tone})` }}>
                {pct}%
              </span>
            </div>
            <Gauge value={r.value} max={1} tone={tone} />
            <div className="xs faint" style={{ marginTop: 5 }}>{r.n} attempted</div>
          </div>
        )
      })}
    </div>
  )
}
