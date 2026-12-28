import { deal, matches, move, points, rank, suit, suits, wild } from './game.js'

export const ROUNDS = 6000
// Every weight starts at zero: before practice, all legal plays look the same.
export const beginner = [0,0,0,0,0,0]

// What a bot can see about one possible play: its own cards and public counts.
function describe(g,hand,card,active) {
  const rest = hand.filter(c => c !== card)
  const nextIsClose = g.hands[(g.turn+1)%4].length === 1
  return [
    Number(wild(card)),
    rest.filter(c => suit(c) === active).length,
    rest.filter(c => rank(c) === rank(card)).length,
    Number(active !== g.active),
    Number(active !== g.active && nextIsClose),
    wild(card) ? 0 : points(card)/10,
  ]
}

// Monte Carlo policy gradient. In practice each seat samples from a softmax over
// its plays and records it in history. In a real game it takes the best score.
export function choose(g,weights,history) {
  const hand = g.hands[g.turn]
  const options = []
  for (const card of hand) {
    if (!matches(g,card)) continue
    for (const active of wild(card) ? suits : [suit(card)]) {
      const features = describe(g,hand,card,active)
      const score = features.reduce((sum,x,i) => sum+x*weights[i],0)
      options.push({card,active,features,score})
    }
  }
  if (!options.length) return {card:null,step:g.step}
  const best = Math.max(...options.map(o => o.score))
  const ties = options.filter(o => o.score === best)
  let pick = ties[Math.floor(Math.random()*ties.length)]
  if (history && options.length > 1) {
    const probs = options.map(o => Math.exp(o.score-best))
    const total = probs.reduce((a,b) => a+b)
    let dice = Math.random()*total
    pick = options.find((o,i) => (dice -= probs[i]) <= 0) || pick
    const grad = pick.features.map((x,i) =>
      x-options.reduce((sum,o,j) => sum+probs[j]*o.features[i]/total,0))
    history.push({seat:g.turn,grad,step:g.step})
  }
  return {card:pick.card,active:pick.active,step:g.step}
}

// The winner's choices gain weight and the losers' lose it. Early choices count less.
export function train(rounds,weights=beginner.slice()) {
  for (let r=0; r<rounds; r++) {
    let g = deal(r%4)
    const history = []
    while (g.winner === null && g.step < 200) {
      g = move(g,g.turn,choose(g,weights,history))
    }
    if (g.winner === null || g.winner < 0) continue
    for (const {seat,grad,step} of history) {
      const reward = (seat === g.winner ? 0.75 : -0.25)*0.98**(g.step-step)
      grad.forEach((x,i) => { weights[i] += 0.035*reward*x })
    }
  }
  return weights
}

// How often one bot with these weights beats three beginners. 25% is even.
export function winRate(weights,rounds) {
  let wins = 0
  for (let r=0; r<rounds; r++) {
    const seat = r%4
    let g = deal((r>>2)%4)
    while (g.winner === null && g.step < 500) {
      g = move(g,g.turn,choose(g,g.turn === seat ? weights : beginner))
    }
    if (g.winner === seat) wins++
  }
  return wins/rounds
}

// Practice runs once per visit, in short slices so the table never freezes. The
// weights change in place, so a bot playing meanwhile uses what it knows so far.
export const practice = {weights:beginner.slice(),rounds:0,result:null}
let started
export function startPractice() {
  started ??= (async () => {
    const pause = () => new Promise(done => setTimeout(done,20))
    while (practice.rounds < ROUNDS) {
      await pause()
      train(300,practice.weights)
      practice.rounds += 300
    }
    let before = 0, after = 0
    for (let i=0; i<10; i++) {
      await pause()
      before += winRate(beginner,400)/10
      after += winRate(practice.weights,400)/10
    }
    practice.result = {before,after}
    return practice.result
  })()
  return started
}
