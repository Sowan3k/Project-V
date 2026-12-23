import type { ReactNode } from 'react'

import { ContentColumn } from '@/components/layout'
import { Caution } from '@/components/trust'
import type { Dictionary } from '@/i18n/dictionaries/en'

/** The one reading column both legal pages use: title, lede, the draft notice, then sections. */
export function LegalColumn({
  title,
  lede,
  dictionary: t,
  children,
}: {
  title: string
  lede: string
  dictionary: Dictionary
  children: ReactNode
}) {
  return (
    <ContentColumn width="reading">
      <h1 className="text-title font-semibold text-ink-900">{title}</h1>
      <p className="mt-2 text-panel text-ink-700">{lede}</p>
      <LegalDraftBanner dictionary={t} />
      {children}
    </ContentColumn>
  )
}

/** Shown until the owner adopts the pages: the text describes the code and is not yet a promise. */
function LegalDraftBanner({ dictionary: t }: { dictionary: Dictionary }) {
  return (
    <div className="mt-6 rounded-control border border-hairline bg-surface p-4">
      <p className="text-body font-semibold text-ink-900">{t.legal.draftBannerTitle}</p>
      <div className="mt-1">
        <Caution>{t.legal.draftBannerBody}</Caution>
      </div>
    </div>
  )
}

/** One section: a heading and its prose. */
export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-8 border-t border-hairline pt-6">
      <h2 className="text-section font-semibold text-ink-900">{title}</h2>
      <div className="mt-2 space-y-3 text-body text-ink-700">{children}</div>
    </section>
  )
}

/** A plain list. Used where a sentence would bury the enumeration it is making. */
export function LegalList({ items }: { items: readonly string[] }) {
  return (
    <ul className="list-disc space-y-2 pl-5 marker:text-ink-500">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  )
}
