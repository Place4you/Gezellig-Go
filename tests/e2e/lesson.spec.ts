import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

async function enterAsGuest(page: Page) {
  const guest = page.getByRole('button', { name: 'Continue as guest' })
  if (await guest.isVisible().catch(() => false)) await guest.click()
}

/** Passes every phrase card and moves on to Practice. */
async function finishPhrases(page: Page) {
  const start = page.getByRole('button', { name: 'Start phrases' })
  if (await start.isVisible().catch(() => false)) await start.click()
  for (;;) {
    await page.getByRole('button', { name: 'I said it aloud' }).click()
    const next = page.getByRole('button', { name: 'Next', exact: true })
    if (await next.isEnabled()) await next.click()
    else break
  }
  await page.getByRole('button', { name: 'Next stage' }).click()
}

/** Answers lesson 1's drills and moves on to the boss fight. */
async function openBoss(page: Page) {
  await finishPhrases(page)
  await page
    .getByRole('region', { name: 'Drill m3-l1-d1' })
    .locator('.drill__options button')
    .first()
    .click()
  const translate = page.getByRole('region', { name: 'Drill m3-l1-d2' })
  await translate.getByLabel('Your translation').fill('x')
  await translate.getByRole('button', { name: 'Check' }).click()
  await page.getByRole('button', { name: 'Next stage' }).click()
}

test('play lesson 1 from start to passport stamp', async ({ page }) => {
  await page.goto('/')
  await enterAsGuest(page)
  await expect(page.getByRole('heading', { name: 'Welcome!' })).toBeVisible()

  await page.getByRole('link', { name: /Find what you need/ }).click()
  await expect(
    page.getByRole('heading', {
      name: 'Find what you need in the supermarket.',
    }),
  ).toBeVisible()

  // Scene card: the situation comes before the phrases.
  await expect(page.getByRole('region', { name: 'Situation' })).toContainText(
    'Dutch supermarket',
  )

  await page.getByRole('button', { name: 'Start phrases' }).click()
  const phraseProgress = page.getByRole('progressbar', {
    name: 'Phrase progress',
  })
  await expect(phraseProgress).toHaveAttribute('aria-valuenow', '1')
  await page.getByRole('button', { name: 'I said it aloud' }).click()
  await page.getByRole('button', { name: 'Next', exact: true }).click()
  await expect(phraseProgress).toHaveAttribute('aria-valuenow', '2')
  await page.getByRole('button', { name: 'Previous', exact: true }).click()
  await expect(phraseProgress).toHaveAttribute('aria-valuenow', '1')

  await openBoss(page)
  const boss = page.getByRole('region', { name: 'Boss fight' })
  await boss
    .getByRole('button', { name: 'Excuse me, where can I find the milk?' })
    .click()
  await boss
    .getByRole('button', { name: 'The bread is at the bakery, on the left.' })
    .click()

  await expect(page.getByText('You passed the boss!')).toBeVisible()
  await expect(
    page.getByText('Lesson complete. Your stamp is in the passport.'),
  ).toBeVisible()

  await page.getByRole('link', { name: 'Passport' }).click()
  await expect(page.getByText('1 of 4 lessons completed.')).toBeVisible()

  // The header logo resets to Home through the hash router.
  await page.getByRole('link', { name: 'Gezellig Go' }).click()
  await expect(page.getByRole('heading', { name: 'Welcome!' })).toBeVisible()
  await expect(page).toHaveURL(/#\/$/)
})

test('the lesson is a gated stepped deck on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#/lesson/m3-l1')

  await expect(
    page.getByRole('button', { name: 'Start phrases' }),
  ).toBeVisible()
  await expect(
    page.getByRole('button', { name: 'Phrases', exact: true }),
  ).toBeDisabled()

  await page.getByRole('button', { name: 'Start phrases' }).click()
  await expect(
    page.getByRole('progressbar', { name: 'Phrase progress' }),
  ).toHaveAttribute('aria-valuenow', '1')
  await expect(
    page.getByRole('button', { name: 'Next', exact: true }),
  ).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Next stage' })).toBeDisabled()
  await expect(page.getByText(/Card \d+ of \d+/)).toHaveCount(0)

  await finishPhrases(page)
  await expect(page.getByText('Step 3 of 4 · Practice')).toBeVisible()
})

test('works offline after the first load', async ({ page, context }) => {
  await page.goto('/')
  await enterAsGuest(page)
  await expect(page.getByRole('heading', { name: 'Welcome!' })).toBeVisible()

  await page.evaluate(() => navigator.serviceWorker.ready)

  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Welcome!' })).toBeVisible()

  await page.getByRole('link', { name: /Find what you need/ }).click()
  await expect(
    page.getByRole('heading', {
      name: 'Find what you need in the supermarket.',
    }),
  ).toBeVisible()

  await page.getByRole('link', { name: 'Emergency' }).click()
  await expect(page.getByRole('heading', { name: 'Emergency' })).toBeVisible()
  await context.setOffline(false)
})
