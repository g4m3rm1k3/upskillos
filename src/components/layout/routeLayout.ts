// How the app shell lays out a page, decided from its address alone.
// No React here: plain functions, tested in routeLayout.test.ts.

const startsWithAny = (path: string, prefixes: string[]) => prefixes.some(p => path.startsWith(p))

/** Routes that take the whole window: the shell draws no top bar around them. */
const IMMERSIVE = ['/logic-sim', '/openmat', '/cnc-sim', '/cad-pro', '/studio', '/docs', '/five-axis', '/codelens', '/learn', '/web-learn']
/** Immersive routes drawn on the dark tool background instead of the page background. */
const IMMERSIVE_DARK = ['/cad-pro', '/five-axis', '/codelens', '/learn', '/web-learn']
/** Full-height tools under the top bar that manage their own scrolling. */
const FULL_PAGE_TOOL = ['/notebook-lab', '/viz-builder', '/playground', '/lesson-builder', '/la-explorer', '/physics', '/dev/abstractions']
/** Full-height pages whose content scrolls inside the shell, not the window. */
const SCROLLABLE_FULL_PAGE = ['/calendar', '/blog']
/** Pages that use the full width instead of the centred column. */
const FULL_WIDTH = ['/rpg-workout', '/brain', '/health']

export interface RouteLayout {
  /** The page takes the whole window (no top bar, no tool chrome). */
  immersive: boolean
  /** Class of the immersive wrapper; only meaningful when `immersive`. */
  immersiveClassName: string
  /** The address is the desktop (home) screen. */
  isDesktop: boolean
  /** A course lesson: `/chapter/<course>-<N>/<slug>`. */
  isLesson: boolean
  /** The page's content scrolls inside the shell, so the shell resets that scroll on navigation. */
  scrollsInside: boolean
  /** Class of the `<main>` element. */
  mainClassName: string
  /** Class of the content wrapper inside `<main>`. */
  contentClassName: string
}

export function routeLayout(pathname: string, isMobile: boolean): RouteLayout {
  const isChemistry = pathname.startsWith('/chemistry')
  const isUniversalCalc = pathname.startsWith('/universal-calc')
  const isHealthOrBrain = startsWithAny(pathname, ['/health', '/brain'])
  const isFullPageTool = startsWithAny(pathname, FULL_PAGE_TOOL)
  const scrollsInside = startsWithAny(pathname, SCROLLABLE_FULL_PAGE)
  const isFullWidth = startsWithAny(pathname, FULL_WIDTH)
  const isDesktop = pathname === '/'
  const parts = pathname.split('/').filter(Boolean)
  const isLesson = parts[0] === 'chapter' && parts.length >= 3

  const immersive = startsWithAny(pathname, IMMERSIVE)
  const immersiveClassName = `h-screen overflow-hidden ${startsWithAny(pathname, IMMERSIVE_DARK) ? 'bg-[#08111f]' : 'bg-white dark:bg-slate-950'} relative z-[1700]`

  const mainSize = isChemistry || isFullPageTool || scrollsInside
    ? 'flex flex-col h-screen relative z-[1700] overflow-hidden'
    : isFullWidth
      ? 'min-h-screen pb-4 lg:pb-[var(--dock-space)]'
      : isDesktop && !isMobile ? 'h-screen' : 'min-h-screen pb-4 lg:pb-[var(--dock-space)]'
  const mainClassName = `transition-[padding] duration-500 ease-in-out ${mainSize} ${isHealthOrBrain ? 'bg-white dark:bg-slate-950' : ''} lg:pl-0 pt-[52px]`

  const contentClassName = isDesktop && isMobile
    ? 'w-full'
    : isDesktop
      ? 'w-full h-[calc(100vh-48px-44px)]'
      : isChemistry || isFullPageTool
        ? 'flex-1 min-h-0 w-full flex flex-col overflow-hidden'
        : scrollsInside
          ? 'flex-1 min-h-0 w-full overflow-y-auto bg-white dark:bg-slate-950'
          : isFullWidth
            ? 'w-full'
            : isUniversalCalc
              ? 'max-w-[min(98vw,2800px)] mx-auto px-2 sm:px-3 lg:px-4 py-8'
              : 'max-w-screen-xl mx-auto px-4 sm:px-6 lg:px-8 py-10 transition-all duration-500'

  return { immersive, immersiveClassName, isDesktop, isLesson, scrollsInside, mainClassName, contentClassName }
}
