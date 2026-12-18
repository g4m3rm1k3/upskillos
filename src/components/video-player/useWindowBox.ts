import { useEffect, useState, type PointerEvent } from 'react'
import { fitToScreen, minimizedBox, movedBy, resizedBy, startingBox, type Screen } from './playerWindow'

const PHONE_WIDTH = 768

const screenNow = (): Screen => ({ width: window.innerWidth, height: window.innerHeight })

/** The player window's place on the screen, and the handlers that drag and resize it. */
export function useWindowBox(isMinimized: boolean) {
  const [screen, setScreen] = useState(screenNow)
  const [box, setBox] = useState(() => startingBox(screenNow()))

  useEffect(() => {
    const onResize = () => setScreen(screenNow())
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  // The handle captures the pointer, so the drag goes on when the pointer is over the video's frame.
  const follow = (change: typeof movedBy) => (event: PointerEvent<HTMLElement>) => {
    if (event.button !== 0 || (event.target as HTMLElement).closest('button')) return
    const handle = event.currentTarget
    const from = fitToScreen(box, screen)
    const move = (e: globalThis.PointerEvent) =>
      setBox(change(from, e.clientX - event.clientX, e.clientY - event.clientY, screen))
    handle.setPointerCapture(event.pointerId)
    handle.addEventListener('pointermove', move)
    handle.addEventListener('lostpointercapture', () => handle.removeEventListener('pointermove', move), { once: true })
  }

  const isPhone = screen.width < PHONE_WIDTH
  const fillsScreen = isPhone && !isMinimized
  return {
    isPhone,
    fillsScreen,
    box: fillsScreen ? { x: 0, y: 0, ...screen } : isMinimized ? minimizedBox(screen) : fitToScreen(box, screen),
    canMove: !fillsScreen && !isMinimized,
    startMove: follow(movedBy),
    startResize: follow(resizedBy),
  }
}
