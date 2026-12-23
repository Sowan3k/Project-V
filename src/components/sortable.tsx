'use client'

import { useEffect, useRef, type ReactNode } from 'react'

/**
 * Rows a reader can put in their own order, to hold two of them side by side.
 *
 * The list arrives in the server's order and works as a plain list. The arrangement belongs to
 * this visit: it is not saved, and it says nothing about which row is better. Each row needs
 * `data-sort-row` and, inside it, a button with `data-sort-handle`. The button also takes the
 * arrow keys, so nothing here needs a drag.
 */
export function Sortable({ children, className }: { children: ReactNode; className?: string }) {
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const list = root.current
    if (!list) return
    const listeners = new AbortController()
    const on = { signal: listeners.signal }
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
    const rows = () => [...list.querySelectorAll<HTMLElement>('[data-sort-row]:not([hidden])')]

    /** Moves a row, then lets every row that shifted travel from where it was. */
    const place = (row: HTMLElement, before: Element | null) => {
      const from = new Map(rows().map((r) => [r, r.offsetTop]))
      row.parentElement?.insertBefore(row, before)
      if (calm.matches) return
      for (const [r, top] of from) {
        const moved = top - r.offsetTop
        if (moved === 0 || r.hasAttribute('data-sorting')) continue
        r.animate([{ transform: `translateY(${moved}px)` }, { transform: 'none' }], {
          duration: 260,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
        })
      }
    }

    list.addEventListener(
      'keydown',
      (event) => {
        const handle = (event.target as Element).closest<HTMLElement>('[data-sort-handle]')
        const row = handle?.closest<HTMLElement>('[data-sort-row]')
        if (!handle || !row || (event.key !== 'ArrowUp' && event.key !== 'ArrowDown')) return
        event.preventDefault()
        const all = rows()
        const next = all[all.indexOf(row) + (event.key === 'ArrowUp' ? -1 : 1)]
        if (!next) return
        place(row, event.key === 'ArrowUp' ? next : next.nextElementSibling)
        handle.focus()
      },
      on,
    )

    list.addEventListener(
      'pointerdown',
      (event) => {
        const handle = (event.target as Element).closest<HTMLElement>('[data-sort-handle]')
        const row = handle?.closest<HTMLElement>('[data-sort-row]')
        if (!handle || !row || event.button !== 0) return
        event.preventDefault()
        handle.setPointerCapture(event.pointerId)
        row.setAttribute('data-sorting', '')
        let grabbed = event.clientY - row.getBoundingClientRect().top
        const drag = new AbortController()
        const during = { signal: drag.signal }
        handle.addEventListener(
          'pointermove',
          (move) => {
            row.style.transform = ''
            const others = rows().filter((r) => r !== row)
            const target = others.find((r) => {
              const box = r.getBoundingClientRect()
              return move.clientY - grabbed + row.offsetHeight / 2 < box.top + box.height / 2
            })
            if ((target ?? null) !== row.nextElementSibling) place(row, target ?? null)
            row.style.transform = `translateY(${move.clientY - grabbed - row.getBoundingClientRect().top}px)`
          },
          during,
        )
        const drop = () => {
          drag.abort()
          grabbed = 0
          const last = row.style.transform
          row.style.transform = ''
          row.removeAttribute('data-sorting')
          if (!calm.matches && last !== '') {
            row.animate([{ transform: last }, { transform: 'none' }], {
              duration: 300,
              easing: 'cubic-bezier(0.34, 1.3, 0.64, 1)',
            })
          }
        }
        handle.addEventListener('pointerup', drop, during)
        handle.addEventListener('pointercancel', drop, during)
      },
      on,
    )
    return () => listeners.abort()
  }, [])

  return (
    <div ref={root} className={className}>
      {children}
    </div>
  )
}
