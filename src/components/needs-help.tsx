import Link from 'next/link'

import { DISCLOSURE } from '@/components/form-parts'
import { Caution } from '@/components/trust'
import { ContributorLink, Disclosure } from '@/components/ui'
import type { Dictionary } from '@/i18n/dictionaries/en'
import { informationName } from '@/i18n/own-names'
import type { AttentionItem, RouteAttention } from '@/server/routes/read'

/**
 * The information behind the passport's two counts, each linked to where it stands (FR-50).
 * Contested is not wrong, and the list says so (invariant 15). A route with nothing on the list
 * shows nothing. `needs-help` sits inside the disclosure, so a link to it opens the list.
 */
export function NeedsHelp({
  attention,
  locale,
  slug,
  stepOrder,
  dictionary: t,
}: {
  attention: RouteAttention
  locale: string
  slug: string
  /** The road's own order, so the list reads in the order somebody walks the route. */
  stepOrder: ReadonlyMap<string, number>
  dictionary: Dictionary
}) {
  const ordered = (items: readonly AttentionItem[]) =>
    [...items].sort(
      (a, b) =>
        (stepOrder.get(a.stepId) ?? Number.MAX_SAFE_INTEGER) -
        (stepOrder.get(b.stepId) ?? Number.MAX_SAFE_INTEGER),
    )
  const groups = [
    {
      title: t.needsHelp.reviewTitle(attention.needsReview.length),
      note: null,
      items: ordered(attention.needsReview),
    },
    {
      title: t.needsHelp.contestedTitle(attention.contested.length),
      note: t.needsHelp.contestedIsNotWrong,
      items: ordered(attention.contested),
    },
  ].filter((group) => group.items.length > 0)
  if (groups.length === 0) return null

  return (
    <Disclosure summary={t.needsHelp.title} className={DISCLOSURE}>
      <div id="needs-help" className="scroll-mt-20 space-y-6 pb-4">
        {groups.map((group) => (
          <section key={group.title}>
            <h3 className="text-body font-semibold text-ink-900">{group.title}</h3>
            {group.note === null ? null : (
              <p className="mt-0.5 text-meta text-ink-500">{group.note}</p>
            )}
            <ul className="mt-2 divide-y divide-hairline border-y border-hairline">
              {group.items.map((item) => (
                <Item key={item.fieldId} item={item} locale={locale} slug={slug} dictionary={t} />
              ))}
            </ul>
          </section>
        ))}
      </div>
    </Disclosure>
  )
}

function Item({
  item,
  locale,
  slug,
  dictionary: t,
}: {
  item: AttentionItem
  locale: string
  slug: string
  dictionary: Dictionary
}) {
  const link =
    'inline-flex min-h-11 items-center font-medium text-brand-700 underline decoration-hairline underline-offset-2 transition-colors hover:text-brand-900 hover:decoration-current lg:min-h-9'
  return (
    <li className="py-3 text-meta">
      <p className="text-ink-500">
        {item.stepLabel} · {informationName(item, t)}
      </p>
      <p className="mt-0.5 line-clamp-2 text-body text-ink-900">
        {item.valueText ?? <span className="text-ink-500">{t.needsHelp.withheld}</span>}
      </p>
      <p className="mt-0.5 text-ink-700">
        {item.reasons.map((reason) => t.needsHelp.reason[reason]).join('. ')}
      </p>
      {item.challenges.map((challenge) => (
        <Caution key={challenge.id}>
          <span className="font-medium">{t.challengeReason[challenge.reason]}</span>
          {challenge.note === null ? null : <>: “{challenge.note}”</>}{' '}
          <span className="text-ink-700">
            {challenge.createdAt.toISOString().slice(0, 10)}
            {challenge.authorHandle === null ? null : (
              <>
                {', '}
                <ContributorLink handle={challenge.authorHandle} locale={locale} />
              </>
            )}
          </span>
        </Caution>
      ))}
      {item.stepArchived ? (
        <Link href={`/${locale}/routes/${slug}/history`} className={link}>
          {t.needsHelp.archivedStep}
        </Link>
      ) : (
        <Link
          href={`/${locale}/routes/${slug}?step=${encodeURIComponent(item.stepId)}#field-${item.fieldId}`}
          className={link}
        >
          {t.needsHelp.goToField}
        </Link>
      )}
    </li>
  )
}
