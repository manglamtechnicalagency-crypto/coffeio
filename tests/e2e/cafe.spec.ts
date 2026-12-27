import axe from 'axe-core'
import { test, expect } from '../pages/cafe'

declare global {
  interface Window { axe: typeof axe }
}

test.beforeEach(async ({ page, cafe }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await cafe.open()
})

test('skip link, menu keyboard navigation, fallback photos and café links', async ({ cafe, page }) => {
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Skip to menu' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(cafe.menu).toBeFocused()
  const hot = cafe.menu.getByRole('tab', { name: 'Hot coffee' })
  await hot.focus()
  for (const category of ['Cold drinks', 'Food', 'Desserts', 'Hot coffee']) {
    await page.keyboard.press('ArrowRight')
    await expect(cafe.menu.getByRole('tab', { name: category })).toHaveAttribute('aria-selected', 'true')
  }
  for (const [name, category] of [['Spicy Paneer Burger', 'Food'], ['Biscoff Cheesecake', 'Desserts']]) {
    const dish = page.locator('.dish').filter({ hasText: name })
    await dish.scrollIntoViewIfNeeded()
    await expect(dish.getByRole('img')).toHaveJSProperty('complete', true)
    await expect.poll(() => dish.getByRole('img').evaluate(img => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
    await dish.getByRole('link', { name }).click()
    await expect(cafe.menu.getByRole('tabpanel', { name: category })).toContainText(name)
  }
  for (const [name, url] of [
    [/Order online/, 'https://onelink.to/coffeioapp'],
    [/Full menu on Swiggy/, 'https://www.swiggy.com/city/bikaner/coffeio-chanakya-nagar-jnv-colony-rest956347'],
    [/Get directions/, 'https://maps.app.goo.gl/74DKu1WL9os9HvUL7'],
    [/97845 60707/, 'tel:+919784560707'],
    [/Instagram — @coffeio\.in/, 'https://www.instagram.com/coffeio.in'],
    [/Facebook — Facebook/, 'https://www.facebook.com/profile.php?id=61558767982698'],
  ] as const) {
    const links = await page.getByRole('link', { name }).all()
    expect(links.length, name.toString()).toBeGreaterThan(0)
    for (const link of links) {
      await expect(link).toHaveAttribute('href', url)
      if (url.startsWith('https:')) await expect(link).toHaveAttribute('rel', /noopener/)
    }
  }
  await page.getByRole('link', { name: 'Visit us' }).click()
  await expect(page.getByRole('link', { name: /Get directions/ })).toBeInViewport()
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  await expect(page.locator('header')).toHaveClass(/\bsolid\b/)
  await page.getByRole('link', { name: 'Back to top' }).click()
  await cafe.fits()
})

test('sip match, retake and menu jump keep keyboard focus', async ({ cafe, page }) => {
  await page.getByRole('link', { name: 'Quiz' }).click()
  const quiz = cafe.quiz
  for (let round = 0; round < 2; round++) {
    for (let step = 1; step <= 3; step++) {
      await expect(quiz).toContainText('Question ' + step + ' of 3')
      await quiz.getByRole('group').getByRole('button').first().press('Enter')
    }
    await expect(quiz.getByRole('heading', { name: 'Flat White' })).toBeFocused()
    await expect(quiz).toContainText(round === 0 ? '+10 pts' : 'Daily bonus claimed')
    if (!round) await quiz.getByRole('button', { name: 'Retake' }).press('Enter')
  }
  await quiz.getByRole('link', { name: 'See on menu' }).press('Enter')
  await expect(page).toHaveURL(/#menu$/)
  await expect(cafe.menu).toBeFocused()
  await expect(cafe.menu.getByRole('tabpanel', { name: 'Hot coffee' })).toContainText('Flat White')
})

test('trivia saves a local score and scratch unlock survives a reload', async ({ cafe, page }) => {
  const quiz = cafe.quiz
  await quiz.getByRole('tab', { name: 'Daily trivia' }).click()
  for (let i = 0; i < 3; i++) {
    await quiz.getByRole('group').getByRole('button').first().click()
    await quiz.getByRole('button', { name: i === 2 ? 'See score' : 'Next question' }).click()
  }
  await expect(quiz.getByRole('heading', { name: /[0-3]\/3/ })).toBeFocused()
  await quiz.getByRole('textbox').fill('QA Guest')
  await quiz.getByRole('button', { name: 'Save to board' }).click()
  await expect(quiz.getByText('Saved to your leaderboard!')).toBeFocused()
  await quiz.getByRole('tab', { name: 'Daily scratch' }).click()
  await quiz.getByRole('button', { name: /Reveal today/ }).press('Enter')
  await expect(quiz.getByRole('button', { name: 'Copy code' })).toBeVisible()
  await page.reload()
  await quiz.getByRole('tab', { name: 'Daily scratch' }).click()
  await expect(quiz).toContainText('Unlocked today')
  await quiz.getByRole('tab', { name: 'Leaderboard' }).click()
  await expect(quiz).toContainText('QA Guest')
  await quiz.getByRole('button', { name: 'Clear board' }).click()
  await expect(quiz).not.toContainText('QA Guest')
})

test('blocked local storage still allows a scratch reveal', async ({ cafe, page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('Blocked', 'SecurityError') } })
  })
  await cafe.open()
  await cafe.quiz.getByRole('tab', { name: 'Daily scratch' }).click()
  await cafe.quiz.getByRole('button', { name: /Reveal today/ }).click()
  await expect(cafe.quiz).toContainText('Unlocked today')
  await expect(cafe.quiz).toContainText('Storage is unavailable')
})

test('automated accessibility scan across quiz modes', async ({ cafe, page }) => {
  await page.addScriptTag({ content: axe.source })
  for (const mode of ['Find your sip', 'Daily trivia', 'Daily scratch', 'Leaderboard']) {
    await cafe.quiz.getByRole('tab', { name: mode }).click()
    const failures = await page.evaluate(async () => {
      const result = await window.axe.run({ runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] })
      return result.violations.map(v => [v.id, v.nodes.map(n => n.target)])
    })
    expect.soft(failures, mode).toEqual([])
  }
})

test('menu artwork loads and quiz tabs stay one row at 1280px', async ({ cafe, page }) => {
  await cafe.menu.getByRole('tab', { name: 'Cold drinks' }).click()
  const artwork = cafe.menu.locator('.menu-artwork img')
  expect(await artwork.count()).toBeGreaterThan(0)
  for (const img of await artwork.all()) {
    await img.scrollIntoViewIfNeeded()
    await expect.poll(() => img.evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
  }
  await page.setViewportSize({ width: 1280, height: 800 })
  const tops = await cafe.quiz.getByRole('tab').evaluateAll(els => els.map(el => Math.round(el.getBoundingClientRect().top)))
  expect(new Set(tops).size, 'Quiz tabs should stay on one row at 1280px').toBe(1)
})

test('404 page renders branded fallback with noindex', async ({ page }) => {
  await page.goto('/404.html')
  await expect(page.getByRole('heading', { name: /Spilled this page/i })).toBeVisible()
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
  await expect(page.getByRole('link', { name: /Back to Coffeio/i })).toHaveAttribute('href', '/')
})
