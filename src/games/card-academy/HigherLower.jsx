// Higher or lower: conditional probability from the cards that are left.
import { useState } from 'react'
import { makeDeck, RANK_VALUES_ACE_HIGH, shuffle } from './deck.js'
import { Badge, btnStyle, Card, Formula, GameLayout, HBar, MPSection } from './pieces.jsx'

// ═══════════════════════════════════════════════
//  GAME: HIGHER / LOWER
// ═══════════════════════════════════════════════
export const HigherLowerGame = () => {
  const [deck, setDeck] = useState([])
  const [current, setCurrent] = useState(null)
  const [next, setNext] = useState(null)
  const [streak, setStreak] = useState(0)
  const [best, setBest] = useState(0)
  const [phase, setPhase] = useState('idle')
  const [message, setMessage] = useState('')
  const [history, setHistory] = useState([])
  const [rankCounts, setRankCounts] = useState({})

  const start = () => {
    const d = shuffle(makeDeck())
    // remaining deck counts
    const counts = {}
    for (const c of d) counts[c.rank] = (counts[c.rank] || 0) + 1
    setRankCounts(counts)
    setCurrent(d[0])
    setNext(d[1])
    setDeck(d.slice(2))
    setStreak(0)
    setPhase('playing')
    setMessage('Higher or Lower than the current card?')
    setHistory([])
  }

  const guess = (dir) => {
    if (phase !== 'playing' || !current || !next) return
    const cv = RANK_VALUES_ACE_HIGH[current.rank]
    const nv = RANK_VALUES_ACE_HIGH[next.rank]
    const isHigher = nv > cv, isLower = nv < cv, isSame = nv === cv
    const correct = (dir === 'higher' && isHigher) || (dir === 'lower' && isLower)

    // update rank counts (remove next card which is now revealed)
    const newCounts = { ...rankCounts }
    if (newCounts[next.rank]) newCounts[next.rank] = Math.max(0, newCounts[next.rank] - 1)
    setRankCounts(newCounts)

    setHistory(h => [...h, { card: current, correct, dir }])

    if (isSame) {
      setMessage(`Same rank (${current.rank})! Push.`)
      setCurrent(next)
      if (deck.length > 0) { const [nc, ...rest] = deck; setNext(nc); setDeck(rest) }
      return
    }

    if (correct) {
      const ns = streak + 1
      setStreak(ns)
      setBest(b => Math.max(b, ns))
      setMessage(`Correct! ${next.rank} was ${isHigher ? 'higher' : 'lower'}. Streak: ${ns}`)
    } else {
      setMessage(`Wrong! ${next.rank} was ${isHigher ? 'higher' : 'lower'}. Streak of ${streak} ends.`)
      setStreak(0)
    }

    setCurrent(next)
    if (deck.length > 0) { const [nc, ...rest] = deck; setNext(nc); setDeck(rest) }
    else { setPhase('done'); setMessage(`Game over! Best streak: ${best} `) }
  }

  // Probability calculations
  const allRemaining = next ? [...deck, next] : deck
  const cv = current ? RANK_VALUES_ACE_HIGH[current.rank] : 0
  const higherCards = allRemaining.filter(c => RANK_VALUES_ACE_HIGH[c.rank] > cv)
  const lowerCards = allRemaining.filter(c => RANK_VALUES_ACE_HIGH[c.rank] < cv)
  const equalCards = allRemaining.filter(c => RANK_VALUES_ACE_HIGH[c.rank] === cv)
  const total = allRemaining.length || 1
  const pHigher = Math.round((higherCards.length / total) * 100)
  const pLower = Math.round((lowerCards.length / total) * 100)
  const pEqual = Math.round((equalCards.length / total) * 100)

  const optimal = pHigher > pLower ? 'HIGHER' : pLower > pHigher ? 'LOWER' : 'EITHER'
  const optimalColor = optimal === 'HIGHER' ? '#4dff91' : optimal === 'LOWER' ? '#ff4455' : '#ffe040'

  // Streak probability: P(N more correct) = (best_prob/100)^N
  const streakProbs = [1, 2, 3, 5].map(n => ({
    n,
    p: Math.round(Math.pow(Math.max(pHigher, pLower) / 100, n) * 100),
  }))

  // Deck histogram
  const histRanks = ['A','2','3','4','5','6','7','8','9','10','J','Q','K']

  const mathPanel = (
    <>
      <MPSection title="Next Card Probability">
        <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
          <div style={{ flex: 1, textAlign: 'center', background: '#4dff9122', borderRadius: 8, padding: '8px 4px', border: '1px solid #4dff9144' }}>
            <div style={{ fontSize: 22, fontWeight: 900, color: '#4dff91', fontFamily: 'monospace' }}>{pHigher}%</div>
            <div style={{ fontSize: 10, color: '#aaa', marginTop: 2 }}>Higher</div>
          </div>
          <div style={{ flex: 1, textAlign: 'center', background: '#ffe04022', borderRadius: 8, padding: '8px 4px', border: '1px solid #ffe04044' }}>
            <div style={{ fontSize: 22, fontWeight: 900, color: '#ffe040', fontFamily: 'monospace' }}>{pEqual}%</div>
            <div style={{ fontSize: 10, color: '#aaa', marginTop: 2 }}>Equal</div>
          </div>
          <div style={{ flex: 1, textAlign: 'center', background: '#ff445522', borderRadius: 8, padding: '8px 4px', border: '1px solid #ff455544' }}>
            <div style={{ fontSize: 22, fontWeight: 900, color: '#ff4455', fontFamily: 'monospace' }}>{pLower}%</div>
            <div style={{ fontSize: 10, color: '#aaa', marginTop: 2 }}>Lower</div>
          </div>
        </div>
        <HBar label="Higher" value={pHigher} max={100} color="#4dff91" />
        <HBar label="Lower" value={pLower} max={100} color="#ff4455" />
        <div style={{ textAlign: 'center', marginTop: 6 }}>
          <div style={{ fontSize: 10, color: '#aaa', marginBottom: 4 }}>Optimal choice</div>
          <Badge label={optimal} color={optimalColor} />
        </div>
        <Formula text={`P(higher) = ${higherCards.length} / ${total} cards remaining`} />
      </MPSection>

      <MPSection title="Remaining Deck Histogram">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          {histRanks.map(r => {
            const cnt = rankCounts[r] || 0
            return (
              <div key={r} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div style={{ width: 22, fontSize: 10, color: '#aaa', textAlign: 'right', fontFamily: 'monospace' }}>{r}</div>
                <div style={{ flex: 1, background: 'rgba(255,255,255,0.06)', borderRadius: 3, height: 8, overflow: 'hidden' }}>
                  <div style={{ width: `${(cnt / 4) * 100}%`, height: '100%', background: '#4dd0ff', borderRadius: 3, transition: 'width 0.3s' }} />
                </div>
                <div style={{ width: 12, fontSize: 10, color: '#555', fontFamily: 'monospace' }}>{cnt}</div>
              </div>
            )
          })}
        </div>
        <div style={{ fontSize: 10, color: '#555', marginTop: 4 }}>Each rank starts with 4 copies</div>
      </MPSection>

      <MPSection title="Streak Probability">
        {streakProbs.map(sp => (
          <HBar key={sp.n} label={`${sp.n} more correct`} value={sp.p} max={100} color="#cc44ff" subtitle={`${sp.p}%`} />
        ))}
        <Formula text={`P(N correct) = (best_pct/100)^N`} />
      </MPSection>

      <MPSection title="Session">
        <div style={{ display: 'flex', gap: 8 }}>
          <div style={{ flex: 1, textAlign: 'center', background: 'rgba(255,255,255,0.05)', borderRadius: 6, padding: 8 }}>
            <div style={{ fontSize: 20, fontWeight: 900, color: '#4dff91', fontFamily: 'monospace' }}>{streak}</div>
            <div style={{ fontSize: 10, color: '#aaa' }}>Current streak</div>
          </div>
          <div style={{ flex: 1, textAlign: 'center', background: 'rgba(255,255,255,0.05)', borderRadius: 6, padding: 8 }}>
            <div style={{ fontSize: 20, fontWeight: 900, color: '#ffd700', fontFamily: 'monospace' }}>{best}</div>
            <div style={{ fontSize: 10, color: '#aaa' }}>Best streak</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 3, marginTop: 6, flexWrap: 'wrap' }}>
          {history.slice(-16).map((h, i) => (
            <span key={i} style={{ fontSize: 13 }}>{h.correct ? '✓' : '✗'}</span>
          ))}
        </div>
      </MPSection>
    </>
  )

  return (
    <GameLayout
      left={
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 14 }}>
            <div style={{ color: '#4dff91', fontSize: 14 }}>Streak: <strong>{streak}</strong></div>
            <div style={{ color: '#ffd700', fontSize: 14 }}>Best: <strong>{best}</strong></div>
            <div style={{ color: '#a0c0ff', fontSize: 14 }}>Cards left: <strong>{deck.length}</strong></div>
          </div>

          {phase !== 'idle' && current && (
            <div style={{ textAlign: 'center', marginBottom: 20 }}>
              <div style={{ color: '#888', fontSize: 11, marginBottom: 8, letterSpacing: 1 }}>CURRENT CARD</div>
              <div style={{ display: 'flex', justifyContent: 'center' }}>
                <Card card={current} />
              </div>
              <div style={{ fontSize: 12, color: '#a0c0ff', marginTop: 8 }}>
                Value: {RANK_VALUES_ACE_HIGH[current.rank]} (Ace high)
              </div>
            </div>
          )}

          {message && (
            <div style={{ textAlign: 'center', color: '#ffd700', fontSize: 14, margin: '10px 0 16px', fontWeight: 600 }}>
              {message}
            </div>
          )}

          <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
            {phase === 'idle' || phase === 'done' ? (
              <button onClick={start} style={btnStyle('#0f9960')}>{phase === 'done' ? 'Play Again' : 'Start Game'}</button>
            ) : (
              <>
                <button onClick={() => guess('higher')} style={btnStyle('#0f9960')}>Higher</button>
                <button onClick={() => guess('lower')} style={btnStyle('#c0392b')}>Lower</button>
              </>
            )}
          </div>

          {phase === 'idle' && (
            <div style={{ marginTop: 24, color: '#7070aa', fontSize: 13, lineHeight: 1.7 }}>
              Guess whether the next card is higher or lower. The math panel shows live probabilities and the remaining deck — use them to make optimal decisions.
            </div>
          )}
        </div>
      }
      right={mathPanel}
    />
  )
}
