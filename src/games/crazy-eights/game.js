export const suits = ['♠','♥','♦','♣']
export const names = ['Spades','Hearts','Diamonds','Clubs']
export const suit = c => c.slice(-1)
export const rank = c => c.slice(0,-1)
export const wild = c => rank(c) === '8'
// Printed value of a card left in a loser's hand: 50 for an eight, 10 for a
// picture, 1 for an ace. The winner of the round collects them all.
export const points = c => wild(c) ? 50 : 'JQK'.includes(rank(c)) ? 10 : Number(rank(c)) || 1
export const TARGET = 200
const order = c => '♠♥♣♦'.indexOf(suit(c))*20+'A 2 3 4 5 6 7 8 9 10 J Q K'.split(' ').indexOf(rank(c))
export const sorted = hand => hand.slice().sort((a,b) => order(a)-order(b))
export const matches = (g,c) => wild(c) || suit(c) === g.active || rank(c) === rank(g.top)

function shuffle(cards) {
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i+1))
    ;[cards[i], cards[j]] = [cards[j], cards[i]]
  }
  return cards
}

export function deal(starter=0,scores=[0,0,0,0]) {
  const deck = shuffle(suits.flatMap(s => 'A 2 3 4 5 6 7 8 9 10 J Q K'.split(' ').map(r => r+s)))
  const hands = Array.from({length:4}, () => deck.splice(0,5))
  const [top] = deck.splice(deck.findIndex(c => !wild(c)),1)
  return {hands, deck, top, active:suit(top), pile:[], turn:starter, starter, scores, winner:null, won:0, passes:0, step:0, last:'New deal'}
}

export function view(g,seat) {
  const {hands,deck,pile,...state} = g
  return {...state,seat,hand:hands[seat],counts:hands.map(h => h.length),left:deck.length || pile.length}
}

// The next round starts one seat further round. A finished game starts at zero.
export function nextRound(g) {
  const over = Math.max(...g.scores) >= TARGET
  return {...deal((g.starter+1)%4,over ? undefined : g.scores),step:g.step+1}
}

// A turn is one card played or one card drawn. Drawing is always allowed, even
// with a playable card in hand. Passing happens only when nothing is left to draw.
// The host alone advances the deck. A revision can only be played once.
export function move(g,seat,m) {
  if (!m || seat !== g.turn || g.winner !== null || m.step !== g.step) return g
  const hand = g.hands[seat]
  const next = {...g, hands:g.hands.slice(), turn:(seat+1)%4, step:g.step+1, passes:0}
  const c = m.card
  if (c === null) {
    if (!g.deck.length && !g.pile.length) {
      next.last = 'passed'
      next.passes = g.passes+1
      if (next.passes === 4) next.winner = -1
    } else {
      next.deck = g.deck.length ? g.deck.slice() : shuffle(g.pile.slice())
      if (!g.deck.length) next.pile = []
      next.hands[seat] = [...hand,next.deck.pop()]
      next.last = 'drew a card'
    }
  } else {
    if (!hand.includes(c) || !matches(g,c) || (wild(c) && !suits.includes(m.active))) return g
    next.top = c
    next.active = wild(c) ? m.active : suit(c)
    next.pile = [...g.pile,g.top]
    next.hands[seat] = hand.filter(x => x !== c)
    next.last = 'played '+c+(wild(c) ? ' → '+m.active : '')
    if (hand.length === 1) {
      next.winner = seat
      next.won = next.hands.flat().reduce((sum,card) => sum+points(card),0)
      next.scores = g.scores.map((s,i) => i === seat ? s+next.won : s)
    }
  }
  return next
}
