import { test, expect } from '../pages/cafe'

test('featured bites render studio dish photos without WebGL and jump to menu tabs', async ({ page, cafe }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await cafe.open()
  await expect(page.locator('#bites canvas')).toHaveCount(0)
  for (const [name, category] of [['Spicy Paneer Burger', 'Food'], ['Biscoff Cheesecake', 'Desserts']]) {
    const dish = page.locator('#bites .dish').filter({ hasText: name })
    await dish.scrollIntoViewIfNeeded()
    const img = dish.getByRole('img')
    await expect(img).toBeVisible()
    await expect(img).toHaveJSProperty('complete', true)
    await expect.poll(() => img.evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
    await dish.getByRole('link', { name }).press('Enter')
    await expect(cafe.menu.getByRole('tabpanel', { name: category })).toContainText(name)
  }
})
