import { expect, test as base, type Page } from '@playwright/test'

class Cafe {
  constructor(readonly page: Page) {}

  get drinks() { return this.page.getByRole('region', { name: /Bikaner in three sips/i }) }
  get pager() { return this.drinks.getByRole('group', { name: 'Choose a scene' }) }
  get quiz() { return this.page.locator('#quiz') }
  get menu() { return this.page.locator('#menu') }

  async open() {
    await this.page.goto('/')
    await expect(this.drinks.getByRole('status')).toHaveText(/Brew|Iced Latte/, { timeout: 25_000 })
    await this.page.evaluate(() => document.fonts.ready.then(() => true))
  }

  async fits() {
    expect(await this.page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
    for (const control of ['Previous scene', 'Next scene']) {
      await expect(this.pager.getByRole('button', { name: control })).toBeInViewport({ ratio: 0.99 })
    }
    await expect(this.page.getByRole('link', { name: /Order online/ })).toBeInViewport({ ratio: 0.99 })
    await expect(this.page.getByRole('navigation').getByRole('link', { name: 'View menu' })).toBeInViewport({ ratio: 0.99 })
  }

  async scrollTo(progress: number) {
    await this.drinks.evaluate((root, progress) => {
      const stage = root.querySelector<HTMLElement>('.stage')!
      window.scrollTo(0, scrollY + root.getBoundingClientRect().top + progress * (root.clientHeight - stage.offsetHeight))
    }, progress)
  }

  progress() {
    return this.drinks.evaluate(root =>
      -root.getBoundingClientRect().top / (root.clientHeight - root.querySelector<HTMLElement>('.stage')!.offsetHeight)
    )
  }

  async settled(name: string) {
    await expect(this.drinks.getByRole('status')).toHaveText(name)
    await expect(this.pager.getByRole('button', { name, exact: true })).toHaveAttribute('aria-current', 'step')
    const active = this.drinks.locator('.drink[aria-hidden=false]')
    if (name === 'Brew') {
      await expect(active).toHaveCount(0)
      await expect(this.drinks.locator('.brew-title span')).toHaveCSS('opacity', '1')
    } else {
      await expect(active.getByRole('heading')).toHaveText(name)
      await expect(active.locator('.product')).toHaveCSS('opacity', '1')
      await expect(active.locator('.note')).toHaveCount(2)
      for (const el of await active.locator('.product, .note, .word').all()) {
        await expect(el).toHaveCSS('opacity', '1')
        await expect(el).toBeInViewport({ ratio: 0.99 })
      }
    }
    await this.fits()
  }
}

export const test = base.extend<{ cafe: Cafe, webGL: boolean }>({
  webGL: [false, { option: true }],
  cafe: async ({ page, webGL }, run) => {
    // Exercise the image fallback independently from hardware-dependent viewer tests.
    if (!webGL) await page.addInitScript(() => {
      HTMLCanvasElement.prototype.getContext = new Proxy(HTMLCanvasElement.prototype.getContext, {
        apply(fn, canvas, args) {
          return args[0] === 'webgl2' ? null : Reflect.apply(fn, canvas, args)
        },
      })
    })
    const errors: string[] = []
    page.on('pageerror', e => errors.push(e.message))
    page.on('response', r => {
      if (r.status() >= 400 && r.url().startsWith('http://127.0.0.1:')) errors.push(r.url())
    })
    await run(new Cafe(page))
    expect(errors, 'Uncaught errors or failed local assets').toEqual([])
  },
})
export { expect }
