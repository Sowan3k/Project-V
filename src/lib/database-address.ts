/**
 * Which database this process talks to, and by which of its two addresses.
 *
 * A host gives two: a pooled one for the site's queries, and a direct one for migrations. Hosts
 * name them differently, and Vercel will not let two linked databases share a name. So a new
 * database is linked beside the old one under the prefix `VEX`, and it wins as soon as it is
 * there. Unlinking it puts the site back where it was.
 *
 * It counts only inside a Vercel deployment. On a computer that has pulled Vercel's settings, the
 * tests check that `DATABASE_URL` is disposable, and must not then write to the live database.
 */
export interface DatabaseAddresses {
  /** For the site. */
  readonly app: string
  /** For migrations, which need one connection of their own. */
  readonly direct: string
  /** True for a database linked as Prisma Postgres, false for the original pair of names. */
  readonly isNew: boolean
}

type Environment = Readonly<Record<string, string | undefined>>

const read = (env: Environment, name: string): string | null => {
  const value = env[name]?.trim()
  return value === undefined || value === '' ? null : value
}

export function databaseAddresses(env: Environment): DatabaseAddresses | null {
  const deployed = env.VERCEL_ENV === 'production' || env.VERCEL_ENV === 'preview'
  // Vercel uses a prefix exactly as it is typed, so it may come without its underscore.
  for (const prefix of deployed ? ['VEX_', 'VEX'] : []) {
    const linked = read(env, `${prefix}DATABASE_URL`)
    if (linked === null) continue
    const pooled = read(env, `${prefix}DATABASE_URL_POOLED`)
    return { app: forPooler(pooled ?? linked), direct: linked, isNew: true }
  }

  const url = read(env, 'DATABASE_URL')
  if (url === null) return null

  // The same host linked without a prefix. There `DATABASE_URL` is the direct address.
  const pooled = deployed ? read(env, 'DATABASE_URL_POOLED') : null
  if (pooled !== null) return { app: forPooler(pooled), direct: url, isNew: true }

  return { app: url, direct: read(env, 'DATABASE_URL_UNPOOLED') ?? url, isNew: false }
}

/**
 * A pooler hands each transaction to any free connection, so a prepared statement does not
 * survive to the next one. `pgbouncer=true` tells Prisma not to count on it.
 */
function forPooler(address: string): string {
  if (!URL.canParse(address)) return address
  const url = new URL(address)
  if (!url.hostname.startsWith('pooled.')) return address
  if (!url.searchParams.has('pgbouncer')) url.searchParams.set('pgbouncer', 'true')
  if (!url.searchParams.has('connection_limit')) url.searchParams.set('connection_limit', '5')
  return url.toString()
}
