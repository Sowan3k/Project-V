'use client'

import { use, useEffect, useState } from 'react'

import { PhosphorGarden } from '@/components/ui/phosphor-garden'

const KEY = 'vx-ground'

/**
 * Settles once the whole page is here. Next starts React while a long page is still arriving, and
 * this version of React loses its place in the HTML when it has to stop in the middle of a drawing
 * for data that is on its way. It then reports an error and draws the page again. This component
 * comes first on every page, so one wait here lets React start when nothing is missing.
 */
const arrived =
  typeof document === 'undefined' || document.readyState !== 'loading'
    ? null
    : new Promise<void>((resolve) => {
        document.addEventListener('DOMContentLoaded', () => resolve(), { once: true })
      })

/**
 * The ground behind every page. It moves by itself, so a reader can stop it: the footer's button
 * is found by its attribute, and the choice is kept in this browser. Without a script the ground
 * is one plain colour and the button is not shown.
 */
export function PageGround() {
  if (arrived !== null) use(arrived)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    const show = (next: boolean) => {
      setPaused(next)
      document.documentElement.dataset.ground = next ? 'paused' : 'moving'
    }
    const stored = () => {
      try {
        return localStorage.getItem(KEY)
      } catch {
        return null
      }
    }
    show(stored() === 'paused')
    const onClick = (event: MouseEvent) => {
      if (!(event.target instanceof Element) || !event.target.closest('[data-ground-toggle]'))
        return
      const next = document.documentElement.dataset.ground !== 'paused'
      show(next)
      try {
        localStorage.setItem(KEY, next ? 'paused' : 'moving')
      } catch {
        // Storage can be off. The choice then lasts until the page is reloaded.
      }
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [])

  return (
    <div aria-hidden="true" className="vx-ground fixed inset-x-0 top-0 -z-10 h-lvh">
      <PhosphorGarden className="size-full" paused={paused} />
    </div>
  )
}
