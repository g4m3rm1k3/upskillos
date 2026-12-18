// Hands-on practices for the Git lessons. A lesson names one in its GitTerminal block:
//   props: { practice: 'undoing-changes' }
// The editor panel and the graph can name the same practice, and then show the same repository.
//
// `setup` runs when the practice opens. Each goal is checked against the real state of the
// repository after every command, so any way of getting there counts. `solution` is one way;
// practices.test.js runs it to prove that every goal can be reached, and in order. An entry of a
// solution is a command, a function that makes one from the repository, or
// { command, fails: true } or { command, conflicts: true } where Git should object.
import branching from './branching.js'
import committing from './committing.js'
import sharing from './sharing.js'
import tools from './tools.js'
import undoing from './undoing.js'

export const PRACTICES = { ...committing, ...branching, ...sharing, ...tools, ...undoing }
