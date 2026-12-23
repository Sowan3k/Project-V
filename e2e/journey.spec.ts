import { randomUUID } from 'node:crypto'

import { expect, test, type BrowserContext, type Browser, type Locator, type Page } from '@playwright/test'

import { generateHandle } from '../src/server/auth/handle'
import { prisma } from '../src/server/db/client'

/**
 * My Journey in a browser — Phase 7. FR-23, FR-24, FR-25, FR-26, FR-41.
 *
 * ─────────────────────────────────────────────────────────────────────────────────────────
 * **Sessions are fabricated in the database, not through a test-only sign-in.**
 *
 * The obvious way to test a signed-in flow is to add a credentials provider behind a flag.
 * That flag is then one misconfiguration away from being a password-free login on the real
 * site, and the whole reason this platform holds so little personal data is that it does not
 * take that kind of risk.
 *
 * Because Auth.js is configured with database sessions, a session is simply a row. The test
 * harness has database access, so it writes one and sets the cookie the browser would have
 * received. **The application contains no test-only authentication path at all** — nothing to
 * misconfigure, nothing to leave switched on.
 *
 * Two users are created, and the second exists solely to try to see the first one's notes.
 */

const seeded = !process.env.E2E_BASE_URL

/**
 * The cookie Auth.js reads for a database session over plain http.
 *
 * Read out of `@auth/core` rather than guessed: the prefix becomes `__Secure-` only when the
 * configured URL is https, which a local CI run is not.
 */
const SESSION_COOKIE = 'authjs.session-token'
const BASE_URL = process.env.E2E_BASE_URL ?? 'http://127.0.0.1:3100'

/** Opens the first stage of the followed route. One stage is open at a time, at `?step=`. */
async function openFirstStage(page: Page): Promise<Locator> {
  await page.getByRole('complementary', { name: /my journey/i }).locator('ol a').first().click()
  await expect(page).toHaveURL(/\?step=/)
  const form = stageForm(page)
  await expect(form).toBeVisible()
  return form
}

function stageForm(page: Page): Locator {
  return page.locator('form').filter({ has: page.locator('input[name="status"]') })
}

/** Saves a note and proves the server has it, by reading it back after a reload. */
async function saveNote(page: Page, form: Locator, note: string): Promise<void> {
  await form.locator('textarea[name="privateNote"]').fill(note)
  const saved = page.waitForResponse((response) => response.request().method() === 'POST')
  await form.getByRole('button', { name: 'Save' }).click()
  await saved
  await page.reload()
  await expect(stageForm(page).locator('textarea[name="privateNote"]')).toHaveValue(note)
}

async function signedInContext(browser: Browser): Promise<{ context: BrowserContext; userId: string }> {
  const user = await prisma.user.create({
    data: { handle: generateHandle(), email: `e2e-${randomUUID()}@example.test` },
  })
  const sessionToken = randomUUID()
  await prisma.session.create({
    data: {
      sessionToken,
      userId: user.id,
      expires: new Date(Date.now() + 24 * 60 * 60 * 1000),
    },
  })

  const context = await browser.newContext()
  // By URL rather than by domain/path: fewer ways to get subtly wrong, and it follows
  // whatever base URL the run is using.
  await context.addCookies([
    { name: SESSION_COOKIE, value: sessionToken, url: BASE_URL },
  ])

  return { context, userId: user.id }
}

test.describe('a private journey', () => {
  test.skip(!seeded, 'needs a seeded route and database access; the deployed target has neither')

  test('anonymous visitors are invited to sign in, and see nobody’s progress', async ({ page }) => {
    await page.goto('/en/routes/e2e-test-route/journey')

    // The tab exists for everyone, so the navigation does not rearrange itself around who is
    // signed in — but an anonymous visitor sees an invitation, never data.
    await expect(page.getByRole('heading', { name: /my journey/i })).toBeVisible()
    await expect(page.getByText(/sign in to follow this route/i)).toBeVisible()

    // Assert the absence of the controls and data, not of words. `privateExplainer`
    // legitimately reads "Only you can see your progress, dates and notes" — it is
    // the sentence that *promises* privacy, and matching on its wording was a bad proxy for
    // matching on a leak.
    expect(await page.locator('textarea[name="privateNote"]').count()).toBe(0)
    expect(await page.locator('input[name="status"]').count()).toBe(0)
    expect(await page.getByText(/private to you/i).count()).toBe(0)
  })

  test('a follower records progress, privately, with no upload anywhere', async ({ browser }) => {
    const { context } = await signedInContext(browser)
    const page = await context.newPage()

    await page.goto('/en/routes/e2e-test-route/journey')
    await page.getByRole('button', { name: /follow this route/i }).click()

    await expect(page.getByText(/private to you/i)).toBeVisible()
    await expect(page.getByText(/0 of \d+ stages done/i)).toBeVisible()

    /**
     * FR-25, invariant 6: there is nowhere to attach a document, on the whole page.
     *
     * Only the file input is asserted, and the reason is worth writing down because the
     * first version of this test got it wrong.
     *
     * **Next.js encodes every server-action form as `multipart/form-data`.** That enctype is
     * the framework's, not ours, and it appears on forms that accept nothing but text. So the
     * absence of an upload cannot be proved by the absence of a multipart enctype — and,
     * more to the point, it means a hand-crafted POST *could* carry a file part whatever this
     * page renders.
     *
     * Which is why the guarantee does not live in the markup at all. The journey actions read
     * every field through a helper that throws on a `File` rather than coercing it, so a
     * fabricated multipart request is refused rather than silently accepted. That is asserted
     * in `tests/architecture/journey-privacy.test.ts`. This assertion covers the half a
     * browser can see: a student is never *shown* somewhere to attach a document.
     */
    expect(await page.locator('input[type="file"]').count()).toBe(0)

    // Record something private against the first step.
    const firstStep = await openFirstStage(page)
    // Nineteen open forms made this page 8,875px tall. There is one now.
    await expect(stageForm(page)).toHaveCount(1)
    await firstStep.getByRole('radio', { name: 'Completed' }).check()
    await firstStep.locator('textarea[name="privateNote"]').fill('Collected at the DU office.')
    // The date they say it happened. It is what the completion prompt says back to them
    // instead of asking for it again, so the flow below depends on it being recorded here.
    await firstStep.locator('input[name="actualDate"]').fill('2026-03-12')
    await firstStep.getByRole('button', { name: 'Save' }).click()
    // The question appears only once the server has the stage as done, so it marks the save.
    await expect(page.getByRole('region', { name: /still accurate/i })).toBeVisible()

    /**
     * **Asserted on what the server sends back, not on what the follower typed.**
     *
     * This used to be `getByText('Collected at the DU office.')` immediately after the click,
     * and it was satisfiable without anything having been saved: React leaves an uncontrolled
     * textarea holding the text the user typed, so the assertion passed on the follower's own
     * keystrokes. It also raced the save — against a remote database a server action plus a
     * full journey re-render can exceed the assertion timeout, and the failure then reads
     * exactly like a lost write when the row is in fact already in the database (Test.md §21).
     *
     * Reloading removes both problems at once. What is asserted afterwards is entirely
     * server-rendered: the status the row displays, the note read back out of the control, and
     * the FR-42 prompt that exists *only* for a completed step. None of the three can be
     * produced by typing, and none of them depends on how quickly the page refreshed in place.
     */
    await page.reload()
    const savedStep = stageForm(page)
    await expect(savedStep.getByRole('radio', { name: 'Completed' })).toBeChecked()
    await expect(savedStep.locator('textarea[name="privateNote"]')).toHaveValue(
      'Collected at the DU office.',
    )
    // FR-42, §16.5: asked once the stage is done, with the recorded date said back.
    const prompt = page.getByRole('region', { name: /was this step still accurate/i })
    await expect(prompt).toBeVisible()
    await expect(prompt).toContainText('12 Mar 2026')
    await expect(prompt.getByRole('button', { name: /still accurate/i })).toBeVisible()
    await expect(prompt.getByRole('link', { name: /something was different/i })).toBeVisible()

    // Closing the stage returns to the list, which counts it.
    await page.getByRole('link', { name: /close stage/i }).click()
    await expect(page.getByText(/1 of \d+ stages done/i)).toBeVisible()

    await context.close()
  })

  /**
   * Invariant 5 in a browser: the failure this whole phase is built to prevent.
   *
   * A second real person, on the same route, at the same URL. If any of the first person's
   * note, dates or status appears on their screen, the privacy promise is broken — and it is
   * the kind of break a reader would never discover for themselves.
   */
  test('one follower never sees another follower’s notes', async ({ browser }) => {
    const first = await signedInContext(browser)
    const firstPage = await first.context.newPage()
    await firstPage.goto('/en/routes/e2e-test-route/journey')
    await firstPage.getByRole('button', { name: /follow this route/i }).click()

    const secret = `only-mine-${randomUUID().slice(0, 8)}`
    const form = await openFirstStage(firstPage)
    await saveNote(firstPage, form, secret)

    const second = await signedInContext(browser)
    const secondPage = await second.context.newPage()
    await secondPage.goto('/en/routes/e2e-test-route/journey')

    // Same route, same URL, a different person: an invitation to follow, and nothing else.
    const body = await secondPage.locator('body').innerText()
    expect(body).not.toContain(secret)

    await secondPage.getByRole('button', { name: /follow this route/i }).click()
    const afterFollowing = await secondPage.locator('body').innerText()
    expect(afterFollowing).not.toContain(secret)
    // Nor on the stage the note was written against.
    const theirs = await openFirstStage(secondPage)
    await expect(theirs.locator('textarea[name="privateNote"]')).toHaveValue('')

    await first.context.close()
    await second.context.close()
  })

  test('unfollowing keeps the notes, and following again brings them back', async ({ browser }) => {
    const { context } = await signedInContext(browser)
    const page = await context.newPage()

    await page.goto('/en/routes/e2e-test-route/journey')
    await page.getByRole('button', { name: /follow this route/i }).click()

    const kept = `kept-${randomUUID().slice(0, 8)}`
    const form = await openFirstStage(page)
    await saveNote(page, form, kept)

    await page.goto('/en/routes/e2e-test-route/journey')
    await page.getByText(/manage this journey/i).click()
    await page.getByRole('button', { name: /stop following/i }).click()
    await expect(page).toHaveURL(/\/routes\/e2e-test-route$/)
    await page.goto('/en/routes/e2e-test-route/journey')
    await page.getByRole('button', { name: /follow again/i }).click()

    const again = await openFirstStage(page)
    await expect(again.locator('textarea[name="privateNote"]')).toHaveValue(kept)

    await context.close()
  })

  test('deleting a journey takes two deliberate steps', async ({ browser }) => {
    const { context, userId } = await signedInContext(browser)
    const page = await context.newPage()

    await page.goto('/en/routes/e2e-test-route/journey')
    await page.getByRole('button', { name: /follow this route/i }).click()
    const confirm = page.getByRole('button', { name: /delete permanently/i })

    await expect(page.getByText(/manage this journey/i)).toBeVisible()
    await expect(confirm).toBeHidden()
    await page.getByText(/manage this journey/i).click()
    await expect(confirm).toBeHidden()
    await page.getByText(/delete this journey/i).click()
    await expect(page.getByText(/this cannot be undone/i)).toBeVisible()
    await confirm.click()
    await expect(page).toHaveURL(/\/routes\/e2e-test-route$/)
    expect(await prisma.journey.count({ where: { userId } })).toBe(0)

    await context.close()
  })

  test('a completion is described as self-reported, never as verified', async ({ browser }) => {
    const { context } = await signedInContext(browser)
    const page = await context.newPage()

    await page.goto('/en/routes/e2e-test-route/journey')
    await page.getByRole('button', { name: /follow this route/i }).click()
    await page.getByText(/manage this journey/i).click()
    await page.getByRole('button', { name: /mark this journey completed/i }).click()

    await expect(page.getByText(/the platform does not verify it/i)).toBeVisible()

    // FR-41, §26, invariant 17: on the public route page the count says who said so.
    await page.goto('/en/routes/e2e-test-route')
    const body = (await page.locator('body').innerText()).toLowerCase()
    expect(body).not.toMatch(/(?<!un)verified/)

    await context.close()
  })
})
