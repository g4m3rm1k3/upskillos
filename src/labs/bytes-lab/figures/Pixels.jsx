// A grid of dots on a canvas. A dot is a brightness (0 to 255) or [red, green, blue]. With onPick a click
// chooses a dot; the figures give number boxes beside it for the keyboard.
import { useEffect, useRef } from 'react'

export default function Pixels({ rows, label, size = 252, picked, pickSize = 1, onPick }) {
  const canvas = useRef(null)
  const height = rows.length, width = Math.max(...rows.map(r => r.length))
  useEffect(() => {
    const context = canvas.current?.getContext('2d')
    if (!context) return
    const image = context.createImageData(width, height)
    rows.forEach((row, y) => row.forEach((dot, x) => {
      const [r, g, b] = Array.isArray(dot) ? dot : [dot, dot, dot]
      image.data.set([r, g, b, 255], (y * width + x) * 4)
    }))
    context.putImageData(image, 0, 0)
  }, [rows, width, height])
  const scale = size / Math.max(width, height)
  function pick(event) {
    const box = event.currentTarget.getBoundingClientRect()
    const at = (offset, length, count) => Math.min(count - 1, Math.max(0, Math.floor(offset / length * count)))
    onPick?.(at(event.clientX - box.left, box.width, width), at(event.clientY - box.top, box.height, height))
  }
  return <span className="bb-pixels" style={{ width: width * scale, height: height * scale }}>
    <canvas ref={canvas} width={width} height={height} role="img" aria-label={label} onClick={onPick && pick} className={onPick ? 'pick' : ''} />
    {picked && <i style={{ left: picked[0] * scale, top: picked[1] * scale, width: scale * pickSize, height: scale * pickSize }} />}
  </span>
}
