import { useState } from 'react'

/**
 * The size of a pane the learner can drag, and the props for its handle.
 * The handle captures the pointer, so a drag keeps working over the preview's iframe.
 * @param {'x' | 'y'} axis
 * @param {string} initial any CSS size
 */
export function useDragSize(axis, initial, smallest = 160) {
  const [size, setSize] = useState(initial)
  const [from, setFrom] = useState(null)
  const at = event => (axis === 'x' ? event.clientX : event.clientY)

  return [size, {
    onPointerDown(event) {
      event.currentTarget.setPointerCapture(event.pointerId)
      const pane = event.currentTarget.previousElementSibling.getBoundingClientRect()
      setFrom({ pointer: at(event), size: axis === 'x' ? pane.width : pane.height })
    },
    onPointerMove(event) {
      if (from) setSize(`${Math.max(smallest, from.size + at(event) - from.pointer)}px`)
    },
    onPointerUp: () => setFrom(null),
    onPointerCancel: () => setFrom(null),
  }]
}
