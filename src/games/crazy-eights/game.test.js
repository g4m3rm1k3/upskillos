import { expect, it } from 'vitest'
import { deal, matches, move, nextRound, points, sorted, TARGET, view } from './game.js'
import { beginner, choose, train, winRate } from './bots.js'

it('deals four private hands and hides the deck', () => {
  const g = deal()
  expect(g.hands.map(h=>h.length)).toEqual([5,5,5,5])
  const v = view(g,2)
  expect(v.hand).toEqual(g.hands[2])
  for (const key of ['deck','hands','pile']) expect(v).not.toHaveProperty(key)
})

it('rejects illegal moves and requires a suit for an eight', () => {
  const g = {...deal(),top:'6♣',active:'♣',hands:[['8♦','4♥'],[],[],[]]}
  for (const card of ['8♦','4♥','6♥']) expect(move(g,0,{step:0,card})).toBe(g)
  const m = {step:0,card:'8♦',active:'♥'}
  expect(move(g,1,m)).toBe(g)
  const next = move(g,0,m)
  expect(next.active).toBe('♥')
  expect(move(next,1,m)).toBe(next)
})

it('recycles discards without drawing the top card', () => {
  const g = {...deal(),top:'6♣',active:'♣',deck:[],pile:['A♦'],hands:[['4♥'],[],[],[]]}
  const next = move(g,0,{step:0,card:null})
  expect(next.hands[0]).toEqual(['4♥','A♦'])
  expect(next.top).toBe(g.top)
  expect(next.turn).toBe(1)
})

it('allows a draw with a playable card in hand, and the draw ends the turn', () => {
  const g = {...deal(),top:'6♣',active:'♣',hands:[['4♣'],[],[],[]]}
  const next = move(g,0,{step:0,card:null})
  expect(next.hands[0]).toHaveLength(2)
  expect(next.turn).toBe(1)
})

it('follows the named suit or another eight after an eight', () => {
  const g = {top:'8♦',active:'♥'}
  expect(['4♥','8♣','4♦','K♠'].map(c => matches(g,c))).toEqual([true,true,false,false])
})

it('ends the round after four passes with nothing to draw', () => {
  let g = {...deal(),deck:[],pile:[]}
  for (let seat=0; seat<4; seat++) g = move(g,seat,{step:g.step,card:null})
  expect(g.winner).toBe(-1)
  expect(g.scores).toEqual([0,0,0,0])
})

it('gives the winner the cards left in the other hands', () => {
  expect(['8♠','K♠','Q♠','J♠','10♠','2♠','A♠'].map(points)).toEqual([50,10,10,10,10,2,1])
  const g = {...deal(0,[5,0,0,0]),top:'6♣',active:'♣',hands:[['4♣'],['8♦','A♠'],['K♥'],['7♦']]}
  const end = move(g,0,{step:0,card:'4♣'})
  expect(end.winner).toBe(0)
  expect(end.won).toBe(68)
  expect(end.scores).toEqual([73,0,0,0])
})

it('moves the start round the table and resets only a finished game', () => {
  const g = {...deal(3,[10,20,30,40]),step:9}
  expect(nextRound(g)).toMatchObject({turn:0,starter:0,scores:[10,20,30,40],step:10})
  expect(nextRound({...g,scores:[TARGET,0,0,0]}).scores).toEqual([0,0,0,0])
})

it('never turns up an eight, and sorts a hand by suit and rank', () => {
  for (let i=0; i<200; i++) expect(deal().top).not.toMatch(/^8/)
  expect(sorted(['K♥','10♠','A♦','2♥','A♠'])).toEqual(['A♠','10♠','2♥','K♥','A♦'])
})

it('gets better with practice', () => {
  expect(winRate(train(6000),4000)).toBeGreaterThan(winRate(beginner,4000)+0.03)
})

it('plays complete rounds without losing cards', () => {
  const weights = train(600)
  expect(weights).not.toEqual(beginner)
  for (let i=0;i<50;i++) {
    let g = deal()
    for (let turn=0;turn<500 && g.winner===null;turn++) {
      g = move(g,g.turn,choose(g,weights))
    }
    expect(g.winner).not.toBeNull()
    expect(new Set([...g.deck,...g.hands.flat(),...g.pile,g.top]).size).toBe(52)
  }
})
