// Where the player window is and how big it may be. No React here.

export type Screen = { width: number; height: number }
export type Box = { x: number; y: number; width: number; height: number }

const START = { width: 900, height: 550 }
const SMALLEST = { width: 480, height: 320 }
const EDGE = 10
const START_EDGE = 40
const CORNER = { width: 260, height: 190, edge: 16 }

const between = (low: number, value: number, high: number) => Math.max(low, Math.min(value, high))

/** Keeps the whole window on the screen, shrinking it first if the screen is smaller. */
export function fitToScreen(box: Box, screen: Screen): Box {
  const width = Math.min(box.width, screen.width - 2 * EDGE)
  const height = Math.min(box.height, screen.height - 2 * EDGE)
  return {
    width,
    height,
    x: between(EDGE, box.x, screen.width - width - EDGE),
    y: between(EDGE, box.y, screen.height - height - EDGE),
  }
}

export function startingBox(screen: Screen): Box {
  return fitToScreen({
    ...START,
    x: screen.width - START.width - START_EDGE,
    y: screen.height - START.height - START_EDGE,
  }, screen)
}

/** The small box in the bottom right corner where a minimized video keeps playing. */
export function minimizedBox(screen: Screen): Box {
  const { width, height, edge } = CORNER
  return { width, height, x: screen.width - width - edge, y: screen.height - height - edge }
}

export function movedBy(box: Box, dx: number, dy: number, screen: Screen): Box {
  return fitToScreen({ ...box, x: box.x + dx, y: box.y + dy }, screen)
}

/** Drags the bottom right corner; the top left one stays where it is. */
export function resizedBy(box: Box, dx: number, dy: number, screen: Screen): Box {
  const roomX = screen.width - box.x - EDGE
  const roomY = screen.height - box.y - EDGE
  return {
    ...box,
    width: between(Math.min(SMALLEST.width, roomX), box.width + dx, roomX),
    height: between(Math.min(SMALLEST.height, roomY), box.height + dy, roomY),
  }
}
