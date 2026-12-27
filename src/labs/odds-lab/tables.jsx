// The tables the learner plays at. They show what happens and never the answer to a lesson's problems.
import { useMemo, useState } from 'react'
import { card, deckWithout, DECK, handValue, hiLo, isFace, isRed, isTen, playHand, ROLLS } from './cards.js'

const SIGN = { S: '♠', H: '♥', D: '♦', C: '♣' }
const SUIT_NAME = { S: 'spades', H: 'hearts', D: 'diamonds', C: 'clubs' }
const pct = (n, d) => (d ? `${((100 * n) / d).toFixed(1)}%` : '–')
const die = (random = Math.random) => 1 + Math.floor(random() * 6)
const shuffled = list => {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]] }
  return out
}

export function Card({ card: c, hidden }) {
  if (hidden) return <span className="od-card is-back" role="img" aria-label="face down" />
  return <span className={isRed(c) ? 'od-card is-red' : 'od-card'} role="img" aria-label={`${c.rank} of ${SUIT_NAME[c.suit]}`}>{c.rank}<b>{SIGN[c.suit]}</b></span>
}

/** Named choices, one of them on. */
export function Choices({ label, options, value, onChange }) {
  return <div className="od-choices" role="group" aria-label={label}>
    <span>{label}</span>
    {options.map(([id, name]) => <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)}>{name}</button>)}
  </div>
}

const Facts = ({ facts }) => <dl className="od-facts" aria-live="polite">{facts.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>

export function DiceTable() {
  const [target, setTarget] = useState(7)
  const [rolls, setRolls] = useState({ n: 0, sums: {} })
  const roll = times => setRolls(prev => {
    const sums = { ...prev.sums }
    for (let i = 0; i < times; i++) { const s = die() + die(); sums[s] = (sums[s] ?? 0) + 1 }
    return { n: prev.n + times, sums }
  })
  const most = Math.max(1, ...Object.values(rolls.sums))
  const sums = Array.from({ length: 11 }, (_, i) => i + 2)
  return <div className="od-table">
    <Choices label="Sum" options={sums.map(s => [s, s])} value={target} onChange={setTarget} />
    <div className="od-split">
      <div className="od-grid" role="img" aria-label={`The 36 ways two dice can land. Those that add up to ${target} are marked.`}>
        {ROLLS.map(([a, b]) => <span key={`${a}${b}`} className={a + b === target ? 'is-on' : ''}>{a},{b}</span>)}
      </div>
      <div>
        <div className="od-bars" role="img" aria-label="How often each sum came up in your rolls">
          {sums.map(s => <div key={s} className={s === target ? 'is-on' : ''}><i style={{ height: `${(100 * (rolls.sums[s] ?? 0)) / most}%` }} /><span>{s}</span></div>)}
        </div>
        <div className="od-actions">
          <button type="button" onClick={() => roll(1)}>Roll once</button>
          <button type="button" onClick={() => roll(1000)}>Roll 1,000 times</button>
          <button type="button" disabled={!rolls.n} onClick={() => setRolls({ n: 0, sums: {} })}>Start again</button>
        </div>
      </div>
    </div>
    <Facts facts={[['Rolls', rolls.n.toLocaleString()], [`Came up ${target}`, (rolls.sums[target] ?? 0).toLocaleString()], ['How often', pct(rolls.sums[target] ?? 0, rolls.n)]]} />
  </div>
}

const WATCH = { heart: ['A heart', c => c.suit === 'H'], king: ['A king', c => c.rank === 'K'], ten: ['A ten-value', isTen], face: ['A face card', isFace], red: ['A red card', isRed] }

export function CardTable() {
  const [watch, setWatch] = useState('ten')
  const [seen, setSeen] = useState([])
  const wanted = WATCH[watch][1]
  const left = deckWithout(seen)
  const good = left.filter(wanted).length
  return <div className="od-table">
    <Choices label="Watch for" options={Object.entries(WATCH).map(([id, [name]]) => [id, name])} value={watch} onChange={setWatch} />
    <div className="od-deck" role="img" aria-label={`The deck. ${left.length} cards are left and ${good} of them are what you are watching for.`}>
      {DECK.map(c => <span key={c.id} className={`${seen.includes(c.id) ? 'is-gone' : wanted(c) ? 'is-on' : ''}${isRed(c) ? ' is-red' : ''}`}>{c.rank}{SIGN[c.suit]}</span>)}
    </div>
    <div className="od-actions">
      <button type="button" disabled={!left.length} onClick={() => setSeen(s => [...s, left[Math.floor(Math.random() * left.length)].id])}>Draw a card</button>
      <button type="button" disabled={!seen.length} onClick={() => setSeen([])}>Put them all back</button>
    </div>
    <div className="od-hand" aria-label="Cards drawn" aria-live="polite">{seen.length ? seen.slice(-10).map(id => <Card key={id} card={card(id)} />) : <p>No cards drawn yet.</p>}</div>
    <Facts facts={[['Of the cards you want', good], ['Cards left', left.length], ['The next card is one', `${good}/${left.length} = ${pct(good, left.length)}`]]} />
  </div>
}

export function StreakTable() {
  const [n, setN] = useState(4)
  const [result, setResult] = useState({ tries: 0, some: 0, every: 0, last: [] })
  const run = times => setResult(prev => {
    const next = { ...prev }
    for (let i = 0; i < times; i++) {
      next.last = Array.from({ length: n }, () => die())
      next.tries++
      if (next.last.includes(6)) next.some++
      if (next.last.every(x => x === 6)) next.every++
    }
    return next
  })
  const clear = () => setResult({ tries: 0, some: 0, every: 0, last: [] })
  return <div className="od-table">
    <Choices label="Rolls in one try" options={[1, 2, 3, 4, 5, 6].map(x => [x, x])} value={n} onChange={x => { setN(x); clear() }} />
    <div className="od-hand" aria-label="The last try" aria-live="polite">{result.last.length ? result.last.map((x, i) => <span key={i} className={x === 6 ? 'od-die is-on' : 'od-die'}>{x}</span>) : <p>No tries yet.</p>}</div>
    <div className="od-actions">
      <button type="button" onClick={() => run(1)}>One try</button>
      <button type="button" onClick={() => run(1000)}>1,000 tries</button>
      <button type="button" disabled={!result.tries} onClick={clear}>Start again</button>
    </div>
    <Facts facts={[['Tries', result.tries.toLocaleString()], ['At least one six', pct(result.some, result.tries)], ['Nothing but sixes', pct(result.every, result.tries)]]} />
  </div>
}

// Each bet: the chance of winning it once, and what a $1 bet pays.
const BETS = {
  seven: ['Seven pays 4 to 1', 6 / 36, 4],
  red: ['Red pays 1 to 1', 18 / 38, 1],
  number: ['One number pays 35 to 1', 1 / 38, 35],
}

/** Money after each stretch of bets, as at most 200 points. */
function play({ chance, pays, bets, from }) {
  const every = Math.max(1, Math.round(bets / 100))
  let money = from
  const points = []
  for (let i = 1; i <= bets; i++) {
    money += Math.random() < chance ? pays : -1
    if (i % every === 0 || i === bets) points.push(money)
  }
  return points
}

function MoneyLine({ points }) {
  const top = Math.max(1, ...points.map(p => p.money)), low = Math.min(-1, ...points.map(p => p.money))
  const last = points.at(-1).bets || 1
  const x = b => 46 + (b / last) * 546, y = m => 10 + ((top - m) / (top - low)) * 140
  return <svg className="od-line" viewBox="0 0 600 160" role="img" aria-label={`Your money over ${last} bets, ending at ${points.at(-1).money} dollars`}>
    <line x1="46" x2="592" y1={y(0)} y2={y(0)} />
    <text x="40" y={y(0) + 4} textAnchor="end">$0</text>
    {top > (top - low) / 8 && <text x="40" y="16" textAnchor="end">{top}</text>}
    {-low > (top - low) / 8 && <text x="40" y="152" textAnchor="end">{low}</text>}
    <polyline points={points.map(p => `${x(p.bets)},${y(p.money)}`).join(' ')} />
  </svg>
}

export function BetTable({ first = 'seven' }) {
  const [bet, setBet] = useState(first)
  const [points, setPoints] = useState([{ bets: 0, money: 0 }])
  const [name, chance, pays] = BETS[bet]
  const now = points.at(-1)
  const run = bets => setPoints(prev => {
    const from = prev.at(-1), got = play({ chance, pays, bets, from: from.money })
    const all = [...prev, ...got.map((money, i) => ({ money, bets: from.bets + Math.round(((i + 1) * bets) / got.length) }))]
    return all.length > 400 ? all.filter((_, i) => i % 2 === 0 || i === all.length - 1) : all
  })
  const clear = () => setPoints([{ bets: 0, money: 0 }])
  return <div className="od-table">
    <Choices label="Bet $1 on" options={Object.entries(BETS).map(([id, [text]]) => [id, text])} value={bet} onChange={id => { setBet(id); clear() }} />
    <MoneyLine points={points} />
    <div className="od-actions">
      {[1, 10, 100, 1000, 10000].map(n => <button key={n} type="button" onClick={() => run(n)}>{n === 1 ? 'Bet once' : `${n.toLocaleString()} bets`}</button>)}
      <button type="button" disabled={!now.bets} onClick={clear}>Start again</button>
    </div>
    <Facts facts={[[name, `${now.bets.toLocaleString()} bets`], ['You are', now.money < 0 ? `$${(-now.money).toLocaleString()} down` : `$${now.money.toLocaleString()} up`], ['Average for each bet', now.bets ? `${now.money < 0 ? '−' : '+'}$${Math.abs(now.money / now.bets).toFixed(3)}` : '–']]} />
  </div>
}

const HANDS = [
  { id: '16-10', name: '16 against 10', hand: ['10S', '6D'], up: '10H' },
  { id: '12-6', name: '12 against 6', hand: ['8C', '4H'], up: '6S' },
  { id: '15-7', name: '15 against 7', hand: ['9C', '6H'], up: '7S' },
  { id: '18-9', name: 'Ace and 7 against 9', hand: ['AH', '7C'], up: '9D' },
]

export function BlackjackTable() {
  const [id, setId] = useState('16-10')
  const [results, setResults] = useState({})
  const { hand, up } = HANDS.find(h => h.id === id)
  const mine = hand.map(card), theirs = card(up), { total, soft } = handValue(mine)
  const run = (move, times) => {
    let money = 0
    for (let i = 0; i < times; i++) money += playHand(mine, theirs, move)
    setResults(prev => {
      const had = prev[id]?.[move] ?? { hands: 0, money: 0 }
      return { ...prev, [id]: { ...prev[id], [move]: { hands: had.hands + times, money: had.money + money } } }
    })
  }
  const cost = move => {
    const r = results[id]?.[move]
    return r ? `${r.money < 0 ? '−' : '+'}$${Math.abs(r.money / r.hands).toFixed(3)} (${r.hands.toLocaleString()} hands)` : 'not played yet'
  }
  return <div className="od-table">
    <Choices label="Hand" options={HANDS.map(h => [h.id, h.name])} value={id} onChange={setId} />
    <div className="od-duel">
      <div><h4>You: {soft ? 'soft ' : ''}{total}</h4><div className="od-hand">{mine.map(c => <Card key={c.id} card={c} />)}</div></div>
      <div><h4>Dealer shows</h4><div className="od-hand"><Card card={theirs} /><Card hidden /></div></div>
    </div>
    <div className="od-actions">
      <button type="button" onClick={() => run('stand', 10000)}>Stand, 10,000 hands</button>
      <button type="button" onClick={() => run('hit', 10000)}>Hit, 10,000 hands</button>
    </div>
    <Facts facts={[['Standing, per $1', cost('stand')], ['Hitting, per $1', cost('hit')]]} />
    <p className="od-small">“Hit” takes cards until 17 or more. Every card is dealt from a very large pack. Close hands need a lot of play before the better choice shows.</p>
  </div>
}

export function CountingTable() {
  const [size, setSize] = useState(10)
  const [cards, setCards] = useState(() => shuffled(DECK).slice(0, 10))
  const [shown, setShown] = useState(1)
  const [typed, setTyped] = useState('')
  const [checked, setChecked] = useState(null)
  const count = useMemo(() => cards.reduce((sum, c) => sum + hiLo(c), 0), [cards])
  const deal = n => { setSize(n); setCards(shuffled(DECK).slice(0, n)); setShown(1); setTyped(''); setChecked(null) }
  const done = shown === cards.length
  const check = event => { event.preventDefault(); if (/^[+-−]?\d+$/.test(typed.trim())) setChecked(Number(typed.trim().replace('−', '-'))) }
  return <div className="od-table">
    <Choices label="Cards" options={[10, 20, 30].map(n => [n, n])} value={size} onChange={deal} />
    <div className="od-hand is-long" aria-live="polite" aria-label="Cards so far">
      {checked === null ? <Card card={cards[shown - 1]} /> : cards.map(c => <span key={c.id} className="od-counted"><Card card={c} /><small>{hiLo(c) > 0 ? '+1' : hiLo(c) < 0 ? '−1' : '0'}</small></span>)}
    </div>
    <div className="od-actions">
      <button type="button" disabled={done} onClick={() => setShown(s => s + 1)}>Next card ({shown} of {cards.length})</button>
      <button type="button" onClick={() => deal(size)}>New cards</button>
    </div>
    <form className="od-actions" onSubmit={check}>
      <label>The running count <input value={typed} disabled={!done || checked !== null} inputMode="text" placeholder={done ? 'e.g. -2' : 'after the last card'} onChange={e => setTyped(e.target.value)} /></label>
      <button type="submit" disabled={!done || checked !== null || !typed.trim()}>Check</button>
    </form>
    {checked !== null && <p role="status" className={checked === count ? 'od-says is-good' : 'od-says is-bad'}>
      {checked === count ? `✓ Right: ${count}. Try more cards, or go faster.` : `The count is ${count}, you had ${checked}. Go through the cards above and find where you slipped.`}
    </p>}
  </div>
}

export function LoadedTable() {
  const [n, setN] = useState(4)
  const [rolls, setRolls] = useState(null)
  const imagine = size => Array.from({ length: size }, (_, d) => Array.from({ length: 36 }, () => (d === 0 && Math.random() < 0.4 ? 6 : die())))
  const sixes = rolls?.map(r => r.filter(x => x === 6).length)
  const total = sixes?.reduce((a, b) => a + b, 0)
  return <div className="od-table">
    <Choices label="Dice in the box" options={[2, 3, 4, 6, 8].map(x => [x, x])} value={n} onChange={x => { setN(x); setRolls(null) }} />
    <div className="od-actions"><button type="button" onClick={() => setRolls(imagine(n))}>Roll every die 36 times</button></div>
    <div className="od-box">
      {Array.from({ length: n }, (_, d) => <div key={d}>
        <span>{d === 0 ? 'Loaded' : `Fair ${d}`}</span>
        <div className="od-dots" role="img" aria-label={rolls ? `${sixes[d]} sixes in 36 rolls` : 'not rolled yet'}>{(rolls?.[d] ?? Array(36).fill(0)).map((x, i) => <i key={i} className={x === 6 ? (d === 0 ? 'is-on' : 'is-fair') : ''} />)}</div>
        <b>{rolls ? sixes[d] : ''}</b>
      </div>)}
    </div>
    <Facts facts={[['All sixes', total ?? '–'], ['From the loaded die', sixes?.[0] ?? '–'], ['Its share of the sixes', total ? pct(sixes[0], total) : '–']]} />
    <p className="od-small">A coloured dot is a six. Real rolls wobble around the average, so roll a few times.</p>
  </div>
}

export const TABLES = {
  dice: ['Two dice', DiceTable], cards: ['A deck of cards', CardTable], streak: ['In a row', StreakTable], bets: ['Bets', BetTable],
  blackjack: ['Blackjack', BlackjackTable], counting: ['Counting', CountingTable], loaded: ['The loaded die', LoadedTable],
}
