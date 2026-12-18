import { describe, expect, it } from 'vitest'
import { routeLayout } from './routeLayout'

describe('routeLayout', () => {
  it('full-window tools take the whole window', () => {
    for (const path of ['/openmat', '/cnc-sim', '/cad-pro', '/studio', '/docs/x', '/five-axis', '/codelens', '/learn/sicp', '/web-learn/css']) {
      expect(routeLayout(path, false).immersive, path).toBe(true)
    }
    expect(routeLayout('/', false).immersive).toBe(false)
    expect(routeLayout('/chapter/calculus-3/derivatives-introduction', false).immersive).toBe(false)
  })

  it('some full-window tools sit on the dark tool background', () => {
    expect(routeLayout('/codelens', false).immersiveClassName).toContain('bg-[#08111f]')
    expect(routeLayout('/openmat', false).immersiveClassName).toContain('bg-white dark:bg-slate-950')
  })

  it('recognises the desktop and lessons', () => {
    expect(routeLayout('/', false).isDesktop).toBe(true)
    expect(routeLayout('/chapter/calculus-3/derivatives-introduction', false).isLesson).toBe(true)
    expect(routeLayout('/chapter/calculus-3', false).isLesson).toBe(false)
  })

  it('the desktop fills the screen on computers and is a plain column on phones', () => {
    expect(routeLayout('/', false).mainClassName).toContain(' h-screen ')
    expect(routeLayout('/', false).contentClassName).toBe('w-full h-[calc(100vh-48px-44px)]')
    expect(routeLayout('/', true).contentClassName).toBe('w-full')
    expect(routeLayout('/', true).mainClassName).toContain('min-h-screen')
  })

  it('blog and calendar scroll inside the shell', () => {
    for (const path of ['/blog', '/calendar']) {
      const layout = routeLayout(path, false)
      expect(layout.scrollsInside, path).toBe(true)
      expect(layout.contentClassName).toContain('overflow-y-auto')
    }
  })

  it('full-page tools manage their own scrolling', () => {
    expect(routeLayout('/notebook-lab', false).contentClassName).toBe('flex-1 min-h-0 w-full flex flex-col overflow-hidden')
    expect(routeLayout('/chemistry', false).mainClassName).toContain('overflow-hidden')
  })

  it('ordinary pages get the centred column; wide pages the full width', () => {
    expect(routeLayout('/course/calculus', false).contentClassName).toContain('max-w-screen-xl')
    expect(routeLayout('/universal-calc', false).contentClassName).toContain('max-w-[min(98vw,2800px)]')
    expect(routeLayout('/rpg-workout', false).contentClassName).toBe('w-full')
    expect(routeLayout('/health', false).mainClassName).toContain('bg-white dark:bg-slate-950')
  })
})

it('gives Physics the full height and width under the top bar, so nothing is cut off', () => {
  const { immersive, mainClassName, contentClassName } = routeLayout('/physics', false)
  expect(immersive).toBe(false)
  expect(mainClassName).toContain('h-screen')
  expect(contentClassName).toContain('w-full')
})
