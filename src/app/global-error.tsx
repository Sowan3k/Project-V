'use client'

/**
 * The last resort, shown when the locale layout itself fails and `[locale]/error.tsx` cannot.
 *
 * It replaces the root document, so the stylesheet may not have loaded: every rule is inline and
 * every colour is a literal. It says nothing about what failed, only that saved progress is safe,
 * and shows the digest so a specific failure can be reported.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: '100dvh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '2rem',
          backgroundColor: '#ffffff',
          color: '#25292f',
          fontFamily:
            'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
          lineHeight: 1.6,
        }}
      >
        <main style={{ maxWidth: '38rem' }}>
          <h1 style={{ fontSize: '1.75rem', lineHeight: 1.2, fontWeight: 600, margin: 0, letterSpacing: '-0.01em' }}>
            Vindeshi Express could not load
          </h1>
          <p style={{ marginTop: '0.75rem', color: '#4a5058' }}>
            The fault is on our side. Your saved progress, dates and notes are not affected.
          </p>
          <div style={{ marginTop: '1.75rem', display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
            <button
              type="button"
              onClick={reset}
              style={{
                appearance: 'none',
                border: '1px solid #1d3a6b',
                borderRadius: '0.625rem',
                backgroundColor: '#1d3a6b',
                color: '#ffffff',
                font: 'inherit',
                fontWeight: 500,
                minHeight: '2.75rem',
                boxSizing: 'border-box',
                padding: '0.5rem 1rem',
                cursor: 'pointer',
              }}
            >
              Try again
            </button>
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages --
                The rule is right everywhere else. Here the router is part of what may have
                failed, and `next/link` would try a client-side navigation through it; a plain
                anchor forces the full document load that is the recovery being offered. */}
            <a
              href="/en"
              style={{
                border: '1px solid #868b92',
                borderRadius: '0.625rem',
                backgroundColor: '#ffffff',
                color: '#25292f',
                font: 'inherit',
                fontWeight: 500,
                minHeight: '2.75rem',
                boxSizing: 'border-box',
                padding: '0.5rem 1rem',
                textDecoration: 'none',
              }}
            >
              Go to the start
            </a>
          </div>
          {error.digest === undefined ? null : (
            <p style={{ marginTop: '1.75rem', fontSize: '0.875rem', color: '#5e646c' }}>
              Reference: <code>{error.digest}</code>
            </p>
          )}
        </main>
      </body>
    </html>
  )
}
