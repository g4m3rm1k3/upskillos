import { describe, expect, it } from 'vitest'
import { fitToScreen, minimizedBox, movedBy, resizedBy, startingBox, type Box } from './playerWindow'

const LAPTOP = { width: 1300, height: 900 }
const SMALL = { width: 800, height: 500 }

const isOnScreen = (box: Box, screen: typeof LAPTOP) =>
  box.x >= 0 && box.y >= 0 && box.x + box.width <= screen.width && box.y + box.height <= screen.height

describe('the player window', () => {
  it.each([LAPTOP, SMALL])('starts and minimizes on the screen at $width by $height', screen => {
    expect(isOnScreen(startingBox(screen), screen)).toBe(true)
    expect(isOnScreen(minimizedBox(screen), screen)).toBe(true)
  })
  it('can’t be dragged off the screen', () => {
    expect(isOnScreen(movedBy(startingBox(LAPTOP), 5000, -5000, LAPTOP), LAPTOP)).toBe(true)
  })
  it('resizes from the bottom right corner, within limits', () => {
    const box = { x: 100, y: 100, width: 600, height: 400 }
    expect(resizedBy(box, 50, 20, LAPTOP)).toEqual({ x: 100, y: 100, width: 650, height: 420 })
    expect(resizedBy(box, -900, -900, LAPTOP)).toEqual({ x: 100, y: 100, width: 480, height: 320 })
    expect(isOnScreen(resizedBy(box, 5000, 5000, LAPTOP), LAPTOP)).toBe(true)
  })
  it('comes back into view when the browser gets smaller', () => {
    expect(isOnScreen(fitToScreen(startingBox(LAPTOP), SMALL), SMALL)).toBe(true)
  })
})
