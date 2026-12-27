// Practice at Hi-Lo card counting.
import { useState, useEffect, useCallback, useRef } from 'react'
import { hiLoValue, makeDeck, shuffle } from './deck.js'
import { BigNum, btnStyle, Card, GameLayout, HBar, MPSection } from './pieces.jsx'

// ═══════════════════════════════════════════════
//  GAME: CARD COUNTER — MIT Method
// ═══════════════════════════════════════════════
const HILO_TABLE = [
  { ranks: ['2','3','4','5','6'], value: +1, label: '2 – 6', color: '#ff4455', why: 'Low cards removed = deck gets richer in 10s → good for you' },
  { ranks: ['7','8','9'],         value:  0, label: '7 – 9', color: '#ffe040', why: 'Neutral cards — no meaningful shift in deck composition' },
  { ranks: ['10','J','Q','K','A'], value: -1, label: '10, J, Q, K, A', color: '#4dff91', why: 'High cards removed = deck gets poorer in 10s → bad for you' },
]

export const CardCounterGame = () => {
  const [phase, setPhase] = useState('story')  // story | learn | practice | check | done
  const [deck, setDeck] = useState([])
  const [cardIndex, setCardIndex] = useState(0)
  const [visibleCard, setVisibleCard] = useState(null)
  const [seenCards, setSeenCards] = useState([])
  const [correctCount, setCorrectCount] = useState(0)
  const [userGuess, setUserGuess] = useState('')
  const [feedback, setFeedback] = useState(null)
  const [score, setScore] = useState({ correct: 0, total: 0 })
  const [speed, setSpeed] = useState('normal') // slow | normal | fast
  const autoRef = useRef(null)
  const CHECK_EVERY = 8

  const startPractice = () => {
    const d = shuffle(makeDeck())
    setDeck(d)
    setCardIndex(0)
    setVisibleCard(d[0])
    setSeenCards([])
    setCorrectCount(0)
    setUserGuess('')
    setFeedback(null)
    setScore({ correct: 0, total: 0 })
    setPhase('practice')
  }

  const advanceCard = useCallback((currentIndex, currentDeck, currentSeen) => {
    const card = currentDeck[currentIndex]
    const newSeen = [...currentSeen, card]
    const newCount = newSeen.reduce((s, c) => s + hiLoValue(c.rank), 0)
    setSeenCards(newSeen)
    setCorrectCount(newCount)
    const nextIdx = currentIndex + 1
    if (nextIdx >= currentDeck.length) {
      setVisibleCard(null)
      setPhase('check')
      return
    }
    setCardIndex(nextIdx)
    setVisibleCard(currentDeck[nextIdx])
    if (newSeen.length % CHECK_EVERY === 0) {
      setPhase('check')
    }
  }, [])

  useEffect(() => {
    if (phase !== 'practice') { clearInterval(autoRef.current); return }
    const delay = speed === 'slow' ? 1800 : speed === 'fast' ? 600 : 1100
    autoRef.current = setInterval(() => {
      setCardIndex(ci => {
        setDeck(d => {
          setSeenCards(s => {
            advanceCard(ci, d, s)
            return s
          })
          return d
        })
        return ci
      })
    }, delay)
    return () => clearInterval(autoRef.current)
  }, [phase, speed, advanceCard])

  const submitGuess = () => {
    const guess = parseInt(userGuess, 10)
    if (isNaN(guess)) return
    const isCorrect = guess === correctCount
    setScore(s => ({ correct: s.correct + (isCorrect ? 1 : 0), total: s.total + 1 }))
    setFeedback({ correct: isCorrect, guess, correctCount })
    setUserGuess('')
    setTimeout(() => {
      setFeedback(null)
      if (cardIndex >= deck.length) { setPhase('done'); return }
      setPhase('practice')
    }, 1400)
  }

  const accuracy = score.total > 0 ? Math.round((score.correct / score.total) * 100) : null
  const trueCount = seenCards.length > 0 ? (correctCount / Math.max(1, (52 - seenCards.length) / 52)).toFixed(1) : '0'
  const countColor = correctCount > 2 ? '#4dff91' : correctCount < -2 ? '#ff4455' : '#ffe040'
  const lastCard = seenCards[seenCards.length - 1]

  const mathPanel = (
    <>
      <MPSection title="Hi-Lo Counting System">
        {HILO_TABLE.map(row => (
          <div key={row.label} style={{ background: 'rgba(255,255,255,0.04)', borderRadius: 6, padding: '7px 10px', marginBottom: 4 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 13, color: '#ddd', fontFamily: 'monospace', fontWeight: 700 }}>{row.label}</span>
              <span style={{ fontSize: 20, fontWeight: 900, color: row.color, fontFamily: 'monospace' }}>
                {row.value > 0 ? '+1' : row.value < 0 ? '−1' : '0'}
              </span>
            </div>
            <div style={{ fontSize: 10, color: '#555', marginTop: 3, lineHeight: 1.4 }}>{row.why}</div>
          </div>
        ))}
      </MPSection>

      {seenCards.length > 0 && (
        <>
          <MPSection title="Running Count">
            <BigNum
              value={correctCount >= 0 ? `+${correctCount}` : correctCount}
              label={correctCount > 2 ? '🔥 Deck is HOT — bet more' : correctCount < -2 ? '❄️ Deck is COLD — bet less' : '😐 Neutral deck'}
              color={countColor}
              formula={`True Count = ${trueCount} (RC ÷ decks left)`}
            />
          </MPSection>

          <MPSection title="What This Means">
            <div style={{ fontSize: 12, color: '#aaa', lineHeight: 1.7 }}>
              {correctCount >= 3 && <>
                <div style={{ color: '#4dff91', fontWeight: 700, marginBottom: 4 }}>Raise your bet!</div>
                The deck has more 10s and Aces than usual. You're more likely to hit 21 and the dealer is more likely to bust on forced hits.
              </>}
              {correctCount <= -3 && <>
                <div style={{ color: '#ff4455', fontWeight: 700, marginBottom: 4 }}>Bet minimum.</div>
                The deck has been stripped of high cards. 10s and Aces are scarce — blackjacks are unlikely.
              </>}
              {correctCount > -3 && correctCount < 3 && <>
                <div style={{ color: '#ffe040', fontWeight: 700, marginBottom: 4 }}>Neutral — play basic strategy.</div>
                The deck composition is roughly even. No significant edge either way.
              </>}
            </div>
          </MPSection>

          {lastCard && (
            <MPSection title="Last Card Seen">
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ fontFamily: 'monospace', fontSize: 20, fontWeight: 900, color: '#fff' }}>
                  {lastCard.rank}{lastCard.suit}
                </div>
                <div style={{ fontSize: 22, fontWeight: 900, color: hiLoValue(lastCard.rank) > 0 ? '#ff4455' : hiLoValue(lastCard.rank) < 0 ? '#4dff91' : '#ffe040' }}>
                  {hiLoValue(lastCard.rank) > 0 ? '+1' : hiLoValue(lastCard.rank) < 0 ? '−1' : '0'}
                </div>
              </div>
            </MPSection>
          )}

          <MPSection title="Progress">
            <HBar label="Cards seen" value={seenCards.length} max={52} color="#4dd0ff" />
            {accuracy !== null && <HBar label="Count accuracy" value={score.correct} max={score.total} color="#4dff91" subtitle={`${accuracy}%`} />}
          </MPSection>
        </>
      )}
    </>
  )

  // ── STORY SCREEN ──
  if (phase === 'story') return (
    <GameLayout
      left={
        <div style={{ maxWidth: 580 }}>
          <div style={{ background: 'rgba(77,208,255,0.06)', border: '1px solid rgba(77,208,255,0.2)', borderRadius: 12, padding: '18px 20px', marginBottom: 20 }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: '#4dd0ff', letterSpacing: 2, marginBottom: 10 }}>THE TRUE STORY</div>
            <div style={{ fontSize: 14, color: '#c0d8f0', lineHeight: 1.8 }}>
              In the 1990s, a group of MIT students and a maths professor formed a secret blackjack team.
              They trained obsessively in card counting — a legal but casino-banned technique — and took
              Las Vegas casinos for <strong style={{ color: '#ffe040' }}>millions of dollars</strong>.
              Their story became the book <em>"Bringing Down the House"</em> and the 2008 film <strong style={{ color: '#4dff91' }}>21</strong>.
            </div>
          </div>

          <div style={{ fontSize: 14, fontWeight: 700, color: '#fff', marginBottom: 12 }}>How did they do it?</div>
          <div style={{ fontSize: 13, color: '#a0b8d0', lineHeight: 1.8, marginBottom: 20 }}>
            They used the <strong style={{ color: '#4dd0ff' }}>Hi-Lo counting system</strong> — the same one you'll learn here.
            The idea is simple: a deck rich in 10s and Aces favours the <em>player</em>, not the house.
            By tracking which cards have been played, you know when the remaining deck is in your favour
            and you raise your bet. When it's not, you bet the minimum.
          </div>

          <div style={{ fontSize: 14, fontWeight: 700, color: '#fff', marginBottom: 12 }}>The three rules:</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 24 }}>
            {HILO_TABLE.map(row => (
              <div key={row.label} style={{ display: 'flex', alignItems: 'center', gap: 14, background: 'rgba(255,255,255,0.04)', borderRadius: 8, padding: '10px 14px' }}>
                <div style={{ fontSize: 22, fontWeight: 900, color: row.color, fontFamily: 'monospace', width: 36, textAlign: 'center' }}>
                  {row.value > 0 ? '+1' : row.value < 0 ? '−1' : '0'}
                </div>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: '#fff' }}>{row.label}</div>
                  <div style={{ fontSize: 11, color: '#666', marginTop: 2 }}>{row.why}</div>
                </div>
              </div>
            ))}
          </div>

          <div style={{ fontSize: 13, color: '#888', marginBottom: 20, lineHeight: 1.7 }}>
            You start at <strong style={{ color: '#fff' }}>0</strong>. Every card you see, adjust your count.
            At the end of each batch, you'll be asked: <em>"What is your count?"</em>
            <br />Count above <strong style={{ color: '#4dff91' }}>+3</strong>? The MIT team would bet big.
            Below <strong style={{ color: '#ff4455' }}>−3</strong>? Bet the table minimum and wait.
          </div>

          <div style={{ display: 'flex', gap: 10 }}>
            <button onClick={() => setPhase('learn')} style={btnStyle('#1d6fa4')}>Study the System First</button>
            <button onClick={startPractice} style={btnStyle('#0f9960')}>I Got It — Start Counting</button>
          </div>
        </div>
      }
      right={mathPanel}
    />
  )

  // ── LEARN SCREEN ──
  if (phase === 'learn') return (
    <GameLayout
      left={
        <div style={{ maxWidth: 560 }}>
          <div style={{ fontSize: 15, fontWeight: 700, color: '#4dd0ff', marginBottom: 16 }}>Quick Reference — memorise this</div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginBottom: 24 }}>
            {['2','3','4','5','6','7','8','9','10','J','Q','K','A'].map(r => {
              const v = hiLoValue(r)
              const col = v > 0 ? '#ff4455' : v < 0 ? '#4dff91' : '#ffe040'
              return (
                <div key={r} style={{ background: col + '18', border: `1px solid ${col}55`, borderRadius: 8, padding: '10px 0', textAlign: 'center' }}>
                  <div style={{ fontSize: 18, fontWeight: 900, color: '#fff', fontFamily: 'monospace' }}>{r}</div>
                  <div style={{ fontSize: 16, fontWeight: 900, color: col, marginTop: 4 }}>{v > 0 ? '+1' : v < 0 ? '−1' : '0'}</div>
                </div>
              )
            })}
          </div>

          <div style={{ background: 'rgba(255,224,64,0.08)', border: '1px solid rgba(255,224,64,0.2)', borderRadius: 10, padding: '14px 18px', marginBottom: 20 }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: '#ffe040', marginBottom: 8 }}>The MIT betting rule:</div>
            <div style={{ fontSize: 13, color: '#c0d0a0', lineHeight: 1.8 }}>
              Running Count &gt; +3 → <strong style={{ color: '#4dff91' }}>Bet big</strong> (deck favours you)<br />
              Running Count &lt; −3 → <strong style={{ color: '#ff4455' }}>Bet minimum</strong> (house has edge)<br />
              True Count = Running Count ÷ Decks remaining
            </div>
          </div>

          <button onClick={startPractice} style={btnStyle('#0f9960')}>Start Counting Practice →</button>
        </div>
      }
      right={mathPanel}
    />
  )

  // ── PRACTICE / CHECK / DONE SCREENS ──
  return (
    <GameLayout
      left={
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div style={{ color: '#a0c0ff', fontSize: 13 }}>
              Card <strong style={{ color: '#fff' }}>{seenCards.length}</strong> / 52
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              {['slow','normal','fast'].map(s => (
                <button key={s} onClick={() => setSpeed(s)}
                  style={{ ...btnStyle(speed === s ? '#7c3aed' : '#1a1a3e'), padding: '5px 10px', fontSize: 11, border: speed === s ? 'none' : '1px solid #333' }}>
                  {s}
                </button>
              ))}
              <button onClick={() => setPhase('story')} style={{ ...btnStyle('#333'), padding: '5px 10px', fontSize: 11 }}>
                Rules
              </button>
            </div>
          </div>

          {/* Card display */}
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 140, marginBottom: 16 }}>
            {visibleCard
              ? <Card card={visibleCard} />
              : <div style={{ width: 72, height: 100, borderRadius: 8, border: '2px dashed #333', opacity: 0.3 }} />
            }
          </div>

          {/* Recent cards trail */}
          {seenCards.length > 0 && (
            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: 16 }}>
              {seenCards.slice(-12).map((c, i) => {
                const v = hiLoValue(c.rank)
                const col = v > 0 ? '#ff4455' : v < 0 ? '#4dff91' : '#ffe040'
                return (
                  <div key={i} style={{ fontSize: 11, fontFamily: 'monospace', color: col, background: col + '18', borderRadius: 4, padding: '2px 5px' }}>
                    {c.rank} <span style={{ opacity: 0.5 }}>{v > 0 ? '+1' : v < 0 ? '−1' : '0'}</span>
                  </div>
                )
              })}
            </div>
          )}

          {/* CHECK phase */}
          {phase === 'check' && (
            <div style={{ background: 'rgba(255,224,64,0.08)', border: '1px solid rgba(255,224,64,0.3)', borderRadius: 10, padding: '16px 18px' }}>
              <div style={{ color: '#ffe040', fontWeight: 700, fontSize: 14, marginBottom: 12 }}>
                🎲 Count check — what is your running count?
              </div>
              {feedback ? (
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 22, fontWeight: 900, color: feedback.correct ? '#4dff91' : '#ff4455' }}>
                    {feedback.correct ? '✓ Correct!' : '✗ Wrong'}
                  </div>
                  {!feedback.correct && (
                    <div style={{ fontSize: 13, color: '#aaa', marginTop: 8 }}>
                      You said <strong style={{ color: '#ff4455' }}>{feedback.guess}</strong> — correct was <strong style={{ color: '#4dff91' }}>{feedback.correctCount > 0 ? `+${feedback.correctCount}` : feedback.correctCount}</strong>
                    </div>
                  )}
                </div>
              ) : (
                <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <input
                    type="number"
                    value={userGuess}
                    onChange={e => setUserGuess(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && submitGuess()}
                    autoFocus
                    placeholder="e.g. +3 or −2"
                    style={{
                      background: '#0d1525', border: '1.5px solid #4dd0ff66', borderRadius: 8,
                      color: '#fff', fontSize: 20, padding: '8px 14px', width: 140,
                      fontFamily: 'monospace', outline: 'none',
                    }}
                  />
                  <button onClick={submitGuess} disabled={userGuess === ''} style={btnStyle('#7c3aed', userGuess === '')}>
                    Submit
                  </button>
                </div>
              )}
            </div>
          )}

          {phase === 'done' && (
            <div>
              <div style={{ fontSize: 20, fontWeight: 800, color: '#4dff91', marginBottom: 8 }}>Full deck complete!</div>
              <div style={{ fontSize: 14, color: '#a0c0ff', marginBottom: 6 }}>
                Accuracy: <strong style={{ color: accuracy >= 80 ? '#4dff91' : '#ff4455', fontSize: 22 }}>{accuracy}%</strong>
              </div>
              <div style={{ fontSize: 13, color: '#888', marginBottom: 20, lineHeight: 1.7 }}>
                {accuracy >= 90 && 'Casino-level counting. The MIT team would recruit you.'}
                {accuracy >= 70 && accuracy < 90 && 'Solid. Keep practicing — speed comes with repetition.'}
                {accuracy < 70 && 'Keep at it. Focus on 10s and Aces pulling the count down.'}
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button onClick={startPractice} style={btnStyle('#0f9960')}>Practice Again</button>
                <button onClick={() => setPhase('learn')} style={btnStyle('#1d6fa4')}>Review Rules</button>
              </div>
            </div>
          )}
        </div>
      }
      right={mathPanel}
    />
  )
}
