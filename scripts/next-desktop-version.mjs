// Prints tag=… and build=… for .github/workflows/desktop-release.yml: the version the desktop
// release gets, and whether there is anything new to build.
//   ASKED=v0.2.0 node scripts/next-desktop-version.mjs    a version chosen by hand
import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const git = command => execSync(`git ${command}`, { encoding: 'utf8' }).trim()
const numbers = v => v.replace(/^v/, '').split('.').map(Number)
const compare = (a, b) => { const [x, y] = [numbers(a), numbers(b)]; return x[0] - y[0] || x[1] - y[1] || x[2] - y[2] }

const asked = (process.env.ASKED ?? '').trim()
if (asked && !/^v\d+\.\d+\.\d+$/.test(asked)) throw new Error(`Not a version tag: ${asked}`)
const last = git('tag --list "v*"').split('\n').filter(t => /^v\d+\.\d+\.\d+$/.test(t)).sort(compare).at(-1) ?? 'v0.0.0'
const [major, minor, patch] = numbers(last)
const next = `v${major}.${minor}.${patch + 1}`
// A higher number in package.json wins: that is how the owner starts 0.2 or 1.0.
const written = `v${JSON.parse(readFileSync('package.json', 'utf8')).version}`
const tag = asked || (compare(written, next) > 0 ? written : next)
const changed = last === 'v0.0.0' || git(`rev-list --count ${last}..HEAD`) !== '0'
console.log(`tag=${tag}\nbuild=${!!asked || changed}`)
