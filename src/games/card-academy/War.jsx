// War: what a game of pure chance looks like.
import { useState } from 'react'
import { makeDeck, RANK_VALUES, shuffle } from './deck.js'
import { btnStyle, Card, Formula, GameLayout, HBar, MPSection } from './pieces.jsx'

// ═══════════════════════════════════════════════
//  GAME: WAR
// ═══════════════════════════════════════════════
export const WarGame = () => {
  const [playerDeck, setPlayerDeck] = useState([])
  const [aiDeck, setAiDeck] = useState([])
  const [playerCard, setPlayerCard] = useState(null)
  const [aiCard, setAiCard] = useState(null)
  const [warPile, setWarPile] = useState([])
  const [message, setMessage] = useState('')
  const [phase, setPhase] = useState('idle')
  const [roundNum, setRoundNum] = useState(0)
  const [playerWins, setPlayerWins] = useState(0)
  const [aiWins, setAiWins] = useState(0)
  const [tieCount, setTieCount] = useState(0)
  const [winHistory, setWinHistory] = useState([]) // 'p' | 'a' | 't'

  const startGame = () => {
    const d = shuffle(makeDeck())
    setPlayerDeck(d.slice(0, 26))
    setAiDeck(d.slice(26))
    setPlayerCard(null); setAiCard(null); setWarPile([])
    setMessage("Click 'Flip Card' to battle!")
    setPhase('playing'); setRoundNum(0)
    setPlayerWins(0); setAiWins(0); setTieCount(0)
    setWinHistory([])
  }

  const flip = () => {
    if (phase !== 'playing') return
    if (playerDeck.length === 0 || aiDeck.length === 0) {
      setMessage(playerDeck.length === 0 ? 'AI wins the war!' : 'You win the war!')
      setPhase('done'); return
    }
    const [pc, ...pd] = playerDeck, [ac, ...ad] = aiDeck
    setPlayerCard(pc); setAiCard(ac); setRoundNum(r => r + 1)
    const pv = RANK_VALUES[pc.rank], av = RANK_VALUES[ac.rank]

    if (pv > av) {
      const won = [...warPile, pc, ac]
      setPlayerDeck([...pd, ...shuffle(won)]); setAiDeck(ad); setWarPile([])
      setMessage(`You win! ${pc.rank} beats ${ac.rank}. +${won.length} cards`)
      setPlayerWins(w => w + 1)
      setWinHistory(h => [...h, 'p'])
    } else if (av > pv) {
      const won = [...warPile, pc, ac]
      setAiDeck([...ad, ...shuffle(won)]); setPlayerDeck(pd); setWarPile([])
      setMessage(`AI wins! ${ac.rank} beats ${pc.rank}. AI +${won.length} cards`)
      setAiWins(w => w + 1)
      setWinHistory(h => [...h, 'a'])
    } else {
      setWarPile(w => [...w, pc, ac])
      setMessage(`WAR! Both played ${pc.rank}. ${warPile.length + 2} cards at stake!`)
      setPlayerDeck(pd); setAiDeck(ad)
      setTieCount(t => t + 1)
      setWinHistory(h => [...h, 't'])
    }
  }

  const totalRounds = playerWins + aiWins + tieCount
  const pWinPct = totalRounds > 0 ? Math.round((playerWins / totalRounds) * 100) : 50
  const aWinPct = totalRounds > 0 ? Math.round((aiWins / totalRounds) * 100) : 50

  // Theoretical win probability based on card counts
  const playerCardShare = Math.round(((playerDeck.length) / Math.max(playerDeck.length + aiDeck.length, 1)) * 100)

  const mathPanel = (
    <>
      <MPSection title="Win Probability Curve">
        <HBar label="Your card share" value={playerCardShare} max={100} color="#4dff91" subtitle={`${playerCardShare}%`} />
        <HBar label="AI card share" value={100 - playerCardShare} max={100} color="#ff4455" subtitle={`${100 - playerCardShare}%`} />
        <Formula text={`P(you win) ≈ your_cards / total_cards`} />
        <div style={{ fontSize: 11, color: '#aaa', marginTop: 4, lineHeight: 1.5 }}>
          In War, your win probability is directly proportional to your card share.
        </div>
      </MPSection>

      <MPSection title="Round Statistics">
        <HBar label="You won" value={playerWins} max={Math.max(totalRounds, 1)} color="#4dff91" subtitle={`${pWinPct}%`} />
        <HBar label="AI won" value={aiWins} max={Math.max(totalRounds, 1)} color="#ff4455" subtitle={`${aWinPct}%`} />
        <HBar label="Wars (ties)" value={tieCount} max={Math.max(totalRounds, 1)} color="#ffe040" subtitle={tieCount.toString()} />
        <div style={{ fontSize: 10, color: '#555', marginTop: 2 }}>
          P(tie on any flip) = 3/51 ≈ 5.9% (3 matching ranks remain)
        </div>
      </MPSection>

      <MPSection title="Card Balance">
        <div style={{ position: 'relative', height: 18, borderRadius: 6, overflow: 'hidden', background: '#ff445544' }}>
          <div style={{
            position: 'absolute', left: 0, top: 0,
            width: `${playerCardShare}%`,
            height: '100%',
            background: 'linear-gradient(90deg, #4dff91, #00c4ff)',
            borderRadius: '6px 0 0 6px',
            transition: 'width 0.4s',
          }} />
          <div style={{
            position: 'absolute', width: '100%', top: 0, left: 0, height: '100%',
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            padding: '0 8px', fontSize: 10, fontWeight: 700, color: '#000',
          }}>
            <span>You: {playerDeck.length}</span>
            <span>AI: {aiDeck.length}</span>
          </div>
        </div>
      </MPSection>

      {warPile.length > 0 && (
        <MPSection title="War Pile">
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 28, fontWeight: 900, color: '#ff6b35', fontFamily: 'monospace' }}>{warPile.length}</div>
            <div style={{ fontSize: 11, color: '#aaa' }}>cards at stake</div>
          </div>
          <Formula text={`P(war) = remaining_matches / remaining_cards`} />
        </MPSection>
      )}

      <MPSection title="Recent Rounds">
        <div style={{ display: 'flex', gap: 3, flexWrap: 'wrap' }}>
          {winHistory.slice(-20).map((r, i) => (
            <div key={i} style={{
              width: 14, height: 14, borderRadius: 3,
              background: r === 'p' ? '#4dff91' : r === 'a' ? '#ff4455' : '#ffe040',
              opacity: 0.8,
            }} />
          ))}
        </div>
        <div style={{ fontSize: 10, color: '#555', marginTop: 4 }}>
          Green=you won, Red=AI won, Yellow=war
        </div>
      </MPSection>

      <MPSection title="Gambler's Ruin">
        <div style={{ fontSize: 11, color: '#aaa', lineHeight: 1.6 }}>
          Even with exactly 50/50 odds, one player always eventually wins all cards. Expected game length scales as O(n²) — with 26 cards each, expect ~676 rounds. The initial shuffle determines the entire outcome.
        </div>
        <Formula text={`E[rounds] ≈ n² where n = cards/player`} />
      </MPSection>
    </>
  )

  return (
    <GameLayout
      left={
        <div>
          {phase !== 'idle' && (
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 14 }}>
              <div style={{ color: '#a0c0ff', fontSize: 13 }}>Your cards: <strong style={{ color: '#4dff91' }}>{playerDeck.length}</strong></div>
              <div style={{ color: '#e0e0ff', fontSize: 13 }}>Round {roundNum}</div>
              <div style={{ color: '#a0c0ff', fontSize: 13 }}>AI cards: <strong style={{ color: '#ff8080' }}>{aiDeck.length}</strong></div>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 40, minHeight: 120, margin: '16px 0' }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ color: '#a0c0ff', fontSize: 11, marginBottom: 6, letterSpacing: 1 }}>YOU</div>
              {playerCard ? <Card card={playerCard} /> : <div style={{ width: 72, height: 100, borderRadius: 8, border: '2px dashed #444', opacity: 0.4 }} />}
            </div>
            <div style={{ color: '#ffd700', fontSize: 24, fontWeight: 700 }}>VS</div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ color: '#ff8080', fontSize: 11, marginBottom: 6, letterSpacing: 1 }}>AI</div>
              {aiCard ? <Card card={aiCard} /> : <div style={{ width: 72, height: 100, borderRadius: 8, border: '2px dashed #444', opacity: 0.4 }} />}
            </div>
          </div>

          {warPile.length > 0 && (
            <div style={{ textAlign: 'center', color: '#ff6b35', fontWeight: 700, marginBottom: 8 }}>
              WAR — {warPile.length} cards at stake!
            </div>
          )}

          {message && (
            <div style={{ textAlign: 'center', color: '#ffd700', fontSize: 14, margin: '8px 0 14px', minHeight: 20 }}>
              {message}
            </div>
          )}

          <div style={{ display: 'flex', gap: 10 }}>
            {phase === 'idle' || phase === 'done' ? (
              <button onClick={startGame} style={btnStyle('#0f9960')}>{phase === 'done' ? 'Play Again' : 'Start Game'}</button>
            ) : (
              <button onClick={flip} style={btnStyle('#1d6fa4')}>Flip Card</button>
            )}
          </div>
        </div>
      }
      right={mathPanel}
    />
  )
}
