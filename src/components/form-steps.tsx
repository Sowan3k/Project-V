'use client'

import { useEffect, useRef, type ReactNode } from 'react'

export interface SimilarRoute {
  readonly title: string
  readonly href: string
}

/**
 * Shows a long form one part at a time. The server renders every part, so without a script the
 * form is one page with one button and publishes the same thing.
 *
 * Parts carry `data-part`; `data-next` and `data-back` move between them. A part is only left
 * when its own answers are valid. `data-stage` rows keep their order in the document, which is
 * the order the server reads.
 */
export function FormSteps({
  similar,
  children,
}: {
  /** Routes that already cover the same journey. Shown once, and never a refusal. */
  similar: (from: string, to: string, level: string) => Promise<readonly SimilarRoute[]>
  children: ReactNode
}) {
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const box = root.current
    const form = box?.querySelector('form')
    if (!box || !form) return
    const listeners = new AbortController()
    const on = { signal: listeners.signal }
    const all = <T extends HTMLElement>(selector: string) => [...box.querySelectorAll<T>(selector)]
    const parts = all('[data-part]')
    const marks = all('[data-mark]')
    const control = (name: string) =>
      form.elements.namedItem(name) as HTMLInputElement | HTMLSelectElement | null
    let at = 0
    let suggested = ''
    let seen = ''

    const show = (next: number) => {
      at = Math.min(Math.max(next, 0), parts.length - 1)
      parts.forEach((part, i) => part.toggleAttribute('data-off', i !== at))
      marks.forEach((mark, i) => {
        if (i === at) mark.setAttribute('aria-current', 'step')
        else mark.removeAttribute('aria-current')
        mark.toggleAttribute('data-done', i < at)
      })
      if (at === parts.length - 1) review()
      parts[at]?.querySelector<HTMLElement>('[data-part-title]')?.focus({ preventScroll: true })
      box.scrollIntoView({ block: 'start' })
    }

    const chosen = () =>
      all('[data-stage]').filter((row) => row.querySelector<HTMLInputElement>('[data-tick]')?.checked)

    /** The last part repeats the choices, and proposes a name the contributor can replace. */
    const review = () => {
      const list = box.querySelector('[data-review]')
      const stages = chosen()
      list?.replaceChildren(
        ...stages.map((row) => {
          const item = document.createElement('li')
          item.textContent = row.querySelector<HTMLInputElement>('[data-name]')?.value.trim() ?? ''
          const fit = row.querySelector<HTMLSelectElement>('[data-fit]')
          if (fit && fit.value !== 'everyone') {
            const note = document.createElement('span')
            note.className = 'block text-meta text-ink-500'
            note.textContent = fit.selectedOptions[0]?.text ?? ''
            item.append(note)
          }
          return item
        }),
      )
      box.querySelector('[data-review-none]')?.toggleAttribute('hidden', stages.length > 0)

      const title = control('title')
      const words = (name: string) => {
        const select = control(name)
        const own = control(`${name}Name`)?.value.trim()
        if (own) return own
        return select instanceof HTMLSelectElement && select.value !== ''
          ? (select.selectedOptions[0]?.text ?? '')
          : ''
      }
      if (title && (title.value.trim() === '' || title.value === suggested)) {
        suggested = (title.dataset.pattern ?? '')
          .replace('{level}', words('studyLevel'))
          .replace('{country}', words('destinationCountry'))
        title.value = suggested
      }
    }

    /** Opens whatever hides the first bad answer, then lets the browser explain it. */
    const valid = (part: HTMLElement | undefined) => {
      const from = control('originCountry')
      const to = control('destinationCountry')
      to?.setCustomValidity(
        to.value !== '' && to.value === from?.value ? (to.dataset.same ?? '') : '',
      )
      // A ticked stage needs its name and kind. An unticked one needs nothing.
      for (const row of part?.querySelectorAll<HTMLElement>('[data-stage]') ?? []) {
        const ticked = row.querySelector<HTMLInputElement>('[data-tick]')?.checked ?? false
        for (const needed of row.querySelectorAll<HTMLInputElement>('[data-needed]')) needed.required = ticked
      }
      // A choice parts from a stage, so the first one ticked has to be for everyone.
      const fits = [...(part?.querySelectorAll<HTMLSelectElement>('[data-fit]') ?? [])]
      for (const fit of fits) fit.setCustomValidity('')
      const [first, second] = chosen().map((row) => row.querySelector<HTMLSelectElement>('[data-fit]'))
      if (first && first.value !== 'everyone') first.setCustomValidity(first.dataset.first ?? '')
      else if (second?.value === 'instead') second.setCustomValidity(second.dataset.first ?? '')
      const bad = part?.querySelector<HTMLInputElement>('input:invalid, select:invalid, textarea:invalid')
      if (!bad) return true
      const fold = bad.closest('details')
      if (fold) fold.open = true
      bad.reportValidity()
      return false
    }

    const showSimilar = async () => {
      const notice = box.querySelector<HTMLElement>('[data-similar]')
      const journey = ['originCountry', 'destinationCountry', 'studyLevel'].map(
        (name) => control(name)?.value ?? '',
      )
      const key = journey.join()
      if (!notice || key === seen) return false
      seen = key
      const [from = '', to = '', level = ''] = journey
      // A failed look-up must not stop somebody from contributing.
      const found = await similar(from, to, level).catch(() => [])
      notice.hidden = found.length === 0
      notice.querySelector('ul')?.replaceChildren(
        ...found.map(({ title, href }) => {
          const item = document.createElement('li')
          const link = document.createElement('a')
          link.href = href
          link.textContent = title
          item.append(link)
          return item
        }),
      )
      if (found.length > 0) notice.focus()
      return found.length > 0
    }

    const forward = async () => {
      if (!valid(parts[at])) return
      const button = parts[at]?.querySelector<HTMLButtonElement>('[data-next]')
      if (at === 0) {
        if (button) button.disabled = true
        const stop = await showSimilar()
        if (button) button.disabled = false
        if (stop || listeners.signal.aborted) return
      }
      show(at + 1)
    }

    box.addEventListener(
      'click',
      (event) => {
        const button = (event.target as Element).closest('button')
        if (!button) return
        if (button.hasAttribute('data-next')) void forward()
        if (button.hasAttribute('data-back')) show(at - 1)
        if (button.hasAttribute('data-own-add')) {
          const spare = all('[data-stage][hidden]')
          const row = spare[0]
          if (!row) return
          // After the last stage they chose, or at the top while nothing is chosen.
          const last = chosen().at(-1)
          if (last) last.after(row)
          else row.parentElement?.prepend(row)
          row.hidden = false
          const tick = row.querySelector<HTMLInputElement>('[data-tick]')
          if (tick) tick.checked = true
          const fold = row.querySelector('details')
          if (fold) fold.open = true
          row.querySelector<HTMLInputElement>('[data-name]')?.focus()
          if (spare.length === 1) button.hidden = true
        }
      },
      on,
    )

    box.addEventListener(
      'input',
      (event) => {
        const input = event.target as HTMLInputElement
        const row = input.closest<HTMLElement>('[data-stage]')
        if (!row) return
        const label = row.querySelector<HTMLElement>('[data-shown-name]')
        if (label && input.hasAttribute('data-name'))
          label.textContent = input.value.trim() || (label.dataset.shownName ?? '')
      },
      on,
    )

    form.addEventListener(
      'submit',
      (event) => {
        // Return in an early part means "go on", not "publish".
        if (at < parts.length - 1) {
          event.preventDefault()
          event.stopPropagation()
          void forward()
          return
        }
        // Two quick presses would publish two routes.
        if (form.hasAttribute('data-sent')) {
          event.preventDefault()
          event.stopPropagation()
          return
        }
        form.setAttribute('data-sent', '')
      },
      { ...on, capture: true },
    )

    return () => {
      listeners.abort()
      if (!form.hasAttribute('data-sent')) return
      // The route has replaced this form, but the router keeps the old scroll position and drops
      // the address's fragment. Start at the top, or at the guide where it sits further down.
      window.scrollTo({ top: 0, behavior: 'instant' })
      const guide = document.getElementById('build-guide')
      if (guide && guide.getBoundingClientRect().top > window.innerHeight / 2)
        guide.scrollIntoView({ block: 'start', behavior: 'instant' })
    }
  }, [similar])

  return (
    <div ref={root} className="scroll-mt-24">
      {children}
    </div>
  )
}
