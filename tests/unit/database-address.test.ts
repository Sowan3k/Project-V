import { describe, expect, it } from 'vitest'

import { databaseAddresses } from '@/lib/database-address'
import { deployAction } from '../../scripts/db/deploy-policy'

const VERCEL = { VERCEL_ENV: 'production' }
const OLD = {
  DATABASE_URL: 'postgresql://u:p@old-pooler.example/db',
  DATABASE_URL_UNPOOLED: 'postgresql://u:p@old.example/db',
}
const DIRECT = 'postgres://u:p%23q@db.prisma.io:5432/postgres?sslmode=require'
const POOLED = 'postgres://u:p%23q@pooled.db.prisma.io:5432/postgres?sslmode=require'

describe('which database the site talks to', () => {
  it('uses the original pair as they are', () => {
    expect(databaseAddresses(OLD)).toEqual({
      app: OLD.DATABASE_URL,
      direct: OLD.DATABASE_URL_UNPOOLED,
      isNew: false,
    })
  })

  it('prefers a database linked beside it, pooled for the site and direct for migrations', () => {
    const found = databaseAddresses({
      ...VERCEL,
      ...OLD,
      VEX_DATABASE_URL: DIRECT,
      VEX_DATABASE_URL_POOLED: POOLED,
    })
    expect(found?.direct).toBe(DIRECT)
    expect(found?.isNew).toBe(true)
    expect(found?.app).toBe(`${POOLED}&pgbouncer=true&connection_limit=5`)
  })

  it('reads the same host linked without a prefix, where DATABASE_URL is the direct one', () => {
    const found = databaseAddresses({
      ...VERCEL,
      DATABASE_URL: DIRECT,
      DATABASE_URL_POOLED: POOLED,
    })
    expect(found?.direct).toBe(DIRECT)
    expect(found?.app).toContain('pooled.db.prisma.io')
  })

  it('never mixes the new database with the old one', () => {
    const found = databaseAddresses({ ...VERCEL, ...OLD, VEX_DATABASE_URL: DIRECT })
    expect(found).toEqual({ app: DIRECT, direct: DIRECT, isNew: true })
  })

  it('accepts the prefix typed without its underscore', () => {
    const found = databaseAddresses({
      ...VERCEL,
      ...OLD,
      VEXDATABASE_URL: DIRECT,
      VEXDATABASE_URL_POOLED: POOLED,
    })
    expect(found?.direct).toBe(DIRECT)
    expect(found?.app).toContain('pooled.db.prisma.io')
  })

  it('ignores a linked database outside a deployment, so local tests cannot reach the live one', () => {
    for (const VERCEL_ENV of [undefined, 'development']) {
      const found = databaseAddresses({
        ...OLD,
        VERCEL_ENV,
        VEX_DATABASE_URL: DIRECT,
        VEX_DATABASE_URL_POOLED: POOLED,
        DATABASE_URL_POOLED: POOLED,
      })
      expect(found?.app).toBe(OLD.DATABASE_URL)
      expect(found?.direct).toBe(OLD.DATABASE_URL_UNPOOLED)
    }
  })

  it('treats a blank value as no value', () => {
    expect(databaseAddresses({ DATABASE_URL: ' ' })).toBeNull()
    expect(databaseAddresses({ ...VERCEL, ...OLD, VEX_DATABASE_URL: '' })?.isNew).toBe(false)
  })
})

describe('what a build may do to the database', () => {
  const old = databaseAddresses(OLD)
  const fresh = databaseAddresses({ ...VERCEL, VEX_DATABASE_URL: DIRECT })

  it('brings production up to date, and refuses a production with no database', () => {
    expect(deployAction('production', old)).toBe('migrate')
    expect(deployAction('production', fresh)).toBe('migrate')
    expect(deployAction('production', null)).toBe('refuse')
  })

  it('never lets a preview touch the original database, which production shares', () => {
    expect(deployAction('preview', old)).toBe('skip')
    expect(deployAction('preview', null)).toBe('skip')
  })

  it('lets a preview fill a new database only when it is empty', () => {
    expect(deployAction('preview', fresh)).toBe('migrate-if-empty')
  })

  it('does nothing anywhere else', () => {
    expect(deployAction(undefined, fresh)).toBe('skip')
    expect(deployAction('development', fresh)).toBe('skip')
  })
})
