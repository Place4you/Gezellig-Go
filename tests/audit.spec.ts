import { expect, test } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const shots = 'test-results/audit-screenshots'
const logs = 'test-results/audit-logs'

type AuditItem = {
  id: string
  nl: string
  en: string
  register: string
  critical: boolean
  speaker: 'learner' | 'local'
  pronunciationTip: string
  audio: string
  audioSlow: string
  status: string
}

type AuditLesson = {
  id: string
  moduleId: string
  mission: string
  itemIds: string[]
  drills: { id: string; type: string; itemIds: string[] }[]
  boss: { nodes: { id: string; itemId: string }[]; passRule: string }
}

const moduleData = JSON.parse(
  readFileSync('content/modules/module-3.json', 'utf8'),
) as { items: AuditItem[]; lessons: AuditLesson[] }
const itemsData = moduleData.items
const lessonsData = moduleData.lessons
const itemsById = new Map(itemsData.map((item) => [item.id, item]))

async function enterAsGuest(page: Page) {
  const guest = page.getByRole('button', { name: 'Continue as guest' })
  if (await guest.isVisible().catch(() => false)) await guest.click()
}

async function startPhrases(page: Page) {
  const start = page.getByRole('button', { name: 'Start phrases' })
  if (await start.isVisible().catch(() => false)) await start.click()
}

/** Passes every phrase card and lands on Practice. */
async function finishPhrases(page: Page) {
  await startPhrases(page)
  for (;;) {
    await page.getByRole('button', { name: 'I said it aloud' }).click()
    const next = page.getByRole('button', { name: 'Next', exact: true })
    if (await next.isEnabled()) await next.click()
    else break
  }
  await page.getByRole('button', { name: 'Next stage' }).click()
}

async function answerDrills(page: Page, auditLesson: AuditLesson) {
  for (const drill of auditLesson.drills) {
    const card = page.getByRole('region', { name: `Drill ${drill.id}` })
    if (drill.type === 'listen') {
      await card.locator('.drill__options button').first().click()
    } else if (drill.type === 'translate') {
      await card.getByLabel('Your translation').fill('x')
      await card.getByRole('button', { name: 'Check' }).click()
    } else if (drill.type === 'order') {
      const tokens = card.locator('.drill__tokens button')
      const count = await tokens.count()
      for (let index = 0; index < count; index++) await tokens.nth(index).click()
      await card.getByRole('button', { name: 'Check' }).click()
    }
  }
  await page.getByRole('button', { name: 'Next stage' }).click()
}

/** Unlocks and opens the Boss Fight stage from a fresh lesson page. */
async function openBoss(page: Page, auditLesson: AuditLesson) {
  await finishPhrases(page)
  await answerDrills(page, auditLesson)
}

test.beforeAll(() => {
  mkdirSync(shots, { recursive: true })
  mkdirSync(logs, { recursive: true })
})

test.describe('Phase 2 - navigation and first-time experience', () => {
  const routes = [
    { name: 'home', hash: '', heading: 'Welcome!' },
    { name: 'review', hash: '#/review', heading: 'Review' },
    { name: 'passport', hash: '#/passport', heading: 'Passport' },
    { name: 'emergency', hash: '#/emergency', heading: 'Emergency' },
    { name: 'about', hash: '#/about', heading: 'About Gezellig Go' },
    { name: 'profile', hash: '#/profile', heading: 'Profile' },
  ]

  for (const route of routes) {
    test(`first visit to ${route.name} renders without errors`, async ({
      page,
    }) => {
      const errors: string[] = []
      page.on('pageerror', (error) => errors.push(error.message))
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text())
      })

      await page.goto(`/${route.hash}`)
      if (route.name === 'home') await enterAsGuest(page)
      await expect(
        page.getByRole('heading', { level: 1, name: 'Gezellig Go' }),
      ).toBeVisible()
      await expect(
        page.getByRole('heading', { name: route.heading }),
      ).toBeVisible()
      await expect(page.locator('#root')).not.toBeEmpty()
      await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible()

      await page.screenshot({
        path: `${shots}/phase2-${route.name}-mobile.png`,
        fullPage: true,
      })
      expect(errors).toEqual([])
    })
  }

  test('bottom navigation reaches every main destination', async ({ page }) => {
    await page.goto('/')
    await enterAsGuest(page)
    const nav = page.getByRole('navigation', { name: 'Main' })

    for (const label of ['Review', 'Passport', 'Emergency', 'Profile', 'Home']) {
      await nav.getByRole('link', { name: label }).click()
      await expect(nav.getByRole('link', { name: label })).toHaveAttribute(
        'aria-current',
        'page',
      )
    }
    await expect(
      page.getByRole('heading', { name: 'Welcome!' }),
    ).toBeVisible()
  })

  test('direct route load and refresh keep the page', async ({ page }) => {
    await page.goto('/#/passport')
    await expect(
      page.getByRole('heading', { name: 'Passport' }),
    ).toBeVisible()
    await page.reload()
    await expect(
      page.getByRole('heading', { name: 'Passport' }),
    ).toBeVisible()
  })

  test('back and forward navigation follow the history', async ({ page }) => {
    await page.goto('/')
    await enterAsGuest(page)
    await page.getByRole('link', { name: /Find what you need/ }).click()
    await expect(
      page.getByRole('heading', {
        name: 'Find what you need in the supermarket.',
      }),
    ).toBeVisible()

    await page.goBack()
    await expect(
      page.getByRole('heading', { name: 'Welcome!' }),
    ).toBeVisible()

    await page.goForward()
    await expect(
      page.getByRole('heading', {
        name: 'Find what you need in the supermarket.',
      }),
    ).toBeVisible()
  })

  test('unknown route shows a not-found page with a way back', async ({
    page,
  }) => {
    await page.goto('/#/nope')
    await expect(
      page.getByRole('heading', { name: 'Page not found' }),
    ).toBeVisible()
    await expect(
      page.getByRole('navigation', { name: 'Main' }),
    ).toBeVisible()
  })

  test('home lesson entry points are friendly and open the lesson', async ({
    page,
  }) => {
    await page.goto('/')
    await enterAsGuest(page)
    const card = page.getByRole('link', { name: /Find what you need/ })
    await expect(card).toContainText('phrases')
    await expect(card).not.toContainText('m3-l1')
    await card.click()
    await expect(
      page.getByRole('heading', {
        name: 'Find what you need in the supermarket.',
      }),
    ).toBeVisible()
  })
})

test.describe('Phase 3 - lessons and phrase content', () => {
  test('content data is complete and every item is still a draft', () => {
    const ids = itemsData.map((item) => item.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const item of itemsData) {
      expect(item.nl.trim()).not.toBe('')
      expect(item.en.trim()).not.toBe('')
      expect(item.pronunciationTip.trim()).not.toBe('')
      expect(item.audio).toMatch(/^audio\/.+\.mp3$/)
      expect(item.audioSlow).toMatch(/^audio\/.+\.mp3$/)
      expect(item.status).toBe('draft')
    }
    for (const lesson of lessonsData) {
      for (const itemId of lesson.itemIds) {
        expect(itemsById.has(itemId)).toBe(true)
      }
      for (const drill of lesson.drills) {
        expect(['listen', 'translate', 'order']).toContain(drill.type)
      }
    }
  })

  for (const lesson of lessonsData) {
    test(`lesson ${lesson.id} shows every phrase with meaning, tip and controls`, async ({
      page,
    }) => {
      await page.goto(`/#/lesson/${lesson.id}`)
      await expect(
        page.getByRole('heading', { name: lesson.mission }),
      ).toBeVisible()
      await startPhrases(page)

      const cards = page
        .getByRole('list', { name: 'Phrases' })
        .getByRole('listitem')
      await expect(cards).toHaveCount(1)
      await expect(
        page.getByRole('progressbar', { name: 'Phrase progress' }),
      ).toHaveAttribute('aria-valuenow', '1')

      for (const [index, itemId] of lesson.itemIds.entries()) {
        const item = itemsById.get(itemId)
        expect(item, `missing item ${itemId}`).toBeDefined()
        if (!item) continue

        const card = cards.first()
        await expect(card).toContainText(item.nl)
        await expect(card).toContainText(item.en)
        await expect(card).toContainText(item.pronunciationTip)
        await expect(card).toContainText(
          item.speaker === 'local' ? 'Local reply' : 'You say',
        )
        await expect(
          card.getByRole('button', { name: `Play: ${item.nl}` }),
        ).toBeVisible()
        await expect(
          card.getByRole('button', { name: `Slow: ${item.nl}` }),
        ).toBeVisible()
        await expect(
          card.getByRole('button', { name: 'Record' }),
        ).toBeVisible()
        if (item.critical) {
          await expect(card.getByText('must know')).toBeVisible()
        }

        if (index < lesson.itemIds.length - 1) {
          await page.getByRole('button', { name: 'I said it aloud' }).click()
          await page
            .getByRole('button', { name: 'Next', exact: true })
            .click()
          await expect(
            page.getByRole('progressbar', { name: 'Phrase progress' }),
          ).toHaveAttribute('aria-valuenow', String(index + 2))
        }
      }

      await page.screenshot({
        path: `${shots}/phase3-${lesson.id}-mobile.png`,
        fullPage: true,
      })
    })
  }

  test('lesson pages show no raw developer identifiers', async ({ page }) => {
    for (const lesson of lessonsData) {
      await page.goto(`/#/lesson/${lesson.id}`)
      const text = await page.locator('main').innerText()
      expect(text).not.toMatch(/m3-(l\d|waar|kassa|kas|probleem)/)
      await expect(
        page.getByRole('heading', { name: lesson.mission }),
      ).toBeVisible()
    }
  })

  test('home lists every lesson exactly once', async ({ page }) => {
    await page.goto('/')
    await enterAsGuest(page)
    const list = page.getByRole('list', { name: 'Missions' })
    await expect(list.getByRole('listitem')).toHaveCount(lessonsData.length)
    // Only lesson 1 is open; the rest are visibly locked, not links.
    await expect(list.getByRole('link')).toHaveCount(1)
    await expect(list.locator('.lesson-card[aria-disabled="true"]')).toHaveCount(
      lessonsData.length - 1,
    )
    for (const lesson of lessonsData) {
      await expect(list.getByText(lesson.mission, { exact: true })).toHaveCount(
        1,
      )
    }
  })
})

test.describe('Phase 4 - audio and speech', () => {
  const firstLesson = lessonsData[0]
  const firstItem = itemsById.get(firstLesson.itemIds[0])

  test('audio elements resolve against the root base path', async ({
    page,
  }) => {
    if (!firstItem) throw new Error('audit data: first item missing')
    await page.goto(`/#/lesson/${firstLesson.id}`)
    await startPhrases(page)
    const card = page
      .getByRole('list', { name: 'Phrases' })
      .getByRole('listitem')
      .first()
    const sources = await card.locator('audio').evaluateAll((elements) =>
      elements.map((element) => new URL((element as HTMLAudioElement).src).pathname),
    )
    expect(sources).toEqual([`/${firstItem.audio}`, `/${firstItem.audioSlow}`])
  })

  test('recorded audio is served from the base path and starts playing', async ({
    page,
  }) => {
    if (!firstItem) throw new Error('audit data: first item missing')

    await page.goto(`/#/lesson/${firstLesson.id}`)
    await startPhrases(page)
    const card = page
      .getByRole('list', { name: 'Phrases' })
      .getByRole('listitem')
      .first()

    const responsePromise = page.waitForResponse((response) =>
      response.url().includes(firstItem.audio),
    )
    await card.getByRole('button', { name: `Play: ${firstItem.nl}` }).click()
    const response = await responsePromise

    expect(new URL(response.url()).pathname).toBe(`/${firstItem.audio}`)
    // Media is usually served as 206 Partial Content.
    expect(response.status()).toBeLessThan(300)
    expect(response.headers()['content-type']).toContain('audio/mpeg')
    // The real mp3 plays, so no fallback message is shown.
    await expect(card.getByRole('status')).toHaveCount(0)
    const playing = await card
      .locator('audio')
      .first()
      .evaluate((element) => !(element as HTMLAudioElement).paused)
    expect(playing).toBe(true)
  })

  test('SIMULATED: speech fallback speaks the phrase at normal and slow rates', async ({
    page,
  }) => {
    if (!firstItem) throw new Error('audit data: first item missing')
    await page.addInitScript(() => {
      class FakeUtterance {
        text: string
        lang = ''
        voice: unknown = null
        rate = 1
        constructor(text: string) {
          this.text = text
        }
      }
      const spoken: { text: string; rate: number; lang: string }[] = []
      ;(
        window as unknown as {
          __spoken: { text: string; rate: number; lang: string }[]
        }
      ).__spoken = spoken
      Object.defineProperty(window, 'SpeechSynthesisUtterance', {
        configurable: true,
        value: FakeUtterance,
      })
      Object.defineProperty(window, 'speechSynthesis', {
        configurable: true,
        value: {
          getVoices: () => [{ lang: 'nl-NL', name: 'audit fake voice' }],
          speak: (utterance: FakeUtterance) =>
            spoken.push({
              text: utterance.text,
              rate: utterance.rate,
              lang: utterance.lang,
            }),
        },
      })
      // Simulate the missing mp3 so the fallback is reached deterministically.
      HTMLMediaElement.prototype.play = () =>
        Promise.reject(new Error('audit: audio file simulated missing'))
    })

    await page.goto(`/#/lesson/${firstLesson.id}`)
    await startPhrases(page)
    const card = page
      .getByRole('list', { name: 'Phrases' })
      .getByRole('listitem')
      .first()
    await card.getByRole('button', { name: `Play: ${firstItem.nl}` }).click()
    await card.getByRole('button', { name: `Slow: ${firstItem.nl}` }).click()

    const spoken = await page.evaluate(
      () =>
        (
          window as unknown as {
            __spoken: { text: string; rate: number; lang: string }[]
          }
        ).__spoken,
    )
    expect(spoken).toHaveLength(2)
    expect(spoken[0]).toEqual({
      text: firstItem.nl,
      rate: 1,
      lang: 'nl-NL',
    })
    expect(spoken[1]).toEqual({
      text: firstItem.nl,
      rate: 0.7,
      lang: 'nl-NL',
    })
  })

  test('SIMULATED: no Dutch voice is explained to the learner', async ({
    page,
  }) => {
    if (!firstItem) throw new Error('audit data: first item missing')
    await page.addInitScript(() => {
      Object.defineProperty(window, 'SpeechSynthesisUtterance', {
        configurable: true,
        value: class {
          text: string
          lang = ''
          voice: unknown = null
          rate = 1
          constructor(text: string) {
            this.text = text
          }
        },
      })
      Object.defineProperty(window, 'speechSynthesis', {
        configurable: true,
        value: {
          getVoices: () => [{ lang: 'en-US' }],
          speak: () => undefined,
        },
      })
      HTMLMediaElement.prototype.play = () =>
        Promise.reject(new Error('audit: audio file simulated missing'))
    })

    await page.goto(`/#/lesson/${firstLesson.id}`)
    await startPhrases(page)
    const card = page
      .getByRole('list', { name: 'Phrases' })
      .getByRole('listitem')
      .first()
    await card.getByRole('button', { name: `Play: ${firstItem.nl}` }).click()
    await expect(card.getByRole('status')).toHaveText(
      'No Dutch voice is installed on this device.',
    )
  })

  test('SIMULATED: unsupported speech synthesis is explained', async ({
    page,
  }) => {
    if (!firstItem) throw new Error('audit data: first item missing')
    await page.addInitScript(() => {
      Object.defineProperty(window, 'SpeechSynthesisUtterance', {
        configurable: true,
        value: undefined,
      })
      Object.defineProperty(window, 'speechSynthesis', {
        configurable: true,
        value: undefined,
      })
      HTMLMediaElement.prototype.play = () =>
        Promise.reject(new Error('audit: audio file simulated missing'))
    })

    await page.goto(`/#/lesson/${firstLesson.id}`)
    await startPhrases(page)
    const card = page
      .getByRole('list', { name: 'Phrases' })
      .getByRole('listitem')
      .first()
    await card.getByRole('button', { name: `Play: ${firstItem.nl}` }).click()
    await expect(card.getByRole('status')).toHaveText(
      'Audio is not available on this device.',
    )
  })
})

test.describe('Phase 5 - recording (hardware not available: SIMULATED)', () => {
  const firstLesson = lessonsData[0]
  const firstItem = itemsById.get(firstLesson.itemIds[0])

  async function openFirstCard(page: Page) {
    await page.goto(`/#/lesson/${firstLesson.id}`)
    await startPhrases(page)
    return page
      .getByRole('list', { name: 'Phrases' })
      .getByRole('listitem')
      .first()
  }

  test('SIMULATED: denied microphone permission is explained', async ({
    page,
  }) => {
    if (!firstItem) throw new Error('audit data: first item missing')
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'mediaDevices', {
        configurable: true,
        value: {
          getUserMedia: () =>
            Promise.reject(new Error('audit: permission denied')),
        },
      })
    })
    const card = await openFirstCard(page)
    await card.getByRole('button', { name: 'Record' }).click()
    await expect(card.getByRole('status')).toHaveText(/Microphone is off\./)
  })

  test('SIMULATED: unsupported recording is explained', async ({ page }) => {
    if (!firstItem) throw new Error('audit data: first item missing')
    await page.addInitScript(() => {
      Object.defineProperty(window, 'MediaRecorder', {
        configurable: true,
        value: undefined,
      })
      Object.defineProperty(navigator, 'mediaDevices', {
        configurable: true,
        value: undefined,
      })
    })
    const card = await openFirstCard(page)
    await card.getByRole('button', { name: 'Record' }).click()
    await expect(card.getByRole('status')).toHaveText(
      'Recording is not available on this device.',
    )
  })

  test('SIMULATED: record, stop, playback element, retry and track release', async ({
    page,
  }) => {
    if (!firstItem) throw new Error('audit data: first item missing')
    await page.addInitScript(() => {
      const audit = window as unknown as {
        __stoppedTracks: number
        __revokedUrls: number
      }
      audit.__stoppedTracks = 0
      audit.__revokedUrls = 0

      class FakeMediaRecorder {
        ondataavailable: ((event: { data: Blob }) => void) | null = null
        onstop: (() => void) | null = null
        mimeType = 'audio/webm'
        start() {
          // recording starts
        }
        stop() {
          this.ondataavailable?.({ data: new Blob(['audit']) })
          this.onstop?.()
        }
      }
      Object.defineProperty(window, 'MediaRecorder', {
        configurable: true,
        value: FakeMediaRecorder,
      })
      Object.defineProperty(navigator, 'mediaDevices', {
        configurable: true,
        value: {
          getUserMedia: () =>
            Promise.resolve({
              getTracks: () => [
                {
                  stop: () => {
                    audit.__stoppedTracks += 1
                  },
                },
              ],
            }),
        },
      })
      URL.createObjectURL = () => 'blob:audit-recording'
      URL.revokeObjectURL = () => {
        audit.__revokedUrls += 1
      }
    })

    const card = await openFirstCard(page)
    await card.getByRole('button', { name: 'Record' }).click()
    await card.getByRole('button', { name: 'Stop' }).click()

    const playback = card.getByLabel(`Your recording of ${firstItem.nl}`)
    await expect(playback).toBeVisible()
    await expect(playback).toHaveAttribute('src', 'blob:audit-recording')
    await expect(
      card.getByRole('button', { name: 'Re-record' }),
    ).toBeVisible()

    const audit = await page.evaluate(() => {
      const state = window as unknown as {
        __stoppedTracks: number
        __revokedUrls: number
      }
      return {
        stoppedTracks: state.__stoppedTracks,
        revokedUrls: state.__revokedUrls,
      }
    })
    expect(audit.stoppedTracks).toBe(1)

    // Retry starts a new recording.
    await card.getByRole('button', { name: 'Re-record' }).click()
    await expect(card.getByRole('button', { name: 'Stop' })).toBeVisible()
  })
})

async function clickOption(
  scope: Locator,
  text: string,
  shouldMatch: boolean,
): Promise<void> {
  const options = scope.locator('.drill__options button')
  const count = await options.count()
  for (let index = 0; index < count; index++) {
    const optionText = (await options.nth(index).innerText()).trim()
    if ((optionText === text) === shouldMatch) {
      await options.nth(index).click()
      return
    }
  }
  throw new Error(`no option matching "${text}" (match=${shouldMatch})`)
}

async function clickBossOption(
  boss: Locator,
  item: AuditItem,
  correct: boolean,
): Promise<void> {
  const options = boss.locator('.boss__option')
  const count = await options.count()
  for (let index = 0; index < count; index++) {
    const option = options.nth(index)
    const optionText = (await option.locator('span').last().innerText()).trim()
    if ((optionText === item.en) === correct) {
      await option.click()
      return
    }
  }
  throw new Error(`no boss option for ${item.id} (correct=${correct})`)
}

test.describe('Phase 6 - drills and boss fight', () => {
  const lesson = lessonsData[0]
  const listenDrill = lesson.drills.find((drill) => drill.type === 'listen')
  const translateDrill = lesson.drills.find(
    (drill) => drill.type === 'translate',
  )
  const orderLesson = lessonsData.find((entry) =>
    entry.drills.some((drill) => drill.type === 'order'),
  )
  const orderDrill = orderLesson?.drills.find(
    (drill) => drill.type === 'order',
  )

  test('listen drill: correct answer is confirmed', async ({ page }) => {
    if (!listenDrill) throw new Error('audit data: listen drill missing')
    const item = itemsById.get(listenDrill.itemIds[0])
    if (!item) throw new Error('audit data: listen item missing')

    await page.goto(`/#/lesson/${lesson.id}`)
    await finishPhrases(page)
    const drill = page.getByRole('region', { name: `Drill ${listenDrill.id}` })
    await expect(drill.getByText('Listen and choose the meaning.')).toBeVisible()
    await clickOption(drill, item.en, true)
    await expect(drill.getByRole('status')).toHaveText('Correct!')
  })

  test('listen drill: wrong answer is explained and does not advance progress', async ({
    page,
  }) => {
    if (!listenDrill) throw new Error('audit data: listen drill missing')
    const item = itemsById.get(listenDrill.itemIds[0])
    if (!item) throw new Error('audit data: listen item missing')

    await page.goto(`/#/lesson/${lesson.id}`)
    await finishPhrases(page)
    const drill = page.getByRole('region', { name: `Drill ${listenDrill.id}` })
    await clickOption(drill, item.en, false)
    await expect(drill.getByRole('status')).toHaveText(
      `Not quite. The answer is "${item.en}".`,
    )
    await expect(
      drill.locator('.drill__options button').first(),
    ).toBeDisabled()
    expect(
      await page.evaluate(() => localStorage.getItem('gezellig.progress.v1:guest')),
    ).toBeNull()
  })

  test('listen drill: the Dutch text can be revealed before answering', async ({
    page,
  }) => {
    if (!listenDrill) throw new Error('audit data: listen drill missing')
    const item = itemsById.get(listenDrill.itemIds[0])
    if (!item) throw new Error('audit data: listen item missing')

    await page.goto(`/#/lesson/${lesson.id}`)
    await finishPhrases(page)
    const drill = page.getByRole('region', { name: `Drill ${listenDrill.id}` })
    await expect(drill.getByText(item.nl)).toHaveCount(0)
    await drill.getByRole('button', { name: 'Show text' }).click()
    await expect(drill.getByText(item.nl)).toBeVisible()
  })

  test('translate drill: empty input is blocked, wrong and correct answers are explained', async ({
    page,
  }) => {
    if (!translateDrill) throw new Error('audit data: translate drill missing')
    const item = itemsById.get(translateDrill.itemIds[0])
    if (!item) throw new Error('audit data: translate item missing')

    await page.goto(`/#/lesson/${lesson.id}`)
    await finishPhrases(page)
    const drill = page.getByRole('region', {
      name: `Drill ${translateDrill.id}`,
    })
    const input = drill.getByLabel('Your translation')
    const check = drill.getByRole('button', { name: 'Check' })
    await expect(check).toBeDisabled()

    await input.fill('definitely not the answer')
    await check.click()
    await expect(drill.getByRole('status')).toHaveText(
      `Not quite. The answer is "${item.en}".`,
    )

    await input.fill(item.en.replace(/[.!?]$/, '').toLowerCase())
    await check.click()
    await expect(drill.getByRole('status')).toHaveText('Correct!')
  })

  test('order drill: check needs tokens, wrong order can reset, correct order passes', async ({
    page,
  }) => {
    if (!orderLesson || !orderDrill) {
      throw new Error('audit data: order drill missing')
    }
    const item = itemsById.get(orderDrill.itemIds[0])
    if (!item) throw new Error('audit data: order item missing')
    const words = item.nl.split(/\s+/)
    expect(new Set(words).size).toBe(words.length)

    await page.goto(`/#/lesson/${orderLesson.id}`)
    await finishPhrases(page)
    const drill = page.getByRole('region', { name: `Drill ${orderDrill.id}` })
    await expect(drill.getByRole('button', { name: 'Check' })).toBeDisabled()

    for (const word of [...words].reverse()) {
      await drill.getByRole('button', { name: word, exact: true }).click()
    }
    await drill.getByRole('button', { name: 'Check' }).click()
    await expect(drill.getByRole('status')).toHaveText(
      `Not quite. The answer is "${item.nl}".`,
    )

    await drill.getByRole('button', { name: 'Reset' }).click()
    await expect(drill.getByRole('status')).toHaveCount(0)
    for (const word of words) {
      await drill.getByRole('button', { name: word, exact: true }).click()
    }
    await drill.getByRole('button', { name: 'Check' }).click()
    await expect(drill.getByRole('status')).toHaveText('Correct!')
  })

  test('boss fight: initial state shows segments, lives, badges and 48px options', async ({
    page,
  }) => {
    await page.goto(`/#/lesson/${lesson.id}`)
    await openBoss(page, lesson)
    const boss = page.getByRole('region', { name: 'Boss fight' })
    await expect(boss.getByText(lesson.boss.passRule)).toBeVisible()
    await expect(
      boss.getByRole('progressbar', { name: 'Boss progress' }),
    ).toHaveAttribute('aria-valuenow', '0')
    await expect(boss.getByText('2 lives left')).toBeVisible()
    await expect(boss.locator('.boss__segment')).toHaveCount(
      lesson.boss.nodes.length,
    )
    await expect(boss.locator('.option-badge')).toHaveText(['A', 'B', 'C'])
    const heights = await boss
      .locator('.boss__option')
      .evaluateAll((options) =>
        options.map((option) => Math.round(option.getBoundingClientRect().height)),
      )
    for (const height of heights) expect(height).toBeGreaterThanOrEqual(48)
    await boss.screenshot({
      path: `${shots}/phase6-boss-initial.png`,
    })
  })

  test('boss fight: a wrong answer shows an unexpected reply and costs one life', async ({
    page,
  }) => {
    const firstNodeItem = itemsById.get(lesson.boss.nodes[0].itemId)
    if (!firstNodeItem) throw new Error('audit data: boss item missing')

    await page.goto(`/#/lesson/${lesson.id}`)
    await openBoss(page, lesson)
    const boss = page.getByRole('region', { name: 'Boss fight' })
    await clickBossOption(boss, firstNodeItem, false)

    await expect(boss.getByRole('status')).toHaveText(
      'Unexpected reply! Ask the cashier to repeat.',
    )
    await expect(boss.getByText('1 life left')).toBeVisible()
    await expect(
      boss.getByRole('progressbar', { name: 'Boss progress' }),
    ).toHaveAttribute('aria-valuenow', '0')

    await boss.getByRole('button', { name: 'Please repeat' }).click()
    await expect(
      boss.getByText('Unexpected reply! Ask the cashier to repeat.'),
    ).toHaveCount(0)
    expect(
      await page.evaluate(() => localStorage.getItem('gezellig.progress.v1:guest')),
    ).toBeNull()
  })

  test('boss fight: two mistakes fail the fight and Try again resets it', async ({
    page,
  }) => {
    const firstNodeItem = itemsById.get(lesson.boss.nodes[0].itemId)
    if (!firstNodeItem) throw new Error('audit data: boss item missing')

    await page.goto(`/#/lesson/${lesson.id}`)
    await openBoss(page, lesson)
    const boss = page.getByRole('region', { name: 'Boss fight' })
    await clickBossOption(boss, firstNodeItem, false)
    await clickBossOption(boss, firstNodeItem, false)
    await expect(boss.getByRole('status')).toHaveText(
      'The boss won this time.',
    )
    await expect(boss.getByText('0 lives left')).toBeVisible()

    await boss.getByRole('button', { name: 'Try again' }).click()
    await expect(boss.getByText('2 lives left')).toBeVisible()
    await expect(
      boss.getByRole('progressbar', { name: 'Boss progress' }),
    ).toHaveAttribute('aria-valuenow', '0')
  })

  test('boss fight: correct answers pass, complete the lesson and save stamps', async ({
    page,
  }) => {
    await page.goto(`/#/lesson/${lesson.id}`)
    await openBoss(page, lesson)
    const boss = page.getByRole('region', { name: 'Boss fight' })

    for (const node of lesson.boss.nodes) {
      const item = itemsById.get(node.itemId)
      if (!item) throw new Error('audit data: boss item missing')
      await clickBossOption(boss, item, true)
    }

    await expect(boss.getByRole('status')).toHaveText('You passed the boss!')
    await expect(
      page.getByText('Lesson complete. Your stamp is in the passport.'),
    ).toBeVisible()

    const saved = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('gezellig.progress.v1:guest') ?? '{}'),
    )
    expect(saved.completedLessons).toEqual([lesson.id])
    expect(saved.stamps).toEqual([`lesson:${lesson.id}`])
  })
})

async function passBoss(page: Page, auditLesson: AuditLesson): Promise<void> {
  await openBoss(page, auditLesson)
  const boss = page.getByRole('region', { name: 'Boss fight' })
  for (const node of auditLesson.boss.nodes) {
    const item = itemsById.get(node.itemId)
    if (!item) throw new Error(`audit data: boss item ${node.itemId} missing`)
    await clickBossOption(boss, item, true)
  }
  await expect(boss.getByRole('status')).toHaveText('You passed the boss!')
}

function seededProgress(completedLessons: string[]) {
  return {
    version: 1,
    completedLessons,
    items: {},
    mistakes: [],
    stamps: [],
  }
}

test.describe('Phase 7 - passport, review and persistence', () => {
  const lesson = lessonsData[0]

  test('passport starts empty with every stamp locked', async ({ page }) => {
    await page.goto('/#/passport')
    await expect(page.getByText('0 of 4 lessons completed.')).toBeVisible()
    await expect(page.getByLabel(/: locked$/)).toHaveCount(5)
    await expect(
      page.getByLabel('Module 3: Supermarket Master: locked'),
    ).toBeVisible()
  })

  test('completing lesson 1 through the UI earns one stamp and survives refresh', async ({
    page,
  }) => {
    await page.goto(`/#/lesson/${lesson.id}`)
    await passBoss(page, lesson)
    await page
      .getByRole('navigation', { name: 'Main' })
      .getByRole('link', { name: 'Passport' })
      .click()

    await expect(page.getByText('1 of 4 lessons completed.')).toBeVisible()
    await expect(page.getByLabel(/: earned$/)).toHaveCount(1)
    await expect(page.getByLabel(/: locked$/)).toHaveCount(4)
    await expect(
      page.getByLabel('Module 3: Supermarket Master: locked'),
    ).toBeVisible()

    await page.reload()
    await expect(page.getByText('1 of 4 lessons completed.')).toBeVisible()
    await expect(page.getByLabel(/: earned$/)).toHaveCount(1)
  })

  test('the module stamp needs all four lessons, not three', async ({
    page,
  }) => {
    await page.goto('/')
    await page.evaluate(
      (progress) =>
        localStorage.setItem('gezellig.progress.v1:guest', JSON.stringify(progress)),
      seededProgress(lessonsData.slice(0, 3).map((entry) => entry.id)),
    )
    await page.goto('/#/passport')
    await expect(page.getByText('3 of 4 lessons completed.')).toBeVisible()
    await expect(page.getByLabel(/: earned$/)).toHaveCount(3)
    await expect(
      page.getByLabel('Module 3: Supermarket Master: locked'),
    ).toBeVisible()

    await page.evaluate(
      (progress) =>
        localStorage.setItem('gezellig.progress.v1:guest', JSON.stringify(progress)),
      seededProgress(lessonsData.map((entry) => entry.id)),
    )
    await page.reload()
    await expect(page.getByText('4 of 4 lessons completed.')).toBeVisible()
    await expect(page.getByLabel(/: earned$/)).toHaveCount(5)
    await expect(
      page.getByLabel('Module 3: Supermarket Master: earned'),
    ).toBeVisible()
  })

  test('progress survives navigating away and back', async ({ page }) => {
    await page.goto(`/#/lesson/${lesson.id}`)
    await passBoss(page, lesson)
    await page
      .getByRole('navigation', { name: 'Main' })
      .getByRole('link', { name: 'Home' })
      .click()
    await enterAsGuest(page)
    await expect(page.locator('.lesson-card.is-done')).toHaveCount(1)
    await expect(page.getByText('1 of 4 completed')).toBeVisible()
    await page
      .getByRole('navigation', { name: 'Main' })
      .getByRole('link', { name: 'Passport' })
      .click()
    await expect(page.getByText('1 of 4 lessons completed.')).toBeVisible()
  })

  test('saved progress uses the documented versioned key and shape', async ({
    page,
  }) => {
    await page.goto(`/#/lesson/${lesson.id}`)
    await passBoss(page, lesson)
    const keys = await page.evaluate(() => Object.keys(localStorage))
    expect(keys).toEqual(['gezellig.progress.v1:guest'])
    const saved = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('gezellig.progress.v1:guest') ?? '{}'),
    )
    expect(saved).toMatchObject({
      version: 1,
      completedLessons: [lesson.id],
      items: {},
      mistakes: [],
    })
  })

  test('corrupt saved progress is backed up and the app resets safely', async ({
    page,
  }) => {
    await page.goto('/')
    await page.evaluate(() =>
      localStorage.setItem('gezellig.progress.v1:guest', '{not json'),
    )
    await page.goto('/#/passport')
    await expect(page.getByText('0 of 4 lessons completed.')).toBeVisible()
    const storage = await page.evaluate(() => ({
      main: localStorage.getItem('gezellig.progress.v1:guest'),
      backup: localStorage.getItem('gezellig.progress.v1:guest-backup'),
    }))
    expect(storage.main).toBeNull()
    expect(storage.backup).toBe('{not json')
  })

  test('an old progress version is backed up and the app resets safely', async ({
    page,
  }) => {
    await page.goto('/')
    await page.evaluate(() =>
      localStorage.setItem(
        'gezellig.progress.v1:guest',
        JSON.stringify({ version: 99, completedLessons: ['m3-l1'] }),
      ),
    )
    await page.goto('/#/passport')
    await expect(page.getByText('0 of 4 lessons completed.')).toBeVisible()
    const backup = await page.evaluate(() =>
      localStorage.getItem('gezellig.progress.v1:guest-backup'),
    )
    expect(backup).toContain('"version":99')
  })

  test('blocked localStorage does not crash the app (GG-QA-008)', async ({
    page,
  }) => {
    const pageErrors: string[] = []
    const consoleErrors: string[] = []
    page.on('pageerror', (error) => pageErrors.push(error.message))
    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(message.text())
    })
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        configurable: true,
        get() {
          throw new DOMException('audit: storage blocked', 'SecurityError')
        },
      })
    })
    await page.goto('/')
    // Storage is blocked, so the gate cannot persist: choosing guest still
    // enters the app in memory without crashing.
    await page.getByRole('button', { name: 'Continue as guest' }).click()
    // Assert the crash evidence first so a failure prints the real exception.
    expect(pageErrors).toEqual([])
    expect(consoleErrors).toEqual([])
    await expect(
      page.getByRole('heading', { name: 'Welcome!' }),
    ).toBeVisible()
  })

  test('review page offers an empty state when nothing is due', async ({
    page,
  }) => {
    await page.goto('/#/review')
    await expect(page.getByRole('heading', { name: 'Review' })).toBeVisible()
    await expect(page.getByText('Nothing due for review.')).toBeVisible()
    await expect(
      page.getByRole('link', { name: 'Browse lessons' }),
    ).toBeVisible()
  })

  test('review session schedules and persists a self-assessment', async ({
    page,
  }) => {
    await page.goto('/')
    await page.evaluate(() => {
      localStorage.setItem(
        'gezellig.progress.v1:guest',
        JSON.stringify({
          version: 1,
          completedLessons: [],
          stamps: [],
          mistakes: [],
          items: {
            'm3-waar-1': {
              box: 0,
              due: new Date(Date.now() - 86_400_000).toISOString(),
              mistakes: 0,
            },
          },
        }),
      )
    })
    await page.goto('/#/review')
    await expect(page.getByText('1 phrase due')).toBeVisible()
    await page.getByRole('button', { name: 'Show meaning' }).click()
    await expect(
      page.getByText('Excuse me, where can I find the milk?'),
    ).toBeVisible()
    await page.getByRole('button', { name: 'Got it' }).click()
    await expect(page.getByText('Review session complete.')).toBeVisible()

    const saved = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('gezellig.progress.v1:guest') ?? '{}'),
    )
    expect(saved.items['m3-waar-1'].box).toBe(1)
  })

  test('passing a lesson enrolls its phrases for review', async ({ page }) => {
    await page.goto('/#/lesson/m3-l1')
    await openBoss(page, lesson)
    const boss = page.getByRole('region', { name: 'Boss fight' })
    await boss
      .getByRole('button', { name: 'Excuse me, where can I find the milk?' })
      .click()
    await boss
      .getByRole('button', { name: 'The bread is at the bakery, on the left.' })
      .click()
    await expect(page.getByText('You passed the boss!')).toBeVisible()

    const saved = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('gezellig.progress.v1:guest') ?? '{}'),
    )
    expect(Object.keys(saved.items)).toHaveLength(6)
    for (const item of Object.values(saved.items) as { box: number }[]) {
      expect(item.box).toBe(0)
    }
  })
})

test.describe('Phase 8 - emergency page', () => {
  const criticalItems = itemsData.filter((item) => item.critical)

  test('112 is a visible tel link that is never activated', async ({
    page,
  }) => {
    await page.goto('/#/emergency')
    const call = page.getByRole('link', { name: 'Call 112' })
    await expect(call).toBeVisible()
    await expect(call).toHaveAttribute('href', 'tel:112')
    // Deliberately not clicked: the audit must never start a real call.
    await expect(
      page.getByText('Emergency in the Netherlands'),
    ).toBeVisible()
    await expect(page.getByText(/huisartsenpost/)).toBeVisible()
  })

  test('every must-know phrase appears once with translation and audio controls', async ({
    page,
  }) => {
    await page.goto('/#/emergency')
    const list = page.getByRole('list', { name: 'Must-know phrases' })
    await expect(list.getByRole('listitem')).toHaveCount(criticalItems.length)

    const displayed = await list
      .locator('.phrase-card__nl')
      .allInnerTexts()
    expect(displayed.sort()).toEqual(criticalItems.map((item) => item.nl).sort())

    for (const item of criticalItems) {
      const card = list.getByRole('listitem').filter({ hasText: item.nl })
      await expect(card).toHaveCount(1)
      await expect(card).toContainText(item.en)
      await expect(
        card.getByRole('button', { name: `Play: ${item.nl}` }),
      ).toBeVisible()
      await expect(
        card.getByRole('button', { name: `Slow: ${item.nl}` }),
      ).toBeVisible()
    }
    expect(await list.getByText('Mag ik u iets vragen?').count()).toBe(0)
  })

  test('help-when-something-goes-wrong phrases come first', async ({
    page,
  }) => {
    await page.goto('/#/emergency')
    const firstPhrase = await page
      .locator('.emergency-item .phrase-card__nl')
      .first()
      .innerText()
    const firstItem = criticalItems.find((item) => item.nl === firstPhrase)
    expect(firstItem?.id).toMatch(/^m3-probleem-/)
  })

  test('112 stays prominent and usable on a small screen', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 })
    await page.goto('/#/emergency')
    const call = page.getByRole('link', { name: 'Call 112' })
    await expect(call).toBeVisible()

    const callBox = await call.boundingBox()
    const bannerBox = await page
      .locator('.emergency-call')
      .evaluate((element) => {
        const rect = element.getBoundingClientRect()
        return { top: rect.top, left: rect.left, width: rect.width }
      })
    const listTop = await page
      .locator('.emergency-list')
      .evaluate((element) => element.getBoundingClientRect().top)

    expect(callBox).not.toBeNull()
    if (callBox) {
      expect(callBox.height).toBeGreaterThanOrEqual(48)
      expect(callBox.x).toBeGreaterThanOrEqual(0)
      expect(callBox.x + callBox.width).toBeLessThanOrEqual(360)
    }
    expect(bannerBox.left).toBeGreaterThanOrEqual(0)
    expect(bannerBox.top + 1).toBeLessThan(listTop)
    await page.screenshot({
      path: `${shots}/phase8-emergency-360.png`,
      fullPage: true,
    })
  })
})

type ContrastSample = {
  selector: string
  ratio: number
  fontSize: number
  fontWeight: number
  color: string
  background: string
}

async function contrastSamples(
  page: Page,
  selectors: string[],
): Promise<ContrastSample[]> {
  return page.evaluate((selectorList) => {
    type Color = [number, number, number]
    const parse = (value: string): Color => {
      const match = value.match(/rgba?\(([^)]+)\)/)
      if (!match) return [0, 0, 0]
      const parts = match[1].split(',').map((part) => parseFloat(part.trim()))
      const alpha = parts[3] ?? 1
      // The app is light themed: composite translucent colors over white.
      return [
        parts[0] * alpha + 255 * (1 - alpha),
        parts[1] * alpha + 255 * (1 - alpha),
        parts[2] * alpha + 255 * (1 - alpha),
      ]
    }
    const luminance = (color: Color): number => {
      const channels = color.map((channel) => {
        const value = channel / 255
        return value <= 0.03928
          ? value / 12.92
          : ((value + 0.055) / 1.055) ** 2.4
      })
      return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]
    }
    const contrast = (a: Color, b: Color): number => {
      const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x)
      return (high + 0.05) / (low + 0.05)
    }
    const background = (element: Element): Color => {
      let current: Element | null = element
      while (current) {
        const raw = getComputedStyle(current).backgroundColor
        if (raw !== 'rgba(0, 0, 0, 0)' && raw !== 'transparent') return parse(raw)
        current = current.parentElement
      }
      return [255, 255, 255]
    }

    return selectorList.map((selector) => {
      const element = document.querySelector(selector)
      if (!element) throw new Error(`contrast sample missing: ${selector}`)
      const style = getComputedStyle(element)
      const bg = background(element)
      return {
        selector,
        ratio: Number(contrast(parse(style.color), bg).toFixed(2)),
        fontSize: parseFloat(style.fontSize),
        fontWeight: Number(style.fontWeight),
        color: style.color,
        background: `${Math.round(bg[0])},${Math.round(bg[1])},${Math.round(bg[2])}`,
      }
    })
  }, selectors)
}

function isLargeText(sample: ContrastSample): boolean {
  return (
    sample.fontSize >= 24 ||
    (sample.fontSize >= 18.66 && sample.fontWeight >= 700)
  )
}

test.describe('Phase 9 - responsive and accessibility', () => {
  const viewports = [
    { name: 'desktop', width: 1440, height: 900 },
    { name: 'tablet', width: 768, height: 1024 },
    { name: 'mobile', width: 390, height: 844 },
    { name: 'small-mobile', width: 360, height: 800 },
  ]
  const routes = [
    { name: 'home', path: '/' },
    { name: 'lesson', path: '/#/lesson/m3-l1' },
    { name: 'review', path: '/#/review' },
    { name: 'passport', path: '/#/passport' },
    { name: 'emergency', path: '/#/emergency' },
    { name: 'about', path: '/#/about' },
    { name: 'profile', path: '/#/profile' },
  ]

  for (const viewport of viewports) {
    test(`no horizontal overflow and no nav overlap at ${viewport.name}`, async ({
      page,
    }) => {
      await page.setViewportSize({
        width: viewport.width,
        height: viewport.height,
      })
      for (const route of routes) {
        await page.goto(route.path)
        const layout = await page.evaluate(() => {
          const nav = document.querySelector('.bottom-nav')
          const app = document.querySelector('.app')
          return {
            overflow: document.documentElement.scrollWidth - window.innerWidth,
            navHeight: nav ? nav.getBoundingClientRect().height : 0,
            appPaddingBottom: app
              ? parseFloat(getComputedStyle(app).paddingBottom)
              : 0,
          }
        })
        expect(
          layout.overflow,
          `${route.name} overflows at ${viewport.name}`,
        ).toBeLessThanOrEqual(1)
        expect(
          layout.appPaddingBottom,
          `${route.name} nav overlap at ${viewport.name}`,
        ).toBeGreaterThanOrEqual(layout.navHeight - 1)
      }
    })
  }

  test('screenshots of every main route at desktop and mobile', async ({
    page,
  }) => {
    for (const viewport of [
      { name: 'desktop', width: 1440, height: 900 },
      { name: 'mobile', width: 390, height: 844 },
    ]) {
      await page.setViewportSize({
        width: viewport.width,
        height: viewport.height,
      })
      for (const route of routes) {
        await page.goto(route.path)
        await page.screenshot({
          path: `${shots}/phase9-${route.name}-${viewport.name}.png`,
          fullPage: true,
        })
      }
    }
  })

  test('bottom navigation touch targets are at least 48px high', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 800 })
    await page.goto('/')
    const boxes = await page.locator('.bottom-nav a').evaluateAll((links) =>
      links.map((link) => {
        const rect = link.getBoundingClientRect()
        return { width: Math.round(rect.width), height: Math.round(rect.height) }
      }),
    )
    expect(boxes).toHaveLength(5)
    for (const box of boxes) {
      expect(box.height).toBeGreaterThanOrEqual(48)
      expect(box.width).toBeGreaterThanOrEqual(44)
    }
  })

  test('lesson controls meet the 24px minimum and are measured for 44px', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 800 })
    await page.goto('/#/lesson/m3-l1')
    const controls = await page
      .locator('main button, main a[href]')
      .evaluateAll((elements) =>
        elements
          .filter((element) => {
            const rect = element.getBoundingClientRect()
            return rect.width > 0 && rect.height > 0
          })
          .map((element) => {
            const rect = element.getBoundingClientRect()
            return {
              label: (
                element.getAttribute('aria-label') ??
                element.textContent ??
                ''
              )
                .trim()
                .slice(0, 40),
              width: Math.round(rect.width),
              height: Math.round(rect.height),
              meets44: rect.width >= 44 && rect.height >= 44,
            }
          }),
      )
    writeFileSync(
      `${logs}/touch-targets-lesson-360.json`,
      JSON.stringify(controls, null, 2),
    )
    for (const control of controls) {
      expect(
        Math.min(control.width, control.height),
        `${control.label} is below the 24px WCAG minimum`,
      ).toBeGreaterThanOrEqual(24)
    }
  })

  test('heading structure, control names and alt text are sound on every route', async ({
    page,
  }) => {
    const summary: Record<string, unknown> = {}
    for (const route of routes) {
      await page.goto(route.path)
      const result = await page.evaluate(() => {
        const headings = [
          ...document.querySelectorAll('h1,h2,h3,h4,h5,h6'),
        ].map((heading) => ({
          level: Number(heading.tagName[1]),
          text: (heading.textContent ?? '').trim(),
        }))
        let skipped = 0
        for (let index = 1; index < headings.length; index++) {
          if (headings[index].level - headings[index - 1].level > 1) skipped++
        }
        const nameless = [...document.querySelectorAll('button, a[href]')]
          .filter((element) => {
            const label = (
              element.getAttribute('aria-label') ??
              element.textContent ??
              ''
            ).trim()
            return label.length === 0
          })
          .map((element) => element.outerHTML.slice(0, 100))
        const imagesWithoutAlt = [...document.querySelectorAll('img')].filter(
          (image) => !image.hasAttribute('alt'),
        ).length
        return {
          h1Count: headings.filter((heading) => heading.level === 1).length,
          skipped,
          nameless,
          imagesWithoutAlt,
          headings,
        }
      })
      summary[route.name] = result
      expect(result.h1Count, route.name).toBe(1)
      expect(result.skipped, route.name).toBe(0)
      expect(result.nameless, route.name).toEqual([])
      expect(result.imagesWithoutAlt, route.name).toBe(0)
    }
    writeFileSync(
      `${logs}/heading-structure.json`,
      JSON.stringify(summary, null, 2),
    )
  })

  test('keyboard focus is visible on every tab stop (GG-QA-010)', async ({
    page,
  }) => {
    await page.goto('/')
    await enterAsGuest(page)
    const stops: {
      tag: string
      label: string
      boxShadow: string
      outline: string
    }[] = []
    for (let index = 0; index < 6; index++) {
      await page.keyboard.press('Tab')
      stops.push(
        await page.evaluate(() => {
          const element = document.activeElement as HTMLElement
          const style = getComputedStyle(element)
          return {
            tag: element.tagName,
            label: (
              element.getAttribute('aria-label') ??
              element.textContent ??
              ''
            )
              .trim()
              .slice(0, 40),
            boxShadow: style.boxShadow,
            outline: style.outlineStyle,
          }
        }),
      )
    }
    writeFileSync(`${logs}/focus-stops.json`, JSON.stringify(stops, null, 2))
    expect(stops).toHaveLength(6)
    for (const stop of stops) {
      expect(stop.tag, 'focus should stay inside the page').not.toBe('BODY')
      const hasVisibleFocus =
        stop.boxShadow.includes('194, 89, 10') || stop.outline !== 'none'
      expect(
        hasVisibleFocus,
        `visible focus indicator on ${stop.label}`,
      ).toBe(true)
    }
  })

  test('text contrast meets WCAG AA on the lesson and home screens', async ({
    page,
  }) => {
    await page.goto('/#/lesson/m3-l1')
    await startPhrases(page)
    const phraseSamples = await contrastSamples(page, [
      '.app-header h1',
      '.badge--critical',
      '.btn--primary',
      '.phrase-card__nl',
      '.phrase-card__en',
      '.phrase-card__tip',
    ])
    await finishPhrases(page)
    await answerDrills(page, lessonsData[0])
    const bossSamples = await contrastSamples(page, ['.boss__bubble p'])
    await page.goto('/')
    await enterAsGuest(page)
    const homeSamples = await contrastSamples(page, [
      'main p',
      '.bottom-nav a[aria-current="page"]',
      '.hero__eyebrow',
      '.hero__progress-text',
      '.how-step__hint',
    ])
    const all = [...phraseSamples, ...bossSamples, ...homeSamples]
    writeFileSync(`${logs}/contrast.json`, JSON.stringify(all, null, 2))
    for (const sample of all) {
      expect(
        sample.ratio,
        `${sample.selector} contrast ${sample.ratio}`,
      ).toBeGreaterThanOrEqual(isLargeText(sample) ? 3 : 4.5)
    }
  })

  test('reduced motion turns transitions off', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    await enterAsGuest(page)
    const duration = await page
      .locator('.lesson-card')
      .first()
      .evaluate((element) => getComputedStyle(element).transitionDuration)
    const seconds = duration.split(',').map((part) => {
      const value = parseFloat(part)
      return part.trim().endsWith('ms') ? value / 1000 : value
    })
    expect(Math.max(...seconds)).toBeLessThanOrEqual(0.001)
  })
})

test.describe('Phase 10 - technical and production health', () => {
  const routes = [
    { name: 'home', path: '/' },
    { name: 'lesson', path: '/#/lesson/m3-l1' },
    { name: 'review', path: '/#/review' },
    { name: 'passport', path: '/#/passport' },
    { name: 'emergency', path: '/#/emergency' },
    { name: 'about', path: '/#/about' },
    { name: 'profile', path: '/#/profile' },
    { name: 'not-found', path: '/#/nope' },
  ]

  test('no console errors, page errors or HTTP failures on any route', async ({
    page,
  }) => {
    const problems: string[] = []
    page.on('console', (message) => {
      if (message.type() === 'error') problems.push(`console: ${message.text()}`)
    })
    page.on('pageerror', (error) => problems.push(`pageerror: ${error.message}`))
    page.on('requestfailed', (request) =>
      problems.push(
        `requestfailed: ${request.url()} ${request.failure()?.errorText ?? ''}`,
      ),
    )
    page.on('response', (response) => {
      if (response.status() >= 400) {
        problems.push(`http ${response.status()}: ${response.url()}`)
      }
    })

    for (const route of routes) {
      await page.goto(route.path)
      await expect(page.locator('#root'), route.name).not.toBeEmpty()
    }
    writeFileSync(
      `${logs}/console-network.json`,
      JSON.stringify(problems, null, 2),
    )
    expect(problems).toEqual([])
  })

  test('the service worker serves the emergency sheet offline', async ({
    page,
    context,
  }) => {
    await page.goto('/#/emergency')
    await expect(
      page.getByRole('heading', { name: 'Emergency' }),
    ).toBeVisible()
    await page.evaluate(() => navigator.serviceWorker.ready)
    await context.setOffline(true)
    await page.reload()
    await expect(
      page.getByRole('heading', { name: 'Emergency' }),
    ).toBeVisible()
    await expect(page.getByRole('link', { name: 'Call 112' })).toBeVisible()
    await context.setOffline(false)
  })

  test('PRODUCTION: the deployed Netlify site renders without errors', async ({
    page,
  }) => {
    const problems: string[] = []
    page.on('console', (message) => {
      if (message.type() === 'error') problems.push(`console: ${message.text()}`)
    })
    page.on('pageerror', (error) => problems.push(`pageerror: ${error.message}`))

    const base = 'https://gezelliggo.netlify.app'
    for (const route of ['/', '/#/passport', '/#/emergency']) {
      await page.goto(`${base}${route}`)
      await expect(
        page.getByRole('heading', { level: 1, name: 'Gezellig Go' }),
        route,
      ).toBeVisible()
    }
    await page.screenshot({
      path: `${shots}/phase10-production-emergency.png`,
      fullPage: true,
    })
    writeFileSync(
      `${logs}/production-console.json`,
      JSON.stringify(problems, null, 2),
    )
    expect(problems).toEqual([])
  })
})

test('draft content notice is visible in the production build', async ({
  page,
}) => {
  await page.goto('/#/lesson/m3-l1')
  await expect(page.getByRole('note')).toContainText('native speakers')
})
