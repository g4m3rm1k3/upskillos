// Three short games. Each has three lives and a best score, kept with the learner's progress.
import { useMemo, useState } from 'react'
import { correlation } from '../whyMaths.js'
import { seeded } from '../lessons/handwork.js'
import { TRICKS, WHY, makeChart } from './charts.js'
import { SITUATIONS, TESTS } from './tests.js'

const newSeed = () => Math.floor(Math.random() * 2 ** 30)
const shuffled = (rng, list) => list.map(v => [rng(), v]).sort((a, b) => a[0] - b[0]).map(x => x[1])
const signed = r => r.toFixed(2).replace('-', '−')

/** Rounds, lives and the best score. `won(points)` or `lost()` settles a round; `next()` deals another. */
function useGame(best, onBest) {
  const [g, setG] = useState(() => ({ seed: newSeed(), round: 0, score: 0, lives: 3, settled: false }))
  const settle = (points, life) => { const score = g.score + points; if (score > best) onBest(score); setG({ ...g, score, lives: g.lives - life, settled: true }) }
  return { ...g, over: g.settled && g.lives === 0, won: points => settle(points, 0), lost: () => settle(0, 1), next: () => setG(o => ({ ...o, round: o.round + 1, settled: false })), again: () => setG({ seed: newSeed(), round: 0, score: 0, lives: 3, settled: false }) }
}
function Score({ game, best }) {
  return <p className="st-game-score"><span>Score <b>{game.score}</b></span><span>Best <b>{Math.max(best, game.score)}</b></span><span role="img" aria-label={`${game.lives} lives left`}>{'♥'.repeat(game.lives)}<i>{'♡'.repeat(3 - game.lives)}</i></span></p>
}
const Next = ({ game }) => game.over
  ? <div className="st-game-over"><strong>Game over: {game.score} point{game.score === 1 ? '' : 's'}.</strong><button type="button" className="st-primary" autoFocus onClick={game.again}>Play again</button></div>
  : <button type="button" className="st-primary" autoFocus onClick={game.next}>Next →</button>

/** Points around a line, with a correlation somewhere from −1 to 1. */
export function cloud(rng) {
  const normal = () => Math.sqrt(-2 * Math.log(1 - rng())) * Math.cos(2 * Math.PI * rng())
  const aim = (rng() * 2 - 1) * 0.99
  const pts = Array.from({ length: 45 }, () => { const x = normal(); return [x, aim * x + Math.sqrt(1 - aim * aim) * normal()] })
  return { pts, r: correlation(pts) }
}
export function GuessR({ best = 0, onBest }) {
  const game = useGame(best, onBest)
  const { pts, r } = useMemo(() => cloud(seeded(game.seed + game.round * 7919)), [game.seed, game.round])
  const [guess, setGuess] = useState(0)
  const off = Math.abs(guess - r)
  const check = () => (off <= 0.05 ? game.won(3) : off <= 0.12 ? game.won(2) : off <= 0.2 ? game.won(1) : game.lost())
  return <section className="st-card" aria-label="Guess the correlation"><div className="st-section-title"><h2>Guess the correlation</h2><Score game={game} best={best} /></div>
    <p className="st-muted">Within 0.05 earns 3 points, within 0.12 earns 2, and within 0.2 earns 1. Further off costs a life.</p>
    <svg className="st-game-plot" viewBox="0 0 420 300" role="img" aria-label={`A cloud of ${pts.length} points`}><rect x="1" y="1" width="418" height="298" className="st-game-frame" />{pts.map(([x, y], i) => <circle key={i} cx={210 + x * 62} cy={150 - y * 45} r="4.5" className="st-why-dot" fillOpacity=".75" />)}</svg>
    <label className="st-why-slider st-game-guess"><span>Your guess: r = {signed(guess)}</span><input type="range" min={-1} max={1} step={0.01} value={guess} disabled={game.settled} onChange={e => setGuess(Number(e.target.value))} /></label>
    {game.settled ? <div className={`st-feedback ${off <= 0.2 ? 'st-good' : 'st-bad'}`} role="status"><strong>It was r = {signed(r)}.</strong><p>You were {off.toFixed(2)} off. {Math.abs(r) < 0.3 ? 'A shapeless cloud is near 0.' : `r² is ${(r * r).toFixed(2)}: a line would explain about ${Math.round(r * r * 100)}% of the ups and downs in y.`}</p><Next game={game} /></div>
      : <button type="button" className="st-primary" onClick={check}>Lock it in</button>}
  </section>
}

function ChartCard({ chart }) {
  const { bars, line, pie } = chart
  let body
  if (bars) {
    const top = Math.max(...bars.values), h = v => (v - bars.from) / (top - bars.from) * 150, w = 330 / bars.values.length
    body = <>{bars.values.map((v, i) => <g key={i}><rect x={65 + i * w} width={w * 0.6} y={190 - h(v)} height={h(v)} className="st-why-bar" /><text x={65 + (i + 0.3) * w} y={208} textAnchor="middle">{bars.labels[i]}</text></g>)}
      {[bars.from, (bars.from + top) / 2, top].map((v, i) => <text key={i} x="48" y={194 - h(v)} textAnchor="end">{Math.round(v)}{bars.unit}</text>)}</>
  } else if (line) {
    const y = v => 190 - (v - line.low) / (line.high - line.low) * 150, x = i => 80 + i * 95
    body = <><path d={line.values.map((v, i) => `${i ? 'L' : 'M'}${x(i)},${y(v)}`).join(' ')} fill="none" className="st-why-curve" />{line.values.map((v, i) => <g key={i}><circle cx={x(i)} cy={y(v)} r="5" className="st-why-dot" /><text x={x(i)} y="208" textAnchor="middle">{line.labels[i]}</text></g>)}
      {[line.low, (line.low + line.high) / 2, line.high].map(v => <text key={v} x="48" y={y(v) + 4} textAnchor="end">{v}</text>)}</>
  } else {
    const sum = pie.values.reduce((a, b) => a + b, 0), at = f => [150 + 80 * Math.sin(2 * Math.PI * f), 112 - 80 * Math.cos(2 * Math.PI * f)]
    let from = 0
    body = pie.values.map((v, i) => { const a = at(from), to = from + v / sum, b = at(to), big = v / sum > 0.5 ? 1 : 0; from = to; return <g key={i}><path d={`M150,112 L${a} A80,80 0 ${big} 1 ${b} Z`} className={`st-game-slice st-slice-${i}`} /><rect x="265" y={70 + i * 30} width="14" height="14" className={`st-game-slice st-slice-${i}`} /><text x="288" y={82 + i * 30}>{pie.labels[i]} {v}%</text></g> })
  }
  const data = bars ?? line ?? pie
  return <figure className="st-game-chart"><figcaption>{chart.say}</figcaption><svg viewBox="0 0 420 220" role="img" aria-label={`${bars ? `Bar chart, axis from ${bars.from}` : line ? `Line chart, axis from ${line.low} at the bottom to ${line.high} at the top` : 'Pie chart'}: ${data.labels.map((l, i) => `${l} ${data.values[i]}`).join(', ')}`}>{!pie && <><line x1="55" x2="55" y1="30" y2="190" className="st-why-axis" /><line x1="55" x2="405" y1="190" y2="190" className="st-why-axis" /></>}{body}</svg><small>{chart.note}</small></figure>
}
function Pick({ game, options, right, why }) {
  const [picked, setPicked] = useState(null)
  return <><div className="st-options" role="group" aria-label="Your answer">{options.map(([key, label]) => <button key={key} type="button" disabled={game.settled} className={`st-option ${!game.settled ? '' : key === right ? 'st-right' : key === picked ? 'st-wrong' : 'st-dim'}`} onClick={() => { setPicked(key); if (key === right) game.won(1); else game.lost() }}>{label}</button>)}</div>
    {game.settled && <div className={`st-feedback ${picked === right ? 'st-good' : 'st-bad'}`} role="status"><strong>{picked === right ? 'Right.' : 'Not this time.'}</strong><p>{why}</p><Next game={game} /></div>}</>
}
export function SpotTrick({ best = 0, onBest }) {
  const game = useGame(best, onBest)
  const chart = useMemo(() => makeChart(seeded(game.seed + game.round * 7919)), [game.seed, game.round])
  return <section className="st-card" aria-label="Spot the trick"><div className="st-section-title"><h2>Spot the trick</h2><Score game={game} best={best} /></div>
    <p className="st-muted">Is this chart honest? Some are. If not, what is wrong with it?</p>
    <ChartCard chart={chart} /><Pick key={`${game.seed}-${game.round}`} game={game} options={Object.entries(TRICKS)} right={chart.trick} why={WHY[chart.trick]} /></section>
}
export function WhichTest({ best = 0, onBest }) {
  const game = useGame(best, onBest)
  const deck = useMemo(() => shuffled(seeded(game.seed), SITUATIONS), [game.seed])
  const item = deck[game.round % deck.length]
  const options = useMemo(() => shuffled(seeded(game.seed + game.round), [item.test, ...item.near]).map(k => [k, TESTS[k]]), [game.seed, game.round, item])
  return <section className="st-card" aria-label="Which test?"><div className="st-section-title"><h2>Which test?</h2><Score game={game} best={best} /></div>
    <p className="st-muted">Look for the clues: measurements or counts? How many groups? The same things twice? (Best after modules 3 to 6.)</p>
    <blockquote className="st-game-story">{item.story}</blockquote><Pick key={`${game.seed}-${game.round}`} game={game} options={options} right={item.test} why={item.why} /></section>
}

const GAMES = [['corr', 'Guess the correlation', GuessR], ['charts', 'Spot the trick', SpotTrick], ['tests', 'Which test?', WhichTest]]
export default function Games({ best = {}, onBest }) {
  const [at, setAt] = useState(0)
  const [key, , Game] = GAMES[at]
  return <><section className="st-lesson-header"><h1>Games</h1><p>A few minutes each. They train the judgement that formulas can’t.</p></section>
    <div className="st-drill-list" role="group" aria-label="Choose a game">{GAMES.map(([k, name], i) => <button key={k} type="button" aria-pressed={i === at} onClick={() => setAt(i)}>{name}{best[k] ? <small>best {best[k]}</small> : null}</button>)}</div>
    <Game key={key} best={best[key]} onBest={score => onBest(key, score)} /></>
}
