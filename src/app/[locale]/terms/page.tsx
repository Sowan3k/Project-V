import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { PageCanvas } from '@/components/layout'
import { LegalColumn, LegalSection } from '@/components/legal'
import { isLocale } from '@/i18n/config'
import { getDictionary } from '@/i18n/get-dictionary'

/**
 * Terms. Each section states a rule the software already enforces, or says plainly that the
 * platform is not an authority and has checked nothing.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  if (!isLocale(locale)) return {}
  const t = await getDictionary(locale)
  return { title: t.legal.termsTitle, description: t.legal.termsLede }
}

export default async function TermsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const t = await getDictionary(locale)

  return (
    <PageCanvas sheet="narrow" className="py-8 sm:py-10">
      <LegalColumn title={t.legal.termsTitle} lede={t.legal.termsLede} dictionary={t}>

        <LegalSection title={t.legal.notAdviceTitle}>
          <p>{t.legal.notAdviceBody}</p>
        </LegalSection>

        <LegalSection title={t.legal.noGuaranteeTitle}>
          <p>{t.legal.noGuaranteeBody}</p>
        </LegalSection>

        <LegalSection title={t.legal.contributingTitle}>
          <p>{t.legal.contributingBody}</p>
          <p>{t.legal.contributingRules}</p>
        </LegalSection>

        <LegalSection title={t.legal.moderationTitle}>
          <p>{t.legal.moderationBody}</p>
        </LegalSection>

        <LegalSection title={t.legal.freeTitle}>
          <p>{t.legal.freeBody}</p>
        </LegalSection>

        <LegalSection title={t.legal.liabilityTitle}>
          <p>{t.legal.liabilityBody}</p>
        </LegalSection>

        <LegalSection title={t.legal.contactTitle}>
          <p>{t.legal.contactPending}</p>
        </LegalSection>
      </LegalColumn>
    </PageCanvas>
  )
}
