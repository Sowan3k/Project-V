import { spawnSync } from 'node:child_process'

import { PrismaClient } from '@prisma/client'

import { databaseAddresses } from '@/lib/database-address'
import { deployAction } from './deploy-policy'

/**
 * Runs before `next build` on Vercel (`vercel-build` in package.json).
 *
 * Vercel already holds the database address, so nobody has to copy a password anywhere to apply
 * a migration. A failure here fails the build, and the version that is live stays live.
 *
 * Nothing printed here may name the host or the login. Prisma quotes both in its errors.
 */
const addresses = databaseAddresses(process.env)
const action = deployAction(process.env.VERCEL_ENV, addresses)

function stop(message: string): never {
  console.error(`database: ${message}`)
  process.exit(1)
}

/** A database that sleeps when idle can take half a minute to answer. */
async function connect(url: string): Promise<PrismaClient> {
  const prisma = new PrismaClient({ datasources: { db: { url } }, log: [] })
  for (let attempt = 1; attempt <= 10; attempt += 1) {
    try {
      await prisma.$queryRaw`select 1`
      return prisma
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 4000))
    }
  }
  return stop('it did not answer. Nothing was changed.')
}

async function main(): Promise<void> {
  if (action === 'refuse') stop('no address is set for production.')
  if (action === 'skip' || addresses === null) {
    console.log('database: this build does not change it.')
    // Names only, never values. They show at once whether the prefix or the environment is wrong.
    const names = Object.keys(process.env).filter((name) => /(DATABASE|POSTGRES)_/.test(name))
    console.log(`database: ${process.env.VERCEL_ENV ?? 'local'} build, settings: ${names.sort().join(', ') || 'none'}`)
    return
  }

  const prisma = await connect(addresses.direct)
  if (action === 'migrate-if-empty') {
    const rows = await prisma.$queryRaw<{ tables: bigint }[]>`
      select count(*) as tables from pg_tables where schemaname = 'public'`
    if (Number(rows[0]?.tables ?? 0) > 0) {
      await prisma.$disconnect()
      console.log('database: it already holds tables, so a preview leaves it alone.')
      return
    }
  }
  await prisma.$disconnect()

  const run = spawnSync('npx', ['prisma', 'migrate', 'deploy'], {
    encoding: 'utf8',
    env: {
      ...process.env,
      DATABASE_URL: addresses.direct,
      DATABASE_URL_UNPOOLED: addresses.direct,
    },
  })
  const output = `${run.stdout}\n${run.stderr}`
  for (const name of output.match(/Applying migration `[\w]+`/g) ?? []) console.log(name)
  if (run.status !== 0) {
    stop(`a migration failed (${/P\d{4}/.exec(output)?.[0] ?? 'no code'}). The live version stays.`)
  }
  console.log('database: up to date.')
}

main().catch(() => stop('it could not be prepared. The live version stays.'))
