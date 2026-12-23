import type { DatabaseAddresses } from '@/lib/database-address'

export type DeployAction = 'migrate' | 'migrate-if-empty' | 'skip' | 'refuse'

/**
 * What a build may do to the database.
 *
 * Production brings its database up to date before the new pages go live, and a build with no
 * database is refused, because the pages would fail in front of readers. A preview is anybody's
 * branch, so it may fill a new and empty database and never touches one that holds anything. It
 * does not even connect to the original one, which previews share with production.
 */
export function deployAction(
  vercelEnv: string | undefined,
  addresses: DatabaseAddresses | null,
): DeployAction {
  if (vercelEnv === 'production') return addresses === null ? 'refuse' : 'migrate'
  if (vercelEnv === 'preview' && addresses?.isNew === true) return 'migrate-if-empty'
  return 'skip'
}
