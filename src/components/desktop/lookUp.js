// Look something up on top of whatever you are doing: the calculator, or a page of the reference
// library (src/data/referenceRegistry.js). LookUp.jsx, mounted once in App.jsx, draws them.
//
//   openLookUp('calculator')
//   openLookUp('bytes', 'utf-8')     a reference page, scrolled to one of its sections
//   openLookUp('library')            the list of every reference page
//
// Lesson Markdown uses links: [calculator](#/look-up/calculator), [UTF-8](#/look-up/bytes?at=utf-8).
export const LOOK_UP_EVENT = 'oc-look-up'

export function openLookUp(key, at = null) {
  window.dispatchEvent(new CustomEvent(LOOK_UP_EVENT, { detail: { key, at } }))
}

/** '#/look-up/bytes?at=utf-8' → { key: 'bytes', at: 'utf-8' }; null for any other link. */
export function lookUpTarget(href) {
  const m = /^#\/look-up\/([a-z0-9-]+)(?:\?(.*))?$/.exec(href ?? '')
  return m ? { key: m[1], at: new URLSearchParams(m[2] ?? '').get('at') } : null
}
