// Turn an on-screen <svg> into a PNG. The diagram is styled by CSS (theme colours), which an
// SVG drawn as an image can't see, so every element's computed style is copied inline first.
import { zipSync } from 'fflate'

const STYLE_PROPS = ['fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'opacity', 'fill-opacity', 'font-family', 'font-size', 'font-weight', 'font-style', 'text-anchor', 'dominant-baseline']

function inlined(svg) {
  const clone = svg.cloneNode(true)
  const src = [svg, ...svg.querySelectorAll('*')]
  const dst = [clone, ...clone.querySelectorAll('*')]
  src.forEach((el, i) => {
    const cs = getComputedStyle(el)
    dst[i].setAttribute('style', STYLE_PROPS.map(p => `${p}:${cs.getPropertyValue(p)}`).join(';'))
    dst[i].removeAttribute('class')
  })
  return clone
}

// The diagram as a standalone SVG file: vector, so it stays sharp at any zoom.
export function svgText(svg) {
  const vb = svg.viewBox.baseVal
  const clone = inlined(svg)
  clone.setAttribute('width', vb.width)
  clone.setAttribute('height', vb.height)
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  return new XMLSerializer().serializeToString(clone)
}
export const svgBlob = svg => new Blob([svgText(svg)], { type: 'image/svg+xml;charset=utf-8' })

// How much to enlarge a w × h diagram so it can be zoomed into: up to ~8000 px on the long
// side and 6x for small ones, never below 2x, and under 64 million pixels in all.
export function pngScale(w, h) {
  const s = Math.min(6, 8000 / Math.max(w, h, 1), Math.sqrt(64e6 / Math.max(w * h, 1)))
  return Math.max(2, s)
}

// The diagram's size as drawn (for laying it out in Word), whatever scale the PNG has.
export const svgSize = svg => ({ width: svg.viewBox.baseVal.width, height: svg.viewBox.baseVal.height })

export async function svgToPngBlob(svg, scale) {
  const { width: w, height: h } = svgSize(svg)
  const url = URL.createObjectURL(svgBlob(svg))
  try {
    const img = new Image()
    await new Promise((resolve, reject) => { img.onload = resolve; img.onerror = reject; img.src = url })
    const draw = s => {
      const canvas = document.createElement('canvas')
      canvas.width = Math.ceil(w * s)
      canvas.height = Math.ceil(h * s)
      const ctx = canvas.getContext('2d')
      if (!ctx) return Promise.resolve(null)
      ctx.scale(s, s)
      ctx.drawImage(img, 0, 0, w, h)
      return new Promise(resolve => canvas.toBlob(resolve, 'image/png'))
    }
    // A browser that can't make a canvas that large gives no image: fall back to 2x.
    return (await draw(scale ?? pngScale(w, h))) || (await draw(2))
  } finally {
    URL.revokeObjectURL(url)
  }
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export const downloadText = (text, filename, type = 'text/plain') => downloadBlob(new Blob([text], { type }), filename)

// Several PNGs at once, as one zip: browsers block a burst of separate downloads.
export async function downloadPngZip(entries, filename) {
  const files = {}
  for (const { name, blob } of entries) files[name] = new Uint8Array(await blob.arrayBuffer())
  downloadBlob(new Blob([zipSync(files)], { type: 'application/zip' }), filename)
}

export const safeFileName = s => String(s).replace(/[^A-Za-z0-9_-]+/g, '_') || 'diagram'
