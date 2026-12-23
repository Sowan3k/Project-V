import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { PageCanvas } from '@/components/layout'
import { LegalColumn, LegalList, LegalSection } from '@/components/legal'
import { isLocale } from '@/i18n/config'
import { getDictionary } from '@/i18n/get-dictionary'

/**
 * Privacy. Every claim here was read out of the code, and tests/architecture/legal-pages.test.ts
 * checks the ones that matter against it. Change the code and this text together.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  if (!isLocale(locale)) return {}
  const t = await getDictionary(locale)
  return { title: t.legal.privacyTitle, description: t.legal.privacyLede }
}

export default async function PrivacyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const t = await getDictionary(locale)

  return (
    <PageCanvas sheet="narrow" className="py-8 sm:py-10">
      <LegalColumn title={t.legal.privacyTitle} lede={t.legal.privacyLede} dictionary={t}>

        <LegalSection title={t.legal.principleTitle}>
          <p>{t.legal.principleBody}</p>
        </LegalSection>

        <LegalSection title={t.legal.collectTitle}>
          <LegalList
            items={[
              t.legal.collectEmail,
              t.legal.collectHandle,
              t.legal.collectLink,
              t.legal.collectSession,
              t.legal.collectNotName,
            ]}
          />
        </LegalSection>

        <LegalSection title={t.legal.privateTitle}>
          <p>{t.legal.privateBody}</p>
          <p>{t.legal.privateNoProof}</p>
        </LegalSection>

        <LegalSection title={t.legal.publicTitle}>
          <p>{t.legal.publicBody}</p>
        </LegalSection>

        <LegalSection title={t.legal.trackingTitle}>
          <p>{t.legal.trackingBody}</p>
        </LegalSection>

        <LegalSection title={t.legal.leavingTitle}>
          <p>{t.legal.leavingBody}</p>
          <p>{t.legal.leavingKeeps}</p>
        </LegalSection>

        <LegalSection title={t.legal.processorsTitle}>
          <p>{t.legal.processorsBody}</p>
        </LegalSection>

        <LegalSection title={t.legal.contactTitle}>
          {/* B2 in Phases.md. There is no address to publish yet, and an invented one is worse
              than a visible gap — a contact route that goes nowhere is how a takedown request
              disappears. */}
          <p>{t.legal.contactPending}</p>
        </LegalSection>
      </LegalColumn>
    </PageCanvas>
  )
}
