import { useEffect, useState } from 'react'

const NAMES = {
  bg: 'bg', panel: 'panel', sunk: 'sunk', line: 'line', lineStrong: 'line-strong',
  text: 'text', muted: 'muted', accent: 'accent', onAccent: 'on-accent',
  ok: 'ok', warn: 'warn', error: 'error',
  teal: 'chart-teal', orange: 'chart-orange', purple: 'chart-purple',
  red: 'chart-red', blue: 'chart-blue', green: 'chart-green',
}

/** `rgb(15, 23, 42)` → `#0f172a`, so a caller can add an alpha to it: `colors.red + '44'`. */
export function rgbToHex(rgb) {
  const channels = rgb.match(/[\d.]+/g)
  if (!rgb.startsWith('rgb') || !channels || channels.length < 3) return rgb
  return '#' + channels.slice(0, 3).map(n => Math.round(Number(n)).toString(16).padStart(2, '0')).join('')
}

function readAppColors() {
  // The browser works out var() only for a real property of an element on the page.
  const probe = document.body.appendChild(document.createElement('span'))
  const colors = {}
  for (const [key, name] of Object.entries(NAMES)) {
    probe.style.color = `var(--app-${name})`
    colors[key] = rgbToHex(getComputedStyle(probe).color)
  }
  probe.remove()
  return colors
}

/**
 * The theme's colours as plain hex, for a canvas or a 3D scene, which can't read CSS names.
 * The object changes when the learner picks another theme, so list it in the effect that draws.
 * Everything else should use `var(--app-…)` directly. Guide: docs/contributing/theming.md
 */
export function useAppColors() {
  const [colors, setColors] = useState(readAppColors)

  useEffect(() => {
    // Light and dark change a class on <html>; each named theme rewrites one <style> in <head>.
    const observer = new MutationObserver(() => {
      setColors(old => {
        const next = readAppColors()
        return Object.keys(next).some(key => next[key] !== old[key]) ? next : old
      })
    })
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    observer.observe(document.head, { childList: true, subtree: true, characterData: true })
    return () => observer.disconnect()
  }, [])

  return colors
}
