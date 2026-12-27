// Go Fish: remembering what others asked for.
import { useState } from 'react'
import { makeDeck, shuffle, sleep } from './deck.js'
import { BigNum, btnStyle, Card, Formula, GameLayout, HBar, MPSection } from './pieces.jsx'

// ═══════════════════════════════════════════════
//  GAME: GO FISH
// ═══════════════════════════════════════════════
export const GoFishGame = () => {
  const [playerHand, setPlayerHand] = useState([])
  const [aiHand, setAiHand] = useState([])
  const [pond, setPond] = useState([])
  const [playerBooks, setPlayerBooks] = useState([])
  const [aiBooks, setAiBooks] = useState([])
  const [turn, setTurn] = useState('player')
  const [log, setLog] = useState([])
  const [phase, setPhase] = useState('idle')
  const [selected, setSelected] = useState(null)
  const [busy, setBusy] = useState(false)

  const addLog = (msg) => setLog(l => [msg, ...l].slice(0, 8))

  const checkBooks = (hand) => {
    const counts = {}
    for (const c of hand) counts[c.rank] = (counts[c.rank] || 0) + 1
    const books = Object.keys(counts).filter(r => counts[r] === 4)
    const filtered = hand.filter(c => !books.includes(c.rank))
    return { books, filtered }
  }

  const startGame = () => {
    const d = shuffle(makeDeck())
    const ph = d.slice(0, 7), ah = d.slice(7, 14), p = d.slice(14)
    const { books: pb, filtered: pf } = checkBooks(ph)
    const { books: ab, filtered: af } = checkBooks(ah)
    setPlayerHand(pf); setAiHand(af); setPond(p)
    setPlayerBooks(pb); setAiBooks(ab); setTurn('player')
    setLog(['Game started! Select a rank and ask the AI.']); setPhase('playing')
    setSelected(null); setBusy(false)
  }

  const askAI = async () => {
    if (!selected || turn !== 'player' || busy) return
    setBusy(true)
    const aiHasCard = aiHand.filter(c => c.rank === selected)
    let ph = [...playerHand], ah = [...aiHand], p = [...pond]

    if (aiHasCard.length > 0) {
      ph = [...ph, ...aiHasCard]; ah = ah.filter(c => c.rank !== selected)
      addLog(`AI had ${aiHasCard.length}x ${selected}! You got them.`)
    } else {
      if (p.length > 0) {
        const [drawn, ...rest] = p; ph = [...ph, drawn]; p = rest
        addLog(`Go Fish! You drew ${drawn.rank}${drawn.suit}.`)
      } else addLog('Go Fish! Pond is empty.')
    }

    const { books: pb, filtered: pf } = checkBooks(ph)
    const newPBooks = [...playerBooks, ...pb]
    setPlayerBooks(newPBooks); setPlayerHand(pf); setAiHand(ah); setPond(p); setSelected(null)

    if (pf.length === 0 && ah.length === 0) {
      setPhase('done')
      addLog(`Game over! You: ${newPBooks.length} books, AI: ${aiBooks.length} books.`)
      setBusy(false); return
    }

    setTurn('ai'); setBusy(false)
    await sleep(800)
    if (ah.length === 0) { setTurn('player'); return }
    const aiTarget = ah[Math.floor(Math.random() * ah.length)].rank
    const playerHas = pf.filter(c => c.rank === aiTarget)
    let newPh = [...pf], newAh = [...ah]

    if (playerHas.length > 0) {
      newAh = [...newAh, ...playerHas]; newPh = newPh.filter(c => c.rank !== aiTarget)
      addLog(`AI asks for ${aiTarget} — you had ${playerHas.length}! AI took them.`)
    } else {
      if (p.length > 0) {
        const [drawn, ...rest] = p; newAh = [...newAh, drawn]; setPond(rest)
        addLog(`AI asks for ${aiTarget} — Go Fish! AI drew.`)
      } else addLog(`AI asks for ${aiTarget} — Go Fish! Pond empty.`)
    }

    const { books: ab, filtered: af } = checkBooks(newAh)
    setAiBooks(prev => [...prev, ...ab]); setPlayerHand(newPh); setAiHand(af); setTurn('player')
  }

  // Rank counts: how many of each rank are in the pond (unknown)
  const pondRankProbs = () => {
    if (!selected) return {}
    // P(AI has ≥1 of rank) based on known info
    const inMyHand = playerHand.filter(c => c.rank === selected).length
    const inBooks = (playerBooks.includes(selected) ? 4 : 0) + (aiBooks.includes(selected) ? 4 : 0)
    const knownOut = inMyHand + inBooks
    const remaining = Math.max(4 - knownOut, 0)
    const unknownCards = aiHand.length + pond.length
    // Hypergeometric: P(AI has ≥1) = 1 - C(unknownCards-remaining, aiHand.length)/C(unknownCards, aiHand.length)
    // Approximate with binomial
    const pNone = unknownCards > 0 ? Math.pow(1 - remaining / unknownCards, aiHand.length) : 1
    return { remaining, pAtLeastOne: Math.round((1 - pNone) * 100) }
  }

  const rankInfo = pondRankProbs()

  // Count each rank in player hand for display
  const playerRankCounts = {}
  for (const c of playerHand) playerRankCounts[c.rank] = (playerRankCounts[c.rank] || 0) + 1

  const mathPanel = (
    <>
      <MPSection title="AI Has Your Rank?">
        {selected ? (
          <>
            <div style={{ textAlign: 'center', padding: '8px 0' }}>
              <div style={{ fontSize: 13, color: '#aaa', marginBottom: 6 }}>P(AI has at least 1 <strong style={{ color: '#ffd700' }}>{selected}</strong>)</div>
              <BigNum
                value={`${rankInfo.pAtLeastOne ?? 0}%`}
                label="probability"
                color={rankInfo.pAtLeastOne > 50 ? '#4dff91' : '#ff4455'}
              />
            </div>
            <Formula text={`${4 - (playerHand.filter(c=>c.rank===selected).length)} cards of ${selected} not in your hand\nDistributed among AI (${aiHand.length} cards) + pond`} />
          </>
        ) : (
          <div style={{ fontSize: 11, color: '#555', textAlign: 'center' }}>
            Select a rank from your hand to see AI probability
          </div>
        )}
      </MPSection>

      <MPSection title="Your Hand Analysis">
        {Object.entries(playerRankCounts).sort((a,b) => b[1]-a[1]).map(([rank, cnt]) => {
          const total4 = 4
          const color = cnt >= 3 ? '#4dff91' : cnt === 2 ? '#ffe040' : '#a0c0ff'
          return (
            <HBar key={rank} label={`${rank}s`} value={cnt} max={total4} color={color} subtitle={`${cnt}/4`} />
          )
        })}
      </MPSection>

      <MPSection title="Pond & Books">
        <div style={{ display: 'flex', gap: 8 }}>
          <div style={{ flex: 1, textAlign: 'center', background: 'rgba(255,255,255,0.05)', borderRadius: 6, padding: 8 }}>
            <div style={{ fontSize: 20, fontWeight: 900, color: '#4dd0ff', fontFamily: 'monospace' }}>{pond.length}</div>
            <div style={{ fontSize: 10, color: '#aaa' }}>Pond cards</div>
          </div>
          <div style={{ flex: 1, textAlign: 'center', background: 'rgba(255,255,255,0.05)', borderRadius: 6, padding: 8 }}>
            <div style={{ fontSize: 20, fontWeight: 900, color: '#4dff91', fontFamily: 'monospace' }}>{playerBooks.length}</div>
            <div style={{ fontSize: 10, color: '#aaa' }}>Your books</div>
          </div>
          <div style={{ flex: 1, textAlign: 'center', background: 'rgba(255,255,255,0.05)', borderRadius: 6, padding: 8 }}>
            <div style={{ fontSize: 20, fontWeight: 900, color: '#ff4455', fontFamily: 'monospace' }}>{aiBooks.length}</div>
            <div style={{ fontSize: 10, color: '#aaa' }}>AI books</div>
          </div>
        </div>
      </MPSection>

      <MPSection title="Strategy Tip">
        <div style={{ fontSize: 11, color: '#aaa', lineHeight: 1.6 }}>
          Ask for ranks where you already hold 2-3 copies — fewer cards of that rank remain, concentrated in fewer unknown locations, so P(AI has one) is higher.
        </div>
        <Formula text={`P(AI has rank) ∝ remaining_of_rank / unknown_cards`} />
      </MPSection>
    </>
  )

  return (
    <GameLayout
      left={
        <div>
          {phase !== 'idle' && (
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12, color: '#a0c0ff', fontSize: 13 }}>
              <span>Your books: <strong style={{ color: '#4dff91' }}>{playerBooks.length}</strong> [{playerBooks.join(', ')}]</span>
              <span>AI books: <strong style={{ color: '#ff8080' }}>{aiBooks.length}</strong></span>
            </div>
          )}

          <div style={{ color: '#a0c0ff', fontSize: 12, marginBottom: 8, letterSpacing: 1 }}>
            YOUR HAND ({playerHand.length} cards)
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', minHeight: 80, marginBottom: 14 }}>
            {playerHand.map(c => (
              <Card key={c.id} card={c} small selected={selected === c.rank}
                onClick={() => phase === 'playing' && turn === 'player' && setSelected(c.rank)} />
            ))}
          </div>

          <div style={{ marginBottom: 12 }}>
            <div style={{ color: '#a0c0ff', fontSize: 12, marginBottom: 6 }}>POND: {pond.length} cards</div>
            <div style={{ display: 'flex', gap: 4 }}>
              {Array.from({ length: Math.min(pond.length, 8) }).map((_, i) => (
                <Card key={i} card={{ suit: '♠', rank: 'A' }} faceDown small style={{ opacity: 0.5 + i * 0.05 }} />
              ))}
              {pond.length > 8 && <span style={{ color: '#666', fontSize: 12, alignSelf: 'center' }}>+{pond.length - 8} more</span>}
            </div>
          </div>

          <div style={{ background: 'rgba(0,0,0,0.3)', borderRadius: 10, padding: 10, marginBottom: 12, minHeight: 80 }}>
            {log.map((l, i) => (
              <div key={i} style={{ color: i === 0 ? '#ffd700' : '#666', fontSize: 12, marginBottom: 2 }}>{l}</div>
            ))}
          </div>

          {selected && turn === 'player' && (
            <div style={{ marginBottom: 10, color: '#e0e0ff', fontSize: 13 }}>
              Asking for: <strong style={{ color: '#ffd700' }}>{selected}</strong>
              <button onClick={() => setSelected(null)} style={{ marginLeft: 8, background: 'none', border: 'none', color: '#888', cursor: 'pointer' }}>x</button>
            </div>
          )}

          <div style={{ display: 'flex', gap: 10 }}>
            {phase === 'idle' || phase === 'done' ? (
              <button onClick={startGame} style={btnStyle('#0f9960')}>{phase === 'done' ? 'Play Again' : 'Start Game'}</button>
            ) : (
              <button onClick={askAI} disabled={!selected || turn !== 'player' || busy}
                style={btnStyle(selected && turn === 'player' ? '#1d6fa4' : '#333', !selected || turn !== 'player' || busy)}>
                {turn === 'player' ? (selected ? `Ask for ${selected}s` : 'Select a rank') : 'AI thinking...'}
              </button>
            )}
          </div>
        </div>
      }
      right={mathPanel}
    />
  )
}
