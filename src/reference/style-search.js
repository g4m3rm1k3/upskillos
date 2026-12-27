// Search for Style a Page. People arrive with their own words ("three lines menu", "it won't scroll"), so
// a query is matched through the groups below. To teach it a new word, add it to a group.
const SAME = [
  ['popup', 'pop-up', 'modal', 'dialog', 'overlay', 'box over the page', 'alert', 'confirm'],
  ['hamburger', 'burger', 'menu', 'nav', 'navigation', 'navbar'],
  ['login', 'log', 'signin', 'sign', 'sign-in', 'account'],
  ['minimize', 'minimise', 'collapse', 'fold', 'accordion', 'expand', 'disclosure', 'toggle'],
  ['hide', 'show', 'hidden', 'minimize', 'toggle'],
  ['drag', 'drop', 'reorder', 'rearrange', 'kanban', 'sortable', 'move'],
  ['dark', 'night', 'theme', 'palette', 'mode'],
  ['side', 'sidebar', 'aside', 'drawer'],
  ['headline', 'hero', 'banner', 'big'],
  ['data', 'fetch', 'api', 'json', 'request', 'load', 'server'],
  ['dropdown', 'select', 'choose', 'filter', 'options'],
  ['scroll', 'overflow', 'scrollbar', 'scrolling'],
  ['phone', 'mobile', 'responsive', 'small', 'narrow'],
  ['row', 'columns', 'grid', 'beside'],
  ['toast', 'message', 'notification', 'snackbar', 'status'],
  ['error', 'invalid', 'validation', 'wrong', 'red'],
  ['form', 'input', 'field', 'textbox'],
  ['middle', 'center', 'centre', 'centering'],
  ['rounded', 'round', 'radius', 'curved'],
  ['sticky', 'fixed', 'stay', 'pinned'],
  ['animation', 'motion', 'transition', 'animate'],
  ['color', 'colour', 'colors', 'colours'],
  ['table', 'spreadsheet', 'rows'],
  ['click', 'press', 'onclick', 'tap'],
]
const FILLER = new Set("a an and any are aren't as at be by can can't do does doesn't don't each for from get go how i in into is isn't it its just like make makes making me my not of on or so that the then thing this to up want when where why will with won't wont cant dont doesnt isnt working work page".split(' '))

const wordsOf = text => text.toLowerCase().replaceAll('\u2019', "'").split(/[^\w'-]+/).filter(Boolean)
const starts = (words, word) => words.some(other => other.startsWith(word) || (other.length > 3 && word.startsWith(other) && word.length - other.length < 4))

/** How well one word of the query fits: the word itself beats a word that means the same. */
function fit(word, { name, more, context }) {
  const alike = SAME.filter(group => group.includes(word)).flat().filter(other => other !== word)
  const best = (words, own, similar) => (starts(words, word) ? own : alike.some(other => words.includes(other)) ? similar : 0)
  return Math.max(best(name, 6, 4), best(more, 5, 3), best(context, 2, 1))
}

/** Every step in the library, as something to search. */
function topicsOf(entry) {
  const context = wordsOf(`${entry.title} ${entry.words ?? ''}`)
  return entry.steps.map(step => ({ entry, topic: step.id, label: step.want, term: step.term, name: wordsOf(`${step.want} ${step.term}`), more: wordsOf(step.keywords), context }))
}

/** The best matches for a query, best first. Every word that means something has to fit. */
export function searchLibrary(library, query, limit = 8) {
  const all = wordsOf(query)
  const words = all.filter(word => !FILLER.has(word))
  if (!words.length) return []
  return library.flatMap(topicsOf)
    .map(topic => ({ ...topic, fits: words.map(word => fit(word, topic)) }))
    .filter(topic => topic.fits.every(Boolean))
    .map(({ fits, ...topic }) => ({ ...topic, score: fits.reduce((a, b) => a + b, 0) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
}
