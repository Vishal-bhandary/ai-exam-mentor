import type { ReactNode } from 'react'

export function Card({ children, tight, className = '' }: { children: ReactNode; tight?: boolean; className?: string }) {
  return <section className={`card ${tight ? 'card-tight' : ''} ${className}`.trim()}>{children}</section>
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return <div className="eyebrow">{children}</div>
}

export function Badge({
  children,
  tone = 'muted',
}: {
  children: ReactNode
  tone?: 'ok' | 'warn' | 'bad' | 'accent' | 'muted'
}) {
  return <span className={`badge badge-${tone}`}>{children}</span>
}

export function Meter({ value, max, tone }: { value: number; max: number; tone?: 'ok' | 'warn' | 'bad' }) {
  const pct = max === 0 ? 0 : Math.max(0, Math.min(100, (value / max) * 100))
  return (
    <div
      className={`meter ${tone ? `meter-${tone}` : ''}`}
      role="progressbar"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <span style={{ width: `${pct}%` }} />
    </div>
  )
}

export function Stat({ label, value, sub, tone }: { label: string; value: ReactNode; sub?: string; tone?: 'ok' | 'warn' | 'bad' }) {
  const colour = tone === 'ok' ? 'var(--ok)' : tone === 'warn' ? 'var(--warn)' : tone === 'bad' ? 'var(--bad)' : 'var(--text)'
  return (
    <div className="card card-tight">
      <div className="eyebrow">{label}</div>
      <div className="num" style={{ fontSize: '1.65rem', fontWeight: 700, letterSpacing: '-0.03em', color: colour, marginTop: 4, lineHeight: 1.1 }}>
        {value}
      </div>
      {sub && <div className="xsmall faint" style={{ marginTop: 2 }}>{sub}</div>}
    </div>
  )
}

/** Circular score indicator used on the Mains evaluation screen. */
export function ScoreRing({ value, max }: { value: number; max: number }) {
  const pct = max === 0 ? 0 : value / max
  const r = 40
  const c = 2 * Math.PI * r
  const tone = pct >= 0.7 ? 'var(--ok)' : pct >= 0.45 ? 'var(--warn)' : 'var(--bad)'
  return (
    <div className="score-ring">
      <svg viewBox="0 0 92 92" aria-hidden="true">
        <circle cx="46" cy="46" r={r} fill="none" stroke="var(--surface-3)" strokeWidth="7" />
        <circle
          cx="46"
          cy="46"
          r={r}
          fill="none"
          stroke={tone}
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
          style={{ transition: 'stroke-dashoffset 600ms cubic-bezier(0.22,1,0.36,1)' }}
        />
      </svg>
      <div style={{ textAlign: 'center' }}>
        <div className="score-ring-value num" style={{ color: tone }}>
          {value % 1 === 0 ? value : value.toFixed(1)}
        </div>
        <div className="score-ring-max num">of {max}</div>
      </div>
    </div>
  )
}

export function Callout({ children, tone }: { children: ReactNode; tone?: 'warn' }) {
  return <div className={`callout ${tone === 'warn' ? 'callout-warn' : ''}`.trim()}>{children}</div>
}

export function Empty({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="empty">
      <h3 style={{ color: 'var(--text-dim)' }}>{title}</h3>
      <p className="small" style={{ maxWidth: 420, margin: '8px auto 16px' }}>{body}</p>
      {action}
    </div>
  )
}

/** Activity heatmap, GitHub-contribution style, for the last `weeks` weeks. */
export function Heatmap({ dates, weeks = 14 }: { dates: string[]; weeks?: number }) {
  const set = new Set(dates)
  const cells: Array<{ date: string; on: boolean }> = []
  const today = new Date()
  const start = new Date(today)
  start.setDate(start.getDate() - (weeks * 7 - 1))
  // Align to the start of that week so rows read as weekdays.
  start.setDate(start.getDate() - start.getDay())
  for (let d = new Date(start); d <= today; d.setDate(d.getDate() + 1)) {
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    cells.push({ date: iso, on: set.has(iso) })
  }
  return (
    <div className="heatmap" role="img" aria-label={`Activity on ${dates.length} days in the last ${weeks} weeks`}>
      {cells.map((c) => (
        <div key={c.date} className="heat-cell" data-on={c.on} title={`${c.date}${c.on ? ' — active' : ''}`} />
      ))}
    </div>
  )
}

/** Minimal dependency-free bar chart. */
export function BarChart({
  data,
  height = 130,
}: {
  data: Array<{ label: string; value: number; tone?: string }>
  height?: number
}) {
  const max = Math.max(1, ...data.map((d) => d.value))
  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height, padding: '4px 0' }}>
        {data.map((d) => (
          <div key={d.label} className="grow" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', height: '100%' }}>
            <div className="xsmall num faint" style={{ textAlign: 'center', marginBottom: 4 }}>
              {Math.round(d.value * 100)}%
            </div>
            <div
              title={`${d.label}: ${Math.round(d.value * 100)}%`}
              style={{
                height: `${(d.value / max) * 100}%`,
                minHeight: 3,
                background: d.tone ?? 'var(--accent)',
                borderRadius: '5px 5px 2px 2px',
              }}
            />
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
        {data.map((d) => (
          <div key={d.label} className="grow xsmall faint" style={{ textAlign: 'center', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {d.label}
          </div>
        ))}
      </div>
    </div>
  )
}
