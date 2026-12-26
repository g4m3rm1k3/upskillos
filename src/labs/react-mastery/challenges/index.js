import effectsAndHooks from './effectsAndHooks.js'
import firstComponents from './firstComponents.js'
import patterns from './patterns.js'
import stateAndEvents from './stateAndEvents.js'

/** The checks, hint, answer and reason of every challenge, by '<lesson id in the URL> <challenge id>'. */
export default { ...firstComponents, ...stateAndEvents, ...effectsAndHooks, ...patterns }
