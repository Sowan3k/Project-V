'use client'

import { useEffect, useState } from 'react'

import { PhosphorGarden } from '@/components/ui/phosphor-garden'

const KEY = 'vx-ground'

/**
 * The ground behind every page. It moves by itself, so a reader can stop it: the footer's button
 * is found by its attribute, and the choice is kept in this browser. Without a script the ground
 * is one plain colour and the button is not shown.
 */
export function PageGround() {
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
