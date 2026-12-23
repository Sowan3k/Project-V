'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'

import { FormField } from '@/components/ui'
import { OWN_KIND_ICONS, OWN_KIND_TONES, STEP_CATEGORIES, StepCategory } from '@/domain/enums'
import type { OwnKind } from '@/domain/graph/types'
import type { Dictionary } from '@/i18n/dictionaries/en'
import { LIMITS } from '@/lib/contribution-input'
import { CategoryIcon, OWN_ICON, OWN_TONE, stageStyle } from '@/renderer'

export type OwnWords = Dictionary['own'] & {
  readonly kinds: Dictionary['stepCategory']
  readonly chooseOne: string
}

interface Choice {
  readonly value: string
  readonly label: string
}

/**
 * A list with an "other" at its end. Choosing that one asks for the contributor's own words, and
 * for whatever else `children` hold. The words are optional on the server, because without a
 * script the box never appears.
 */
export function OwnChoice({
  name,
  label,
  hint,
  choices,
  empty,
  defaultValue = '',
  own,
  size,
  className,
  /** In the new-route form a row that is not ticked needs no answers, so that form decides. */
  whenTicked = false,
  onName,
  children,
}: {
  name: string
  label: ReactNode
  hint?: string
  choices: readonly Choice[]
  /** The first line of the list, when nothing is chosen yet. */
  empty?: { readonly label: string; readonly allowed: boolean }
  defaultValue?: string
  own: { value: string; name: string; label: string; hint: string; defaultValue?: string | null }
  size?: 'compact'
  className: string
  whenTicked?: boolean
  onName?: (name: string) => void
  children?: ReactNode
}) {
  const select = useRef<HTMLSelectElement>(null)
  const [value, setValue] = useState(defaultValue)
  const needed = whenTicked ? { 'data-needed': true } : { required: true }

  // A sent form is reset by the browser, which does not tell React what the list shows now.
  useEffect(() => {
    const form = select.current?.form
    const settle = () => queueMicrotask(() => setValue(select.current?.value ?? ''))
    form?.addEventListener('reset', settle)
    return () => form?.removeEventListener('reset', settle)
  }, [])

  return (
    <>
      <FormField label={label} hint={hint} size={size}>
        <select
          ref={select}
          name={name}
          defaultValue={defaultValue}
          onChange={(event) => setValue(event.target.value)}
          className={className}
          {...(empty?.allowed ? {} : needed)}
        >
          {empty === undefined ? null : (
            <option value="" disabled={!empty.allowed}>
              {empty.label}
            </option>
          )}
          {choices.map((choice) => (
            <option key={choice.value} value={choice.value}>
              {choice.label}
            </option>
          ))}
        </select>
      </FormField>
      {value === own.value ? (
        <>
          <FormField label={own.label} hint={own.hint} size={size}>
            <input
              type="text"
              name={own.name}
              maxLength={LIMITS.ownKind}
              defaultValue={own.defaultValue ?? ''}
              onChange={(event) => onName?.(event.target.value.trim())}
              className={className}
              {...needed}
            />
          </FormField>
          {children}
        </>
      ) : null}
    </>
  )
}

const SWATCH =
  'relative flex h-11 min-w-0 cursor-pointer items-center justify-center rounded-control transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand-700 lg:h-9'

/** What kind of stage it is. For a kind of their own: its name, its icon, its colour, and how that looks. */
export function StageKindFields({
  row = '',
  label,
  hint,
  category,
  own = null,
  className,
  whenTicked = false,
  words: t,
}: {
  /** The ending of the field names, where one form holds many stages. */
  row?: string
  label: string
  hint?: string
  /** Null when nothing is chosen yet. */
  category: StepCategory | null
  own?: OwnKind | null
  className: string
  whenTicked?: boolean
  words: OwnWords
}) {
  const [name, setName] = useState(own?.name ?? '')
  const [icon, setIcon] = useState(own?.icon ?? OWN_KIND_ICONS[0])
  const [tone, setTone] = useState(own?.tone ?? OWN_KIND_TONES[0])
  const style = stageStyle({ category: StepCategory.other_stage, own: { name, icon, tone } })

  return (
    <OwnChoice
      name={`category${row}`}
      label={label}
      hint={hint}
      size="compact"
      choices={STEP_CATEGORIES.map((kind) => ({ value: kind, label: t.kinds[kind] }))}
      empty={category === null ? { label: t.chooseOne, allowed: false } : undefined}
      defaultValue={category ?? ''}
      own={{
        value: StepCategory.other_stage,
        name: `ownName${row}`,
        label: t.kind,
        hint: t.kindHint,
        defaultValue: own?.name,
      }}
      className={className}
      whenTicked={whenTicked}
      onName={setName}
    >
      <div data-own-look className="@container col-span-full rounded-control bg-surface-muted p-4">
        {/* Under the name, so it is in sight while the icon and the colour change. */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-hairline pb-4">
          <p className="text-meta text-ink-700">{t.preview}</p>
          <p
            data-own-preview
            className="inline-flex max-w-full items-center gap-2 rounded-control py-1.5 pr-3 pl-1.5 text-meta font-semibold"
            style={{ backgroundColor: style.fill, color: style.ink }}
          >
            <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" className="shrink-0">
              <rect width="24" height="24" rx="6" fill={style.line} />
              <CategoryIcon style={style} cx={12} cy={12} size={15} colour="var(--color-surface)" />
            </svg>
            <span className="min-w-0 break-words">{name || t.kinds.other_stage}</span>
          </p>
        </div>
        <fieldset className="mt-4">
          <legend className="text-meta font-medium text-ink-900">{t.icon}</legend>
          <div className="mt-1 grid max-w-96 grid-cols-6 gap-1 @xs:grid-cols-8">
            {OWN_KIND_ICONS.map((id) => (
              <label
                key={id}
                title={t.icons[id]}
                className={`${SWATCH} hover:bg-surface has-checked:bg-surface has-checked:ring-2 has-checked:ring-brand-700`}
              >
                <input
                  type="radio"
                  name={`ownIcon${row}`}
                  value={id}
                  aria-label={t.icons[id]}
                  checked={icon === id}
                  onChange={() => setIcon(id)}
                  className="absolute inset-0 cursor-pointer opacity-0"
                />
                <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
                  <CategoryIcon style={{ ...style, icon: OWN_ICON[id] }} cx={12} cy={12} size={22} />
                </svg>
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset className="mt-4">
          <legend className="text-meta font-medium text-ink-900">{t.tone}</legend>
          <div className="mt-1 grid max-w-96 grid-cols-6 gap-1 @xs:grid-cols-8">
            {OWN_KIND_TONES.map((id) => (
              <label key={id} title={t.tones[id]} className={SWATCH}>
                <input
                  type="radio"
                  name={`ownTone${row}`}
                  value={id}
                  aria-label={t.tones[id]}
                  checked={tone === id}
                  onChange={() => setTone(id)}
                  className="peer absolute inset-0 cursor-pointer opacity-0"
                />
                <span
                  aria-hidden="true"
                  className="size-6 rounded-full outline-offset-3 outline-brand-700 peer-checked:outline-2"
                  style={{ backgroundColor: OWN_TONE[id].line }}
                />
              </label>
            ))}
          </div>
        </fieldset>
      </div>
    </OwnChoice>
  )
}

/** One length, or a range from the shorter to the longer. */
export function LengthFields({
  row = '',
  from,
  to,
  max,
  className,
  words: t,
}: {
  row?: string
  from?: number | null
  to?: number | null
  max: number
  className: string
  words: Dictionary['length']
}) {
  const [shortest, setShortest] = useState(from == null ? '' : String(from))
  const [longest, setLongest] = useState(to == null ? '' : String(to))
  const box = { type: 'number', max, step: 1, inputMode: 'numeric', className } as const
  return (
    <fieldset className="min-w-0">
      <legend className="text-meta font-medium text-ink-900">{t.label}</legend>
      <div className="flex items-baseline gap-2 text-meta text-ink-700">
        <input
          {...box}
          name={`typicalDurationDays${row}`}
          aria-label={t.from}
          min={0}
          defaultValue={from ?? ''}
          required={longest !== ''}
          onChange={(event) => setShortest(event.target.value)}
        />
        {t.between}
        <input
          {...box}
          name={`longestDurationDays${row}`}
          aria-label={t.to}
          min={shortest === '' ? 0 : shortest}
          defaultValue={to ?? ''}
          onChange={(event) => setLongest(event.target.value)}
        />
      </div>
      <p className="mt-1 text-meta text-ink-500">{t.hint}</p>
    </fieldset>
  )
}
