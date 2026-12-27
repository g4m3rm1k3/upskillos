// Scoring a cribbage hand.
import { RANK_VALUES } from './deck.js'

// ═══════════════════════════════════════════════
//  GAME: CRIBBAGE
// ═══════════════════════════════════════════════

// Card value for cribbage (A=1, 2-9=face, 10/J/Q/K=10)
export const cribbageValue = (rank) => {
  if (rank === 'A') return 1
  if (['J','Q','K'].includes(rank)) return 10
  return parseInt(rank, 10) || 10
}

// Rank order for run detection (A=1 low only)
export const cribbageRankOrder = (rank) => RANK_VALUES[rank] // A=1..K=13

// Get all combinations of size k from array
export const getCombinations = (arr, k) => {
  if (k === 0) return [[]]
  if (arr.length < k) return []
  const [first, ...rest] = arr
  const withFirst = getCombinations(rest, k - 1).map(combo => [first, ...combo])
  const withoutFirst = getCombinations(rest, k)
  return [...withFirst, ...withoutFirst]
}

// Score a cribbage hand (4 cards + starter). isCrib affects flush rules.
export const scoreCribbageHand = (hand, starter, isCrib = false) => {
  const allCards = starter ? [...hand, starter] : [...hand]
  const breakdown = []
  let total = 0

  // --- 15s ---
  for (let size = 2; size <= allCards.length; size++) {
    for (const combo of getCombinations(allCards, size)) {
      const sum = combo.reduce((s, c) => s + cribbageValue(c.rank), 0)
      if (sum === 15) {
        breakdown.push({ name: '15', points: 2, cards: combo.map(c => c.id) })
        total += 2
      }
    }
  }

  // --- Pairs ---
  for (const combo of getCombinations(allCards, 2)) {
    if (combo[0].rank === combo[1].rank) {
      breakdown.push({ name: `Pair (${combo[0].rank}s)`, points: 2, cards: combo.map(c => c.id) })
      total += 2
    }
  }

  // --- Runs: find maximum non-overlapping runs ---
  // Check for runs of length 5 down to 3
  const foundRunCards = new Set()
  for (let runLen = allCards.length; runLen >= 3; runLen--) {
    for (const combo of getCombinations(allCards, runLen)) {
      const sorted = [...combo].sort((a, b) => cribbageRankOrder(a.rank) - cribbageRankOrder(b.rank))
      const vals = sorted.map(c => cribbageRankOrder(c.rank))
      // Check all unique
      const unique = new Set(vals)
      if (unique.size !== vals.length) continue
      // Check consecutive
      let isRun = true
      for (let i = 1; i < vals.length; i++) {
        if (vals[i] !== vals[i - 1] + 1) { isRun = false; break }
      }
      if (isRun) {
        // Only count if no card in this combo was already part of a longer run
        const ids = combo.map(c => c.id)
        const alreadyCounted = ids.some(id => foundRunCards.has(id))
        if (!alreadyCounted) {
          for (const id of ids) foundRunCards.add(id)
          breakdown.push({ name: `Run of ${runLen}`, points: runLen, cards: ids })
          total += runLen
        }
      }
    }
  }

  // --- Flush ---
  if (starter) {
    const handSuits = hand.map(c => c.suit)
    const allSameSuit = handSuits.every(s => s === handSuits[0])
    if (allSameSuit) {
      if (!isCrib) {
        // 4-card flush (hand only) or 5-card flush
        if (starter.suit === handSuits[0]) {
          breakdown.push({ name: 'Flush (5)', points: 5, cards: allCards.map(c => c.id) })
          total += 5
        } else {
          breakdown.push({ name: 'Flush (4)', points: 4, cards: hand.map(c => c.id) })
          total += 4
        }
      } else {
        // Crib: only 5-card flush counts
        if (starter.suit === handSuits[0]) {
          breakdown.push({ name: 'Flush (5)', points: 5, cards: allCards.map(c => c.id) })
          total += 5
        }
      }
    }
  } else {
    // No starter (discard preview): just check 4-card flush
    if (!isCrib) {
      const handSuits = hand.map(c => c.suit)
      if (hand.length >= 4 && handSuits.every(s => s === handSuits[0])) {
        breakdown.push({ name: 'Flush (4)', points: 4, cards: hand.map(c => c.id) })
        total += 4
      }
    }
  }

  // --- Nobs (Jack matching starter suit) ---
  if (starter) {
    const nobs = hand.find(c => c.rank === 'J' && c.suit === starter.suit)
    if (nobs) {
      breakdown.push({ name: 'Nobs (J matches starter)', points: 1, cards: [nobs.id] })
      total += 1
    }
  }

  return { total, breakdown }
}
