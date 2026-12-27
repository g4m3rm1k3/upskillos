// The rules of the casino: dice, a deck of cards and blackjack. No React in here.
export const SUITS = ['S', 'H', 'D', 'C']
export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']
const TENS = ['10', 'J', 'Q', 'K']

export const isTen = card => TENS.includes(card.rank)
export const isFace = card => ['J', 'Q', 'K'].includes(card.rank)
export const isRed = card => card.suit === 'H' || card.suit === 'D'

/** '10S' is the ten of spades. */
export const card = id => ({ id, rank: id.slice(0, -1), suit: id.slice(-1) })
export const DECK = SUITS.flatMap(suit => RANKS.map(rank => card(rank + suit)))
/** What is left of one deck once these cards have been seen. */
export const deckWithout = ids => DECK.filter(c => !ids.includes(c.id))

export const ROLLS = Array.from({ length: 36 }, (_, i) => [Math.floor(i / 6) + 1, (i % 6) + 1])

/** Hi-Lo: low cards count +1, tens and aces −1, the rest nothing. */
export const hiLo = c => (isTen(c) || c.rank === 'A' ? -1 : Number(c.rank) <= 6 ? 1 : 0)

/** The best blackjack total of some cards. `soft` means an ace is still counting as 11. */
export function handValue(cards) {
  let aces = cards.filter(c => c.rank === 'A').length
  let total = cards.reduce((sum, c) => sum + (c.rank === 'A' ? 11 : isTen(c) ? 10 : Number(c.rank)), 0)
  while (total > 21 && aces > 0) { total -= 10; aces -= 1 }
  return { total, soft: aces > 0 }
}

// Blackjack with so many decks that every card has the same chance each time: ten-values 4 in 13.
const DRAWS = RANKS.map(rank => ({ rank, suit: 'S' }))

/**
 * How the dealer's hand ends, given the card showing: { 17: chance, …, 21: chance, bust: chance }.
 * The dealer draws to 17. With a ten or an ace showing they have already checked for blackjack,
 * so the hidden card can't complete one.
 */
export function dealerOutcomes(upRank) {
  const ends = { 17: 0, 18: 0, 19: 0, 20: 0, 21: 0, bust: 0 }
  const up = { rank: upRank, suit: 'H' }
  const play = (cards, chance) => {
    const { total } = handValue(cards)
    if (total > 21) ends.bust += chance
    else if (total >= 17) ends[total] += chance
    else for (const next of DRAWS) play([...cards, next], chance / 13)
  }
  const hidden = DRAWS.filter(c => handValue([up, c]).total !== 21)
  for (const c of hidden) play([up, c], 1 / hidden.length)
  return ends
}

/** Stop on `total`: the chance of winning and of losing against that dealer card. The rest are ties. */
export function standOdds(total, upRank) {
  const ends = dealerOutcomes(upRank)
  let win = ends.bust, lose = 0
  for (const t of [17, 18, 19, 20, 21]) {
    if (total > t) win += ends[t]
    if (total < t) lose += ends[t]
  }
  return { win, lose }
}

/** Take exactly one card on a hard total, then stop: what doubling down allows. */
export function oneCardOdds(total, upRank) {
  let win = 0, lose = 0
  for (const c of DRAWS) {
    const add = c.rank === 'A' ? (total + 11 <= 21 ? 11 : 1) : isTen(c) ? 10 : Number(c.rank)
    const odds = total + add > 21 ? { win: 0, lose: 1 } : standOdds(total + add, upRank)
    win += odds.win / 13
    lose += odds.lose / 13
  }
  return { win, lose }
}

const draw = random => DRAWS[Math.floor(random() * 13)]

/** Play one hand from `hand` against `up`: +1 won, −1 lost, 0 tied. 'hit' takes cards up to 17. */
export function playHand(hand, up, move, random = Math.random) {
  const mine = [...hand]
  if (move === 'hit') do mine.push(draw(random)); while (handValue(mine).total < 17)
  const total = handValue(mine).total
  if (total > 21) return -1
  let hidden
  do hidden = draw(random); while (handValue([up, hidden]).total === 21)
  const dealer = [up, hidden]
  while (handValue(dealer).total < 17) dealer.push(draw(random))
  const theirs = handValue(dealer).total
  return theirs > 21 || total > theirs ? 1 : total < theirs ? -1 : 0
}
