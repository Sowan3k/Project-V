'use client'

import { useEffect, useRef, type ReactNode } from 'react'

/**
 * The field a route is read on.
 *
 * It is a native scroll container first, so touch, trackpad, scrollbars, arrow keys and a page
 * without JavaScript all work before any of this runs. The script adds dragging, zooming, and
 * travelling to the open stage.
 *
 * Zoom changes how much is said, not only how big it is. Far out a stage is a number and only
 * the long waits are named; at reading size it has its name and time; close up it adds its
 * facts. The script writes the level on the element and CSS shows the right parts, so moving
 * around never renders anything again.
 */
const MIN_ZOOM = 0.1
const MAX_ZOOM = 1.6
/** Below this a stage name would be drawn under about 11px. */
const FAR = 0.7
const NEAR = 1.2

export function FieldViewport({
  children,
  label,
  controls,
  overview,
  className = '',
}: {
  children: ReactNode
  /** Accessible name of the scrollable region. */
  label: string
  /** Omit to leave out the zoom controls, for a field that manages its own scale. */
  controls?: { readonly zoomIn: string; readonly zoomOut: string; readonly fit: string }
  /** The compressed route, drawn above the field. Stages on screen are marked in it. */
  overview?: ReactNode
  className?: string
}) {
  const root = useRef<HTMLDivElement>(null)
  const zooms = controls !== undefined

  useEffect(() => {
    const host = root.current
    const view = host?.querySelector<HTMLElement>('[data-field-view]')
    const content = host?.querySelector<HTMLElement>('[data-field-content]')
    if (!host || !view || !content) return

    const listeners = new AbortController()
    const on = { signal: listeners.signal }
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
    let zoom = 1
    /** True once the reader has chosen a zoom, after which a resize leaves it alone. */
    let chosen = false
    let frame = 0

    const mark = () => {
      const box = view.getBoundingClientRect()
      const seen = new Set<string>()
      for (const step of view.querySelectorAll<SVGElement>('[data-step-id]')) {
        const at = step.getBoundingClientRect()
        const middle = at.left + Math.min(at.width, 40) / 2
        if (at.width > 0 && middle > box.left && middle < box.left + clear()) seen.add(step.dataset.stepId ?? '')
      }
      for (const step of host.querySelectorAll<SVGElement>('[data-field-overview] [data-step-id]')) {
        step.toggleAttribute('data-in-view', seen.has(step.dataset.stepId ?? ''))
      }
    }

    const draw = (next: number, atX: number, atY: number) => {
      const x = (view.scrollLeft + atX) / zoom
      const y = (view.scrollTop + atY) / zoom
      zoom = next
      content.style.zoom = String(next)
      view.style.setProperty('--z', String(next))
      view.dataset.level = next < FAR ? 'far' : next >= NEAR ? 'near' : 'mid'
      view.scrollLeft = x * next - atX
      view.scrollTop = y * next - atY
    }

    const clamp = (value: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, value))
    /** The part of the field no panel floats over. */
    const clear = () => view.clientWidth - parseFloat(getComputedStyle(view).paddingInlineEnd)

    /** The stage nearest the middle, so zooming in arrives at a stage and never at blank field. */
    const nearest = () => {
      const box = view.getBoundingClientRect()
      const x = box.left + clear() / 2
      const y = box.top + view.clientHeight / 2
      let best = { x: clear() / 2, y: view.clientHeight / 2 }
      let least = Infinity
      for (const station of view.querySelectorAll('.route-station-mark')) {
        const at = station.getBoundingClientRect()
        const far = Math.hypot(at.left - x, at.top - y)
        if (at.width === 0 || far >= least) continue
        least = far
        best = { x: at.left + at.width / 2 - box.left, y: at.top + at.height / 2 - box.top }
      }
      return best
    }

    /** Zooms over a few frames, so a reader can follow where they went. */
    const glide = (target: number) => {
      cancelAnimationFrame(frame)
      const from = zoom
      const to = clamp(target)
      const start = to > from ? nearest() : { x: clear() / 2, y: view.clientHeight / 2 }
      const end = to > from ? { x: clear() * 0.35, y: view.clientHeight * 0.35 } : start
      let drawn = start
      const step = (t: number) => {
        const next = { x: start.x + (end.x - start.x) * t, y: start.y + (end.y - start.y) * t }
        draw(from * (to / from) ** t, drawn.x, drawn.y)
        view.scrollLeft -= next.x - drawn.x
        view.scrollTop -= next.y - drawn.y
        drawn = next
      }
      if (calm.matches) {
        step(1)
        mark()
        return
      }
      const began = performance.now()
      const tick = (now: number) => {
        const t = Math.min(1, (now - began) / 300)
        step(1 - (1 - t) ** 3)
        if (t < 1) frame = requestAnimationFrame(tick)
        else mark()
      }
      frame = requestAnimationFrame(tick)
    }

    const natural = () => {
      const drawing = [...content.children].find((child) => child.getClientRects().length > 0) ?? content
      const size = drawing.getBoundingClientRect()
      return { width: size.width / zoom, height: size.height / zoom }
    }
    const whole = () => {
      const size = natural()
      return 0.95 * Math.min(1, clear() / size.width, view.clientHeight / size.height)
    }
    /** Opens at the largest reading size whose lanes all fit the height the window gives. */
    const settle = () => {
      if (chosen || !zooms || content.getClientRects().length === 0) return
      const fits = view.clientHeight / natural().height
      draw(Math.min(1.15, Math.max(1, fits)), 0, 0)
    }

    /** The open stage. Both directions of the road are on the page, and only one is showing. */
    const current = () =>
      [...view.querySelectorAll<SVGElement>('[aria-current="step"]')].find(
        (stage) => stage.getClientRects().length > 0,
      )
    const travel = (smooth: boolean) => {
      const at = current()?.getBoundingClientRect()
      if (!at || at.width === 0) return
      const box = view.getBoundingClientRect()
      view.scrollBy({
        left: at.left + at.width / 2 - (box.left + clear() / 2),
        top: at.top + at.height / 2 - (box.top + box.height / 2),
        behavior: smooth && !calm.matches ? 'smooth' : 'instant',
      })
    }

    const act = (name: string, run: () => void) =>
      host.querySelector(`[data-zoom="${name}"]`)?.addEventListener(
        'click',
        () => {
          chosen = true
          run()
        },
        on,
      )
    act('in', () => glide(zoom * 1.35))
    act('out', () => glide(zoom / 1.35))
    act('fit', () => glide(whole()))

    view.addEventListener('scroll', mark, { ...on, passive: true })
    view.addEventListener(
      'wheel',
      (event) => {
        if (event.ctrlKey || event.metaKey) {
          if (!zooms) return
          event.preventDefault()
          chosen = true
          const box = view.getBoundingClientRect()
          draw(clamp(zoom * Math.exp(-event.deltaY / 300)), event.clientX - box.left, event.clientY - box.top)
          mark()
          return
        }
        // A plain mouse wheel only has one axis. When the field has nowhere to go down, the
        // wheel moves it along instead, and hands back to the page at either end.
        if (event.deltaX !== 0 || event.shiftKey || view.scrollHeight > view.clientHeight + 1) return
        const before = view.scrollLeft
        view.scrollLeft += event.deltaY
        if (view.scrollLeft !== before) event.preventDefault()
      },
      { ...on, passive: false },
    )

    let drag: { x: number; y: number; left: number; top: number; moved: boolean } | null = null
    view.addEventListener(
      'pointerdown',
      (event) => {
        if (event.pointerType !== 'mouse' || event.button !== 0) return
        if ((event.target as Element).closest('button, input, select, textarea, summary')) return
        cancelAnimationFrame(frame)
        drag = { x: event.clientX, y: event.clientY, left: view.scrollLeft, top: view.scrollTop, moved: false }
      },
      on,
    )
    let speed = 0
    window.addEventListener(
      'pointermove',
      (event) => {
        if (!drag) return
        const dx = event.clientX - drag.x
        const dy = event.clientY - drag.y
        if (!drag.moved && Math.hypot(dx, dy) < 5) return
        drag.moved = true
        view.dataset.dragging = ''
        speed = speed * 0.6 - event.movementX * 0.4
        view.scrollLeft = drag.left - dx
        view.scrollTop = drag.top - dy
      },
      on,
    )
    const release = () => {
      if (drag?.moved) {
        // The click that ends a drag must not open the stage under the pointer.
        const stop = (event: Event) => {
          event.preventDefault()
          event.stopPropagation()
        }
        view.addEventListener('click', stop, { once: true, capture: true })
        setTimeout(() => {
          view.removeEventListener('click', stop, { capture: true })
          delete view.dataset.dragging
        })
        // A flick carries on a little way and slows down.
        const slide = () => {
          speed *= 0.92
          view.scrollLeft += speed
          if (Math.abs(speed) > 0.6) frame = requestAnimationFrame(slide)
        }
        if (!calm.matches && Math.abs(speed) > 3) frame = requestAnimationFrame(slide)
      }
      drag = null
      speed = 0
    }
    window.addEventListener('pointerup', () => {
      const flick = speed
      release()
      speed = flick
    }, on)
    window.addEventListener('pointercancel', release, on)
    // Links and SVG are draggable by default, which would steal the gesture.
    view.addEventListener('dragstart', (event) => event.preventDefault(), on)

    // Another stage opened: go there rather than jump.
    let open = current()?.querySelector('[data-step-id]')?.getAttribute('data-step-id')
    const watcher = new MutationObserver(() => {
      const now = current()?.querySelector('[data-step-id]')?.getAttribute('data-step-id')
      if (now === open) return
      open = now
      requestAnimationFrame(() => travel(true))
    })
    watcher.observe(content, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-current'] })

    const resizer = new ResizeObserver(() => {
      settle()
      mark()
    })
    resizer.observe(view)
    settle()
    travel(false)
    mark()
    return () => {
      listeners.abort()
      watcher.disconnect()
      resizer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [zooms])

  const control =
    'vx-press flex size-11 items-center justify-center text-ink-700 hover:bg-surface-muted hover:text-ink-900 lg:size-9'
  const buttons = controls === undefined ? null : (
    <div className="vx-field-controls vx-script vx-glass absolute right-4 bottom-4 z-10 hidden divide-x divide-hairline overflow-hidden rounded-control border border-control shadow-raised md:flex">
      {([['out', controls.zoomOut, 'M4 8h8'], ['fit', controls.fit, 'M3 6V3h3M10 3h3v3M13 10v3h-3M6 13H3v-3'], ['in', controls.zoomIn, 'M8 4v8M4 8h8']] as const).map(
        ([action, name, path]) => (
          <button key={action} type="button" data-zoom={action} aria-label={name} title={name} className={control}>
            <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              <path d={path} />
            </svg>
          </button>
        ),
      )}
    </div>
  )

  return (
    <div ref={root} data-field className={`relative flex min-h-0 min-w-0 flex-col ${className}`}>
      {overview === undefined ? null : (
        <div data-field-overview className="border-b border-hairline bg-surface px-4 py-2.5">
          {overview}
        </div>
      )}
      <div
        data-field-view
        data-level="mid"
        role="region"
        aria-label={label}
        tabIndex={0}
        className="vx-field-view min-h-0 flex-1 overflow-auto overscroll-x-contain"
      >
        <div data-field-content className="flex min-h-full w-full min-w-full items-start md:w-max">
          {children}
        </div>
      </div>
      {buttons}
    </div>
  )
}
