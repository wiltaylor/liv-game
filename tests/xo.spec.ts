import { expect, test, type Page } from '@playwright/test'

async function play(page: Page, ...sequence: number[]) {
  for (const position of sequence) {
    const square = page.getByRole('button', { name: 'Square ' + position + ', empty' })
    if (test.info().project.use.hasTouch) await square.tap()
    else await square.click()
  }
}

test.beforeEach(async ({ page }) => {
  await page.goto('./#xo')
  await expect(page.getByRole('status')).toHaveText('X’s turn')
})

test('two players take one turn per empty square, can undo, and swap starters after a win', async ({ page }) => {
  const status = page.getByRole('status')
  const undo = page.getByRole('button', { name: 'Undo move' })
  await expect(undo).toBeDisabled()
  await play(page, 2)
  await expect(status).toHaveText('O’s turn')
  const occupied = page.getByRole('button', { name: 'Square 2, X' })
  await expect(occupied).toBeDisabled()
  await occupied.click({ force: true })
  await expect(status).toHaveText('O’s turn')
  await play(page, 1, 3, 5, 4, 9)
  await expect(status).toHaveText('O wins!')
  await expect(page.locator('.winning')).toHaveCount(3)
  const last = page.getByRole('button', { name: 'Square 9, O' })
  await expect(last).toHaveClass(/winning/)
  await expect(page.locator('.xo-cell[aria-disabled="true"]')).toHaveCount(9)
  await page.getByRole('button', { name: 'Square 7, empty' }).click({ force: true })
  await expect(page.locator('.xo-cell img')).toHaveCount(6)
  await undo.click()
  await expect(status).toHaveText('O’s turn')
  await expect(page.locator('.winning, .win-line')).toHaveCount(0)
  await play(page, 9)
  await page.getByRole('button', { name: 'Play again' }).click()
  await expect(status).toHaveText('O’s turn')
  await expect(page.locator('.xo-cell img')).toHaveCount(0)
  await play(page, 5)
  await expect(page.getByRole('button', { name: 'Square 5, O' })).toBeVisible()
  await page.getByRole('button', { name: 'New game' }).click()
  await expect(status).toHaveText('O’s turn')
  await expect(undo).toBeDisabled()
})

test('all rows, columns and diagonals count as three in a row', async ({ page }) => {
  const lines = [[1,2,3],[4,5,6],[7,8,9],[1,4,7],[2,5,8],[3,6,9],[1,5,9],[3,5,7]]
  for (const [i, line] of lines.entries()) {
    const other = [1,2,3,4,5,6,7,8,9].filter(id => !line.includes(id))
    await play(page, line[0], other[0], line[1], other[1], line[2])
    await expect(page.getByRole('status')).toHaveText(i % 2 ? 'O wins!' : 'X wins!')
    await expect(page.locator('.win-line')).toHaveCount(1)
    for (const id of line) await expect(page.locator('.xo-cell').nth(id - 1)).toHaveClass(/winning/)
    await page.getByRole('button', { name: 'Play again' }).click()
  }
})

test('a full board can end in a draw or a final move that wins twice', async ({ page }) => {
  await play(page, 1, 2, 3, 5, 4, 6, 8, 7, 9)
  await expect(page.getByRole('status')).toHaveText('A draw!')
  await expect(page.locator('.winning')).toHaveCount(0)
  await page.getByRole('button', { name: 'Play again' }).click()
  await play(page, 1, 2, 3, 4, 7, 6, 9, 8, 5)
  await expect(page.getByRole('status')).toHaveText('O wins!')
  await expect(page.locator('.winning')).toHaveCount(5)
  await expect(page.locator('.win-line')).toHaveCount(2)
})
