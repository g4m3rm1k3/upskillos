// Snap: reaction time.
import { useState, useRef } from 'react'
import { makeDeck, shuffle } from './deck.js'
import { btnStyle, Card, Formula, GameLayout, HBar, MPSection } from './pieces.jsx'

// ═══════════════════════════════════════════════
//  GAME: SNAP!
// ═══════════════════════════════════════════════
export const SnapGame = () => {
  const [deck, setDeck] = useState([])
  const [pile, setPile] = useState([])
  const [playerScore, setPlayerScore] = useState(0)
  const [aiScore, setAiScore] = useState(0)
  const [phase, setPhase] = useState('idle')
  const [message, setMessage] = useState('')
  const [canSnap, setCanSnap] = useState(false)
  const [reactionTimes, setReactionTimes] = useState([])
  const snapTime = useRef(null)
  const aiTimer = useRef(null)
  const canSnapRef = useRef(false)

  const setCanSnapSynced = (val) => {
    canSnapRef.current = val
    setCanSnap(val)
  }

  const start = () => {
    setDeck(shuffle(makeDeck())); setPile([])
    setPlayerScore(0); setAiScore(0); setPhase('playing')
    setMessage("Click 'Flip' to reveal cards!")
    setCanSnapSynced(false); setReactionTimes([])
  }

  const flip = () => {
    if (phase !== 'playing' || deck.length === 0) return
    const [card, ...rest] = deck
    const newPile = [...pile, card]
    setPile(newPile); setDeck(rest)

    const isSnap = newPile.length >= 2 && newPile[newPile.length - 1].rank === newPile[newPile.length - 2].rank
    if (isSnap) {
      setCanSnapSynced(true)
      snapTime.current = Date.now()
      setMessage('SNAP! Quick, click SNAP!')
      const aiDelay = 800 + Math.random() * 1200
      aiTimer.current = setTimeout(() => {
        if (canSnapRef.current) {
          setAiScore(s => s + 1)
          setMessage('AI snapped first!')
          setCanSnapSynced(false)
        }
      }, aiDelay)
    } else {
      setMessage(deck.length === 0 ? 'Deck empty! Game over.' : `Flipped: ${card.rank}${card.suit}`)
      if (deck.length === 0) setPhase('done')
    }
  }

  const snap = () => {
    if (!canSnapRef.current) {
      setPlayerScore(s => Math.max(0, s - 1))
      setMessage('False snap! -1 point'); return
    }
    if (aiTimer.current) clearTimeout(aiTimer.current)
    const rt = Date.now() - snapTime.current
    setReactionTimes(r => [...r, rt])
    setPlayerScore(s => s + 1)
    setCanSnapSynced(false)
    setMessage(`You snapped in ${rt}ms! +1`)
  }

  const top = pile[pile.length - 1]
  const second = pile[pile.length - 2]

  const avgRT = reactionTimes.length > 0
    ? Math.round(reactionTimes.reduce((a, b) => a + b, 0) / reactionTimes.length)
    : null
  const bestRT = reactionTimes.length > 0 ? Math.min(...reactionTimes) : null
  const maxRT = reactionTimes.length > 0 ? Math.max(...reactionTimes) : null

  // Snap probability: given rank distribution
  const deckSize = deck.length
  const topRank = top?.rank
  const topCount = topRank ? deck.filter(c => c.rank === topRank).length : 0
  const pNextSnap = deckSize > 0 && topRank ? Math.round((topCount / deckSize) * 100) : 0

  const mathPanel = (
    <>
      <MPSection title="Snap Probability">
        <HBar label={`P(next = ${topRank || '?'})`} value={pNextSnap} max={100} color="#ffe040" subtitle={`${pNextSnap}%`} />
        <Formula text={`P(snap) = same_rank_remaining / deck_remaining`} />
        <div style={{ fontSize: 11, color: '#aaa', marginTop: 4, lineHeight: 1.5 }}>
          {topRank
            ? `${topCount} more ${topRank}s in the ${deckSize}-card deck`
            : 'Flip a card to see snap probability'}
        </div>
      </MPSection>

      <MPSection title="Reaction Time Chart">
        {reactionTimes.length > 0 ? (
          <>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {reactionTimes.slice(-8).map((rt, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <div style={{ width: 16, fontSize: 10, color: '#555', textAlign: 'right' }}>{i + Math.max(0, reactionTimes.length - 8) + 1}</div>
                  <div style={{ flex: 1, background: 'rgba(255,255,255,0.06)', borderRadius: 3, height: 10, overflow: 'hidden' }}>
                    <div style={{
                      width: `${Math.min((rt / 2000) * 100, 100)}%`,
                      height: '100%',
                      background: rt < 250 ? '#4dff91' : rt < 500 ? '#ffe040' : '#ff4455',
                      borderRadius: 3,
                    }} />
                  </div>
                  <div style={{ width: 36, fontSize: 10, color: '#aaa', fontFamily: 'monospace' }}>{rt}ms</div>
                </div>
              ))}
            </div>
            {avgRT && (
              <div style={{ marginTop: 8, display: 'flex', gap: 8 }}>
                <div style={{ flex: 1, textAlign: 'center', background: 'rgba(255,255,255,0.05)', borderRadius: 6, padding: 6 }}>
                  <div style={{ fontSize: 16, fontWeight: 900, color: '#4dff91', fontFamily: 'monospace' }}>{bestRT}ms</div>
                  <div style={{ fontSize: 10, color: '#aaa' }}>Best</div>
                </div>
                <div style={{ flex: 1, textAlign: 'center', background: 'rgba(255,255,255,0.05)', borderRadius: 6, padding: 6 }}>
                  <div style={{ fontSize: 16, fontWeight: 900, color: '#ffe040', fontFamily: 'monospace' }}>{avgRT}ms</div>
                  <div style={{ fontSize: 10, color: '#aaa' }}>Average</div>
                </div>
              </div>
            )}
          </>
        ) : (
          <div style={{ fontSize: 11, color: '#555', textAlign: 'center' }}>
            No snaps yet — flip cards to play
          </div>
        )}
      </MPSection>

      <MPSection title="Human Benchmarks">
        <HBar label="Elite athlete" value={190} max={500} color="#4dff91" subtitle="~190ms" />
        <HBar label="Average human" value={250} max={500} color="#ffe040" subtitle="~250ms" />
        {avgRT && <HBar label="Your average" value={avgRT} max={500} color="#cc44ff" subtitle={`${avgRT}ms`} />}
        <div style={{ fontSize: 10, color: '#555', marginTop: 4, lineHeight: 1.5 }}>
          Visual stimulus → neural processing → motor response. ~100ms visual cortex, ~50ms motor cortex, ~100ms nerve-to-muscle.
        </div>
      </MPSection>

      <MPSection title="Score">
        <div style={{ display: 'flex', gap: 8 }}>
          <div style={{ flex: 1, textAlign: 'center', background: '#4dff9122', borderRadius: 8, padding: 8, border: '1px solid #4dff9144' }}>
            <div style={{ fontSize: 26, fontWeight: 900, color: '#4dff91', fontFamily: 'monospace' }}>{playerScore}</div>
            <div style={{ fontSize: 10, color: '#aaa' }}>You</div>
          </div>
          <div style={{ flex: 1, textAlign: 'center', background: '#ff445522', borderRadius: 8, padding: 8, border: '1px solid #ff455544' }}>
            <div style={{ fontSize: 26, fontWeight: 900, color: '#ff4455', fontFamily: 'monospace' }}>{aiScore}</div>
            <div style={{ fontSize: 10, color: '#aaa' }}>AI</div>
          </div>
        </div>
      </MPSection>
    </>
  )

  return (
    <GameLayout
      left={
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
            <div style={{ color: '#4dff91', fontSize: 16, fontWeight: 700 }}>You: {playerScore}</div>
            <div style={{ color: '#a0c0ff', fontSize: 13 }}>Deck: {deck.length}</div>
            <div style={{ color: '#ff8080', fontSize: 16, fontWeight: 700 }}>AI: {aiScore}</div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', gap: 24, margin: '16px 0' }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ color: '#666', fontSize: 11, marginBottom: 6 }}>PREVIOUS</div>
              {second ? <Card card={second} /> : <div style={{ width: 72, height: 100, borderRadius: 8, border: '2px dashed #333' }} />}
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ color: '#a0c0ff', fontSize: 11, marginBottom: 6 }}>CURRENT</div>
              {top ? <Card card={top} /> : <div style={{ width: 72, height: 100, borderRadius: 8, border: '2px dashed #333' }} />}
            </div>
          </div>

          {message && (
            <div style={{
              textAlign: 'center', padding: '10px 16px', borderRadius: 10,
              background: canSnap ? 'rgba(255,200,0,0.15)' : 'rgba(255,255,255,0.05)',
              border: canSnap ? '1px solid #ffd700' : '1px solid transparent',
              color: canSnap ? '#ffd700' : '#a0c0ff', fontSize: 14, marginBottom: 14,
            }}>
              {message}
            </div>
          )}

          <div style={{ display: 'flex', gap: 10 }}>
            {phase === 'idle' || phase === 'done' ? (
              <button onClick={start} style={btnStyle('#0f9960')}>{phase === 'done' ? 'Play Again' : 'Start Snap!'}</button>
            ) : (
              <>
                <button onClick={flip} style={btnStyle('#1d6fa4')}>Flip Card</button>
                <button onClick={snap} style={btnStyle(canSnap ? '#ff6b35' : '#444')}>SNAP!</button>
              </>
            )}
          </div>
        </div>
      }
      right={mathPanel}
    />
  )
}
