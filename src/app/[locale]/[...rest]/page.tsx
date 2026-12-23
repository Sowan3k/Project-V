import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { DEFAULT_LOCALE } from '@/i18n/config'
import { getDictionary } from '@/i18n/get-dictionary'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary(DEFAULT_LOCALE)
  return { title: t.notFound.title }
}

/** Any address no other page answers. Without it Next serves its own unbranded 404. */
export default function UnknownPage(): never {
  notFound()
}
