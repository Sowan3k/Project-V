import { randomUUID } from 'node:crypto'

import { expect, test, type Browser, type BrowserContext, type Page } from '@playwright/test'

import { FieldCategory, RouteMechanism, SourceClass, StepCategory, StudyLevel } from '../src/domain/enums'
import { generateHandle } from '../src/server/auth/handle'
import { prisma } from '../src/server/db/client'
import { createRoute } from '../src/server/revisions/service'

/** The guide for somebody adding a route: it starts there, helps, and never decides for them. */

const BASE_URL = process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:3100'
const seeded = Boolean(process.env.DATABASE_URL) && !process.env.PLAYWRIGHT_BASE_URL

async function signedIn(browser: Browser, javaScriptEnabled = true): Promise<BrowserContext> {
  const user = await prisma.user.create({
    data: { handle: generateHandle(), email: `guide-${randomUUID()}@example.test` },
  })
  const sessionToken = randomUUID()
  await prisma.session.create({
    data: { sessionToken, userId: user.id, expires: new Date(Date.now() + 86_400_000) },
  })
  const context = await browser.newContext({ javaScriptEnabled })
  await context.addCookies([{ name: 'authjs.session-token', value: sessionToken, url: BASE_URL }])
  return context
}

const next = (page: Page) => page.getByRole('button', { name: 'Continue' })
const row = (page: Page, id: string) =>
  page.locator('[data-stage]').filter({ has: page.locator(`input[name="use-${id}"]`) })

test.describe('the guide for adding a route', () => {
  test.skip(!seeded, 'needs database access; the deployed target is deliberately not seeded')

  test('a contributor chooses, changes and orders the stages, then adds a fact', async ({ browser }) => {
    test.slow()
    const someone = await prisma.user.create({
      data: { handle: generateHandle(), email: `guide-${randomUUID()}@example.test` },
    })
    await createRoute({
      actor: { id: someone.id },
      slug: `guide-${randomUUID()}`,
      originCountry: 'BD',
      destinationCountry: 'NZ',
      studyLevel: StudyLevel.bachelors,
      title: 'A route that is already here',
    })
    const context = await signedIn(browser)
    const page = await context.newPage()
    await page.goto('/en/routes/new')

    // A part is left only when its own answers are valid.
    await expect(async () => {
      await next(page).click({ timeout: 2_000 })
      await expect(page.locator('select[name="destinationCountry"]')).toBeFocused({ timeout: 1_000 })
    }).toPass()
    await page.locator('select[name="destinationCountry"]').selectOption('NZ')
    const stagesTitle = page.getByRole('heading', { name: 'What are its stages?' })
    await next(page).click()
    // It points at a route that covers the same journey, once, and does not stand in the way.
    await expect(page.getByText('These routes already exist')).toBeVisible()
    await expect(page.locator('[data-similar] a').first()).toHaveAttribute('href', /^\/en\/routes\/./)
    await expect(stagesTitle).toBeHidden()
    await next(page).click()
    await expect(stagesTitle).toBeVisible()

    // Nothing is chosen for them.
    await expect(page.locator('[data-tick]:checked')).toHaveCount(0)
    await expect(row(page, 'papers').locator('summary')).toBeHidden()
    await row(page, 'papers').locator('[data-tick]').check()
    await row(page, 'test').locator('[data-tick]').check()
    await row(page, 'test').locator('summary').click()
    await page.locator('input[name="label-test"]').fill('Take IELTS')

    // Their own stage starts after the last one they ticked. One press moves it up.
    await page.getByRole('button', { name: 'Add your own stage' }).click()
    await page.locator('input[name="label-own-1"]').fill('Open a bank account')
    await next(page).click()
    await expect(stagesTitle, 'a stage without a kind is not accepted').toBeVisible()
    await page.locator('select[name="category-own-1"]').selectOption(StepCategory.funding_scholarship)
    await row(page, 'own-1').locator('[data-sort-handle]').focus()
    await page.keyboard.press('ArrowUp')
    await next(page).click()

    const wanted = ['Prepare academic papers', 'Open a bank account', 'Take IELTS']
    await expect(page.locator('[data-review] li')).toHaveText(wanted)
    const title = `Bachelor's in New Zealand ${randomUUID().slice(0, 6)}`
    await expect(page.locator('input[name="title"]')).toHaveValue("Bachelor's in New Zealand")
    await page.locator('input[name="title"]').fill(title)
    await page.getByRole('button', { name: 'Add route' }).click()

    const guide = page.locator('[data-build-guide]')
    await expect(guide.getByText('0 of 3 stages have a fact')).toBeVisible()
    // On a phone the guide sits under the map, so the page has to bring it up.
    await expect
      .poll(() =>
        guide.evaluate((box) => {
          const end = document.documentElement.scrollHeight - window.innerHeight
          return box.getBoundingClientRect().top < window.innerHeight / 2 || window.scrollY >= end - 1
        }),
      )
      .toBe(true)
    await expect(guide).toBeInViewport()
    for (const [index, name] of wanted.entries()) {
      await expect(guide.getByRole('listitem').nth(index)).toContainText(`${index + 1}. ${name}`)
    }

    // It says what can be changed, and each line opens the form that changes it.
    for (const [name, field] of [
      ['Add a stage, another way, or one only some need', '#edit-add input[name="label"]'],
      ['Change how two stages are joined', '#edit-connect select[name="fromStepId"]'],
      ['Rename the route', '#edit-name input[name="title"]'],
    ] as const) {
      await expect(page.locator(field)).toBeHidden()
      await guide.getByRole('link', { name }).click()
      await expect(page.locator(field)).toBeVisible()
    }

    // The next stage opens ready for its first fact, and the count follows.
    await guide.getByRole('link', { name: 'Next: Prepare academic papers' }).click()
    const form = page
      .locator('form')
      .filter({ has: page.getByRole('button', { name: 'Add this information' }) })
    await expect(form).toBeVisible()
    // Picking a kind fills it in and says what to write. It stays theirs to change.
    await guide.getByRole('link', { name: 'A rule' }).click()
    await expect(form.locator('select[name="category"]')).toHaveValue(FieldCategory.requirement)
    await expect(form.getByText('Write the rule as the office states it.')).toBeVisible()
    await form.locator('[name="valueText"]').fill('Test fact')
    await form.locator('select[name="sourceClass"]').selectOption(SourceClass.community_submission)
    await form.getByRole('button', { name: 'Add this information' }).click()
    await expect(guide.getByText('1 of 3 stages have a fact')).toBeVisible()
    await expect(guide.getByRole('link', { name: 'Next: Open a bank account' })).toBeVisible()
    await context.close()
  })

  test('one route holds IELTS or MOI, a GRE for some, and anything else', async ({ browser }) => {
    test.slow()
    const context = await signedIn(browser)
    const page = await context.newPage()
    await page.goto('/en/routes/new')
    await page.locator('select[name="destinationCountry"]').selectOption('IE')
    const stagesTitle = page.getByRole('heading', { name: 'What are its stages?' })
    await expect(async () => {
      await next(page).click({ timeout: 2_000 })
      await expect(stagesTitle).toBeVisible({ timeout: 2_000 })
    }).toPass()

    const fit = (id: string) => page.locator(`select[name="fit-${id}"]`)
    await expect(fit('test')).toBeHidden()
    for (const id of ['test', 'moi', 'admission-test', 'apply'])
      await row(page, id).locator('[data-tick]').check()
    await fit('moi').selectOption('instead')
    await fit('admission-test').selectOption('some')

    // A choice needs a stage to part from. The form says so before anything is sent.
    await next(page).click()
    await expect(stagesTitle).toBeVisible()
    expect(await fit('moi').evaluate((box: HTMLSelectElement) => box.validationMessage)).toMatch(
      /^Start with one stage/,
    )
    await row(page, 'papers').locator('[data-tick]').check()
    await next(page).click()
    await expect(page.locator('[data-review] li')).toHaveCount(5)
    await expect(page.locator('[data-review] li').nth(2)).toContainText('Another way to do the stage above')
    await page.locator('input[name="title"]').fill(`Ireland ${randomUUID().slice(0, 6)}`)
    await page.getByRole('button', { name: 'Add route' }).click()
    await page.waitForURL(/build=1/)

    const road = page.locator('svg[data-route-visual="road"]:visible')
    await expect(road.getByText('Choose one').first()).toBeVisible()
    await expect(road.getByText('Only if it applies to you').first()).toBeVisible()

    // The same choices are there on a route that already exists, with a kind for anything.
    await page.locator('[data-build-guide]').getByRole('link', { name: /^Add a stage/ }).click()
    const add = page.locator('#edit-add')
    await add.locator('input[name="label"]').fill('Take a test nobody listed')
    await add.locator('select[name="category"]').selectOption(StepCategory.other_stage)
    await add.locator('input[name="ownName"]').fill('Unlisted test')
    const other = add.locator('option[value^="instead:"]').filter({ hasText: 'MOI' })
    await add.locator('select[name="place"]').selectOption((await other.getAttribute('value')) ?? '')
    await add.getByRole('button', { name: 'Add this step' }).click()
    await expect(
      page.getByRole('link', { name: /open this step.*take a test nobody listed/i }),
    ).toBeVisible()
    await context.close()
  })

  test('something else gets a name, a look and a range, and keeps them', async ({ browser }) => {
    test.slow()
    const context = await signedIn(browser)
    const page = await context.newPage()
    await page.goto('/en/routes/new')
    const stagesTitle = page.getByRole('heading', { name: 'What are its stages?' })
    await page.locator('select[name="destinationCountry"]').selectOption('IS')
    // The box opens only for "other", and then it has to be filled in.
    const level = page.locator('input[name="studyLevelName"]')
    await expect(level).toHaveCount(0)
    await expect(async () => {
      await page.locator('select[name="studyLevel"]').selectOption(StudyLevel.masters)
      await page.locator('select[name="studyLevel"]').selectOption(StudyLevel.other)
      await expect(level).toBeVisible({ timeout: 1_000 })
    }).toPass()
    await next(page).click()
    await expect(level).toBeFocused()
    await level.fill('Diploma')
    await page.locator('select[name="mechanism"]').selectOption(RouteMechanism.other_mechanism)
    await page.locator('input[name="mechanismName"]').fill('Exchange')
    // A second press goes on past the routes that already exist.
    await expect(async () => {
      await next(page).click({ timeout: 2_000 })
      await expect(stagesTitle).toBeVisible({ timeout: 2_000 })
    }).toPass()

    await row(page, 'apply').locator('[data-tick]').check()
    await page.getByRole('button', { name: 'Add your own stage' }).click()
    await page.locator('input[name="label-own-1"]').fill('Sit the PMP')
    await page.locator('select[name="category-own-1"]').selectOption(StepCategory.other_stage)
    await page.locator('input[name="ownName-own-1"]').fill('Work exam')
    await page.getByRole('radio', { name: 'Exam', exact: true }).check()
    await page.getByRole('radio', { name: 'Olive' }).check()
    await expect(page.locator('[data-own-preview]')).toHaveText('Work exam')
    // A range cannot end before it starts.
    await page.locator('input[name="typicalDurationDays-own-1"]').fill('120')
    await page.locator('input[name="longestDurationDays-own-1"]').fill('60')
    await next(page).click()
    await expect(stagesTitle).toBeVisible()
    await page.locator('input[name="typicalDurationDays-own-1"]').fill('60')
    await page.locator('input[name="longestDurationDays-own-1"]').fill('120')
    await next(page).click()
    await expect(page.locator('input[name="title"]')).toHaveValue('Diploma in Iceland')
    await page.locator('input[name="title"]').fill(`Iceland ${randomUUID().slice(0, 6)}`)
    await page.getByRole('button', { name: 'Add route' }).click()
    await page.waitForURL(/build=1/)

    const road = page.locator('svg[data-route-visual="road"]:visible')
    await expect(road.getByText('Work exam')).toBeVisible()
    await expect(road.getByText('2 to 4 months').first()).toBeVisible()
    await expect(page.getByText('Diploma · Exchange')).toBeVisible()

    // The form that changes the stage starts from what was chosen.
    const change = page.locator('#edit-stages > li').filter({ hasText: 'Sit the PMP' })
    await expect(change.locator('input[name="ownName"]')).toHaveValue('Work exam')
    await expect(change.locator('input[name="longestDurationDays"]')).toHaveValue('120')
    await page.getByRole('link', { name: /open this step.*sit the pmp/i }).click()

    // Information of its own kind says what it is about, and the form closes the box once sent.
    const add = page.locator('form').filter({ has: page.getByRole('button', { name: 'Add this information' }) })
    await page.locator('[data-build-guide]').getByRole('link', { name: 'A rule' }).click()
    await add.locator('select[name="category"]').selectOption(FieldCategory.other_information)
    await add.locator('input[name="ownName"]').fill('Exam centres')
    await add.locator('[name="valueText"]').fill('There is one in Dhaka.')
    await add.locator('select[name="sourceClass"]').selectOption(SourceClass.community_submission)
    await add.getByRole('button', { name: 'Add this information' }).click()
    await expect(page.getByText('Exam centres').first()).toBeVisible()
    await context.close()
  })

  test('it stays with the person who asked for it', async ({ browser, page }) => {
    const route = await prisma.route.findFirstOrThrow({
      where: { archivedAt: null, steps: { some: { archivedAt: null } } },
      select: { slug: true },
    })
    // A reader never meets it, even on a shared link.
    await page.goto(`/en/routes/${route.slug}?build=1`)
    await expect(page.locator('[data-route-bar]')).toBeVisible()
    await expect(page.locator('[data-build-guide]')).toHaveCount(0)

    const context = await signedIn(browser)
    const contributor = await context.newPage()
    await contributor.goto(`/en/routes/${route.slug}`)
    await expect(contributor.locator('[data-build-guide]')).toHaveCount(0)
    await contributor.goto(`/en/routes/${route.slug}?build=1`)
    await contributor.getByRole('link', { name: 'Finish the guide' }).click()
    await expect(contributor.locator('[data-build-guide]')).toHaveCount(0)
    await context.close()
  })

  test('without JavaScript it is one form that publishes the same route', async ({ browser }) => {
    const context = await signedIn(browser, false)
    const page = await context.newPage()
    await page.goto('/en/routes/new')
    await expect(next(page).first()).toBeHidden()
    await page.locator('select[name="destinationCountry"]').selectOption('FI')
    await page.locator('input[name="use-apply"]').check()
    await page.locator('input[name="use-visa"]').check()
    await page.locator('input[name="title"]').fill(`Finland ${randomUUID().slice(0, 6)}`)
    await page.getByRole('button', { name: 'Add route' }).click()
    await expect(page.getByText('0 of 2 stages have a fact')).toBeVisible()
    await context.close()
  })
})
