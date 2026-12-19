// One practice for each lesson, by the lesson's slug: { title, task, start, solution, checks }.
// src/engines/cpp/checks.js says how a check is written. `node scripts/run_cpp_programs.mjs`
// compiles them all: the solution must pass every check, and the starting code must not.

import { ADVANCED } from './advanced.js'
import { FOUNDATIONS } from './foundations.js'
import { INTERMEDIATE } from './intermediate.js'
import { STANDARD_LIBRARY } from './standard-library.js'
import { TOOLING } from './tooling.js'

export const PRACTICES = { ...FOUNDATIONS, ...INTERMEDIATE, ...STANDARD_LIBRARY, ...ADVANCED, ...TOOLING }
