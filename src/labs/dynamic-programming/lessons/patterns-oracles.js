// Test-only answer keys for the pattern challenges: the exhaustive enumerations of structured-oracles.js,
// limited to inputs small enough to enumerate. An oracle returns undefined for a bigger input; the test
// then relies on the Python and JavaScript references agreeing, and needs at least three checked cases.
import { STRUCTURED_ORACLES as S } from './structured-oracles.js'

const upTo = (small, key) => args => (small(args) ? S[key](args) : undefined)
const short = args => args.every(x => typeof x !== 'object' && typeof x !== 'string' || x.length <= 16)

export const PATTERN_ORACLES = {
  "lis": upTo(short, "lis"),
  "lis-fast": upTo(short, "lis"),
  "lis-count": upTo(short, "lis-count"),
  "weighted-lis": upTo(short, "weighted-lis"),
  "bitonic": upTo(short, "bitonic"),
  "multidimensional-chains": upTo(([e]) => e.length <= 14, "multidimensional-chains"),
  "arithmetic-subsequence": upTo(short, "arithmetic-subsequence"),
  "alternating-subsequence": upTo(short, "alternating-subsequence"),
  "divisible-subset": upTo(short, "divisible-subset"),
  "lcs": upTo(short, "lcs"),
  "lcs-reconstruct": upTo(short, "lcs-reconstruct"),
  "common-substring": upTo(short, "common-substring"),
  "edit-distance": upTo(([a, b]) => a.length + b.length <= 7, "edit-distance"),
  "weighted-edit": upTo(([a, b]) => a.length + b.length <= 6, "weighted-edit"),
  "damerau": upTo(([a, b]) => a.length + b.length <= 6, "damerau"),
  "shortest-supersequence": upTo(([a, b]) => new Set(a + b).size ** (a.length + b.length) <= 300000, "shortest-supersequence"),
  "distinct-subsequences": upTo(short, "distinct-subsequences"),
  "unique-subsequences": upTo(short, "unique-subsequences"),
  "interleaving": upTo(short, "interleaving"),
  "wildcard": upTo(() => true, "wildcard"),
  "regex": upTo(() => true, "regex"),
  "palindrome-subsequence": upTo(short, "palindrome-subsequence"),
  "palindrome-substring": upTo(([s]) => s.length <= 300, "palindrome-substring"),
  "palindrome-cuts": upTo(([s]) => s.length <= 15, "palindrome-cuts"),
  "palindrome-count": upTo(([s]) => s.length <= 15, "palindrome-count"),
  "affine-gap": upTo(([a, b]) => a.length + b.length <= 11, "affine-gap"),
  "local-alignment": upTo(([a, b]) => a.length <= 5 && b.length <= 5, "local-alignment"),
}
