import cascadeAndScript from './cascadeAndScript.js'
import layout from './layout.js'
import responsiveAndMotion from './responsiveAndMotion.js'

/** The checks, hint, answer and reason of every challenge, by '<lesson id in the URL> <challenge id>'. */
export default { ...layout, ...responsiveAndMotion, ...cascadeAndScript }
