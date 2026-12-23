import { readdirSync } from 'node:fs'

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { CountryFlag } from '@/components/country-flag'

const files = readdirSync('public/flags')
  .filter((file) => file.endsWith('.svg'))
  .map((file) => file.slice(0, 2))

describe('CountryFlag', () => {
  it('shows a drawing for every flag file, whatever the case of the code', () => {
    expect(files.length).toBeGreaterThan(240)
    for (const code of files) {
      expect(renderToStaticMarkup(CountryFlag({ code: code.toUpperCase() })), code).toContain(
        `/flags/${code}.svg`,
      )
    }
  })

  it('shows letters, and asks for no file, for a code that has no flag', () => {
    const html = renderToStaticMarkup(CountryFlag({ code: 'ZZ' }))
    expect(html).toContain('ZZ')
    expect(html).not.toContain('<img')
  })
})
