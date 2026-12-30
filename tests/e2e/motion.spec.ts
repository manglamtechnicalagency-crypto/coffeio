import { test, expect } from '../pages/cafe'

test('intro loader holds scroll briefly before releasing scroll-based brew', async ({ cafe, page, browserName }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' })
  const loader = page.getByRole('dialog', { name: 'Loading Coffeio' })
  await expect(loader).toBeVisible()
  await expect(page.locator('html')).toHaveClass(/\bis-loading\b/)
  await expect.poll(() => page.evaluate(() => getComputedStyle(document.documentElement).overflow)).toBe('hidden')
  const stillLoading = await page.evaluate(() => document.documentElement.classList.contains('is-loading'))
  if (stillLoading) {
    if (browserName !== 'webkit') {
      await page.mouse.wheel(0, 600)
      const afterWheelLoading = await page.evaluate(() => document.documentElement.classList.contains('is-loading'))
      if (afterWheelLoading) expect(await page.evaluate(() => scrollY)).toBe(0)
    } else {
      await page.evaluate(() => window.scrollBy(0, 600))
    }
  }
  await expect(loader).toBeHidden({ timeout: 6000 })
  await expect(page.locator('html')).not.toHaveClass(/\bis-loading\b/)
  expect(await page.evaluate(() => scrollY)).toBe(0)
  await cafe.settled('Brew')
  await cafe.scrollTo(0.33)
  await cafe.settled('Iced Latte')
})

test('scroll through all drinks and reverse both handoffs', async ({ cafe }) => {
  await cafe.open()
  await cafe.settled('Brew')
  const stops = [
    ['Iced Latte', 0.33], ['Flat White', 0.63], ['Mango Matcha Latte', 0.96],
  ] as const
  const samples = new Map<number, number>()
  for (const [index, transition] of [[0, 0], [1, 1], [2, 1], [1, 0], [0, null]] as const) {
    const [name, progress] = stops[index]
    await cafe.scrollTo(progress)
    await cafe.settled(name)
    if (transition === null) break
    await cafe.scrollTo(transition === 0 ? 0.50 : 0.80)
    const product = cafe.drinks.locator('.product').nth(transition)
    // Wait for inertial scrub to settle within the handoff, then compare both directions.
    const opacity = () => product.evaluate(el => Number(getComputedStyle(el).opacity))
    await expect.poll(opacity).toBeGreaterThan(0.05)
    await expect.poll(opacity).toBeLessThan(0.99)
    if (samples.has(transition)) {
      await expect.poll(async () => Math.abs(await opacity() - samples.get(transition)!)).toBeLessThan(0.015)
    } else {
      await expect.poll(async () => {
        const a = await opacity()
        await product.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))))
        return Math.abs(a - await opacity())
      }).toBeLessThan(0.001)
      samples.set(transition, await opacity())
    }
    await cafe.fits()
  }
  await cafe.scrollTo(0)
  await cafe.settled('Brew')
})

test('rotation preserves the headline and the selected drink', async ({ cafe, page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await cafe.open()
  for (const [width, height] of [[568, 320], [844, 390], [360, 640]]) {
    await page.setViewportSize({ width, height })
    await cafe.fits()
    await expect.poll(() => page.evaluate(() => {
      const title = document.querySelector('.brew-title span')!.getBoundingClientRect()
      return title.top >= document.querySelector('header')!.getBoundingClientRect().bottom &&
        title.bottom < document.querySelector('button.scroll-cue')!.getBoundingClientRect().top
    })).toBe(true)
  }
  await cafe.scrollTo(0.63)
  await cafe.settled('Flat White')
  for (const [width, height] of [[844, 390], [600, 500], [390, 844]]) {
    await page.setViewportSize({ width, height })
    await expect.poll(() => cafe.progress()).toBeCloseTo(0.63, 2)
    await cafe.settled('Flat White')
  }
})

test('keyboard and live changes to reduced motion stay synchronized', async ({ cafe, page }) => {
  // Reproduce a slow first decode finishing during the initial keyboard scroll.
  await page.addInitScript(() => {
    const firstScroll = new Promise<void>(resolve =>
      window.addEventListener('scroll', () => resolve(), { once: true }))
    const decode = HTMLImageElement.prototype.decode
    HTMLImageElement.prototype.decode = async function () {
      await decode.call(this)
      await firstScroll
    }
  })
  await cafe.open()
  const next = cafe.pager.getByRole('button', { name: 'Next scene' })
  await next.press('ArrowRight')
  await cafe.settled('Iced Latte')
  await expect.poll(() => cafe.progress()).toBeCloseTo(0.33, 2)
  await next.press('ArrowLeft')
  await cafe.settled('Brew')
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await cafe.settled('Iced Latte')
  expect(await cafe.drinks.evaluate(root => root.clientHeight)).toBeLessThanOrEqual(page.viewportSize()!.height + 1)
  for (const name of ['Flat White', 'Mango Matcha Latte']) {
    await next.press('Enter')
    await cafe.settled(name)
    expect(await page.evaluate(() => scrollY)).toBe(0)
  }
  await expect(next).toBeDisabled()
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await cafe.settled('Brew')
  await expect(next).toBeEnabled()
})
