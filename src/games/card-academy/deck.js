// A deck of cards, blackjack totals, Hi-Lo counting and basic strategy.

// ═══════════════════════════════════════════════
//  CONSTANTS & HELPERS
// ═══════════════════════════════════════════════
const SUITS = ['♠', '♥', '♦', '♣']

const RANKS = ['A','2','3','4','5','6','7','8','9','10','J','Q','K']
export const RANK_VALUES = { A:1, 2:2, 3:3, 4:4, 5:5, 6:6, 7:7, 8:8, 9:9, 10:10, J:11, Q:12, K:13 }
export const RANK_VALUES_ACE_HIGH = { A:14, 2:2, 3:3, 4:4, 5:5, 6:6, 7:7, 8:8, 9:9, 10:10, J:11, Q:12, K:13 }
export const BJ_VALUES = { A:11, 2:2, 3:3, 4:4, 5:5, 6:6, 7:7, 8:8, 9:9, 10:10, J:10, Q:10, K:10 }

export const makeDeck = () => {
  const deck = []
  for (const suit of SUITS)
    for (const rank of RANKS) deck.push({ suit, rank, id: `${rank}${suit}` })
  return deck
}

export const shuffle = (arr) => {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export const bjHandValue = (hand) => {
  let val = 0, aces = 0
  for (const c of hand) { val += BJ_VALUES[c.rank]; if (c.rank === 'A') aces++ }
  while (val > 21 && aces > 0) { val -= 10; aces-- }
  return val
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

// Hi-Lo card counting value
export const hiLoValue = (rank) => {
  if (['2','3','4','5','6'].includes(rank)) return +1
  if (['7','8','9'].includes(rank)) return 0
  return -1 // 10,J,Q,K,A
}

// Basic strategy: returns 'HIT', 'STAND', 'DOUBLE' for hard totals
export const basicStrategy = (playerTotal, dealerUpcard) => {
  const d = RANK_VALUES[dealerUpcard] || 10
  if (playerTotal >= 17) return 'STAND'
  if (playerTotal <= 8) return 'HIT'
  if (playerTotal === 9) return (d >= 3 && d <= 6) ? 'DOUBLE' : 'HIT'
  if (playerTotal === 10) return (d >= 2 && d <= 9) ? 'DOUBLE' : 'HIT'
  if (playerTotal === 11) return 'DOUBLE'
  if (playerTotal === 12) return (d >= 4 && d <= 6) ? 'STAND' : 'HIT'
  if (playerTotal >= 13 && playerTotal <= 16) return (d >= 2 && d <= 6) ? 'STAND' : 'HIT'
  return 'HIT'
}
