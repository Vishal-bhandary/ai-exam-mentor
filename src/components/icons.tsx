/**
 * A hand-drawn line-icon set.
 *
 * Twelve icons at 24×24 on a 1.7 stroke, inlined rather than pulled from a
 * package: the whole set below is smaller than the import statement's share of
 * a bundled icon library, and it keeps the app dependency-free apart from
 * React and posthog-js.
 */
import type { SVGProps } from 'react'

type P = SVGProps<SVGSVGElement>

function Svg({ children, ...p }: P & { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" {...p}
    >
      {children}
    </svg>
  )
}

export const IconHome = (p: P) => (
  <Svg {...p}><path d="M3 10.5 12 3l9 7.5" /><path d="M5.5 9.5V20h13V9.5" /><path d="M9.5 20v-6h5v6" /></Svg>
)
export const IconSpark = (p: P) => (
  <Svg {...p}><path d="M12 3.2 13.7 9l5.8 1.7-5.8 1.7L12 18.2 10.3 12.4 4.5 10.7 10.3 9z" /><path d="M18.5 3.5v3M20 5h-3" /></Svg>
)
export const IconCalendar = (p: P) => (
  <Svg {...p}><rect x="3.5" y="5" width="17" height="15.5" rx="3" /><path d="M3.5 9.8h17M8.5 3v4M15.5 3v4" /><path d="M8 13.5h3M8 17h7" /></Svg>
)
export const IconBook = (p: P) => (
  <Svg {...p}><path d="M4 4.5h5.5A2.5 2.5 0 0 1 12 7v13a2 2 0 0 0-2-2H4z" /><path d="M20 4.5h-5.5A2.5 2.5 0 0 0 12 7v13a2 2 0 0 1 2-2h6z" /></Svg>
)
export const IconTarget = (p: P) => (
  <Svg {...p}><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4.5" /><circle cx="12" cy="12" r="1" fill="currentColor" /></Svg>
)
export const IconClock = (p: P) => (
  <Svg {...p}><circle cx="12" cy="12" r="8.5" /><path d="M12 7.3V12l3.2 2" /></Svg>
)
export const IconRefresh = (p: P) => (
  <Svg {...p}><path d="M20 11.5a8 8 0 1 0-.6 4.2" /><path d="M20.4 6.5v5.2h-5.2" /></Svg>
)
export const IconChart = (p: P) => (
  <Svg {...p}><path d="M4 20V4" /><path d="M4 20h16" /><path d="M8 20v-5.5M12.5 20V9M17 20v-8" /></Svg>
)
export const IconBookmark = (p: P) => (
  <Svg {...p}><path d="M6.5 4h11a1 1 0 0 1 1 1v15.2l-6.5-4-6.5 4V5a1 1 0 0 1 1-1z" /></Svg>
)
export const IconUser = (p: P) => (
  <Svg {...p}><circle cx="12" cy="8.5" r="3.7" /><path d="M4.8 20c.9-3.6 3.7-5.5 7.2-5.5s6.3 1.9 7.2 5.5" /></Svg>
)
export const IconSearch = (p: P) => (
  <Svg {...p}><circle cx="11" cy="11" r="6.5" /><path d="M15.8 15.8 20.5 20.5" /></Svg>
)
export const IconBell = (p: P) => (
  <Svg {...p}><path d="M6.5 10a5.5 5.5 0 0 1 11 0c0 4 1.3 5.3 1.9 6H4.6c.6-.7 1.9-2 1.9-6z" /><path d="M10.2 19.3a2 2 0 0 0 3.6 0" /></Svg>
)
export const IconSend = (p: P) => (
  <Svg {...p}><path d="M20 4 3.8 10.4a.5.5 0 0 0 0 .95l6.3 2.2 2.2 6.3a.5.5 0 0 0 .95 0z" /><path d="M20 4 10.1 13.55" /></Svg>
)
export const IconClip = (p: P) => (
  <Svg {...p}><path d="M20 11.5 12.3 19.2a4.6 4.6 0 0 1-6.5-6.5l7.9-7.9a3 3 0 0 1 4.3 4.3l-7.9 7.9a1.5 1.5 0 0 1-2.1-2.1l7.1-7.1" /></Svg>
)
export const IconCog = (p: P) => (
  <Svg {...p}><circle cx="12" cy="12" r="3" /><path d="M19.2 14.3a1.5 1.5 0 0 0 .3 1.65l.06.06a1.8 1.8 0 1 1-2.55 2.55l-.06-.06a1.5 1.5 0 0 0-1.65-.3 1.5 1.5 0 0 0-.9 1.37V20a1.8 1.8 0 1 1-3.6 0v-.1a1.5 1.5 0 0 0-.98-1.37 1.5 1.5 0 0 0-1.65.3l-.06.06A1.8 1.8 0 1 1 5.1 16.3l.06-.06a1.5 1.5 0 0 0 .3-1.65 1.5 1.5 0 0 0-1.37-.9H4a1.8 1.8 0 1 1 0-3.6h.1a1.5 1.5 0 0 0 1.37-.98 1.5 1.5 0 0 0-.3-1.65L5.1 7.4a1.8 1.8 0 1 1 2.55-2.55l.06.06a1.5 1.5 0 0 0 1.65.3H9.45a1.5 1.5 0 0 0 .9-1.37V4a1.8 1.8 0 1 1 3.6 0v.1a1.5 1.5 0 0 0 .9 1.37 1.5 1.5 0 0 0 1.65-.3l.06-.06a1.8 1.8 0 1 1 2.55 2.55l-.06.06a1.5 1.5 0 0 0-.3 1.65v.08a1.5 1.5 0 0 0 1.37.9H20a1.8 1.8 0 1 1 0 3.6h-.1a1.5 1.5 0 0 0-1.37.9z" /></Svg>
)
export const IconHelp = (p: P) => (
  <Svg {...p}><circle cx="12" cy="12" r="8.5" /><path d="M9.6 9.3a2.5 2.5 0 0 1 4.85.83c0 1.67-2.45 2.5-2.45 2.5" /><path d="M12 16.4h.01" /></Svg>
)
export const IconPulse = (p: P) => (
  <Svg {...p}><path d="M3 12.5h3.6l2.1-5.4 3.2 10 2.3-6.2 1.5 3.1H21" /></Svg>
)
