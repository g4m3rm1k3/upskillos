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

export async function svgToPngBlob(svg, scale = 2) {
  const vb = svg.viewBox.baseVal
  const w = vb.width
  const h = vb.height
  const clone = inlined(svg)
  clone.setAttribute('width', w)
  clone.setAttribute('height', h)
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  const data = new XMLSerializer().serializeToString(clone)
  const url = URL.createObjectURL(new Blob([data], { type: 'image/svg+xml;charset=utf-8' }))
  try {
    const img = new Image()
    await new Promise((resolve, reject) => { img.onload = resolve; img.onerror = reject; img.src = url })
    const canvas = document.createElement('canvas')
    canvas.width = Math.ceil(w * scale)
    canvas.height = Math.ceil(h * scale)
    const ctx = canvas.getContext('2d')
    ctx.scale(scale, scale)
    ctx.drawImage(img, 0, 0, w, h)
    return await new Promise(resolve => canvas.toBlob(resolve, 'image/png'))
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
