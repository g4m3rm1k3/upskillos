import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { BlackjackGame } from './Blackjack.jsx'
import { CardCounterGame } from './CardCounter.jsx'
import { CribbageGame } from './Cribbage.jsx'
import { GoFishGame } from './GoFish.jsx'
import { HigherLowerGame } from './HigherLower.jsx'
import { SnapGame } from './Snap.jsx'
import { WarGame } from './War.jsx'

// ═══════════════════════════════════════════════
//  GAME MENU CONFIG
// ═══════════════════════════════════════════════
const CARD_GAMES = [
  {
    id: 'blackjack',
    name: 'Blackjack',
    emoji: '21',
    stem: 'Probability & Card Counting',
    desc: 'Beat the dealer to 21. Live deck composition, Hi-Lo count, bust probabilities, and basic strategy.',
    color: '#1d6fa4',
    component: BlackjackGame,
  },
  {
    id: 'cardcounter',
    name: 'Card Counter',
    emoji: '#',
    stem: 'Hi-Lo System Training',
    desc: 'Cards flip one at a time. Maintain your running count and submit it for scoring. Track accuracy over time.',
    color: '#cc44ff',
    component: CardCounterGame,
  },
  {
    id: 'hilo',
    name: 'Higher / Lower',
    emoji: '%',
    stem: 'Statistics & Bayesian Reasoning',
    desc: 'Guess if the next card is higher or lower. Live probabilities, deck histogram, streak odds.',
    color: '#7c3aed',
    component: HigherLowerGame,
  },
  {
    id: 'war',
    name: 'War',
    emoji: 'W',
    stem: "Gambler's Ruin",
    desc: "Battle the AI round by round. Watch the win probability curve shift as the card balance changes.",
    color: '#c0392b',
    component: WarGame,
  },
  {
    id: 'gofish',
    name: 'Go Fish',
    emoji: 'G',
    stem: 'Conditional Probability',
    desc: 'Collect sets of 4. Math panel shows P(AI has your rank) in real time based on remaining cards.',
    color: '#0f9960',
    component: GoFishGame,
  },
  {
    id: 'snap',
    name: 'Snap!',
    emoji: 'S',
    stem: 'Reaction Time & Neuroscience',
    desc: 'Match cards before the AI. Reaction time chart updates live. See how you compare to human benchmarks.',
    color: '#f39c12',
    component: SnapGame,
  },
  {
    id: 'cribbage',
    name: 'Cribbage',
    emoji: '📊',
    stem: 'Combinatorics & Scoring',
    desc: 'The classic 2-player card game built on combinatorics — count 15s, pairs, runs, and race to 121 on the board.',
    color: '#0f9960',
    component: CribbageGame,
  },
]

// ═══════════════════════════════════════════════
//  MAIN COMPONENT
// ═══════════════════════════════════════════════
export default function CardAcademy() {
  const [activeGame, setActiveGame] = useState(null)
  const game = CARD_GAMES.find(g => g.id === activeGame)
  const GameComponent = game?.component

  useEffect(() => {
    document.title = activeGame ? `${game?.name} — Card Academy` : 'Card Academy — UpSkillOS'
    return () => { document.title = 'UpSkillOS' }
  }, [activeGame, game?.name])

  return (
    <div style={{
      height: '100vh',
      overflow: 'hidden',
      display: 'flex',
      flexDirection: 'column',
      background: 'transparent',
      fontFamily: "'Segoe UI', system-ui, sans-serif",
      color: '#e0e0ff',
    }}>
      {/* Header */}
      <div style={{
        background: 'rgba(255,255,255,0.03)',
        borderBottom: '1px solid rgba(255,255,255,0.08)',
        padding: '16px 24px',
        display: 'flex', alignItems: 'center', gap: 14,
      }}>
        <div style={{
          width: 44, height: 44, borderRadius: 12,
          background: 'linear-gradient(135deg, #1d6fa4, #7c3aed)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 18, fontWeight: 900, color: '#fff', fontFamily: 'monospace',
        }}>
          CA
        </div>
        <div>
          <div style={{ fontSize: 20, fontWeight: 800, letterSpacing: 0.5, color: '#fff' }}>
            The Mathematician's Guide to Cards
          </div>
          <div style={{ fontSize: 12, color: '#7070aa', letterSpacing: 1 }}>LEARN PROBABILITY & MATH THROUGH PLAY</div>
        </div>
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
          {activeGame && (
            <button onClick={() => setActiveGame(null)} style={{
              background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: 8,
              color: '#a0c0ff', cursor: 'pointer', padding: '8px 14px', fontSize: 13, fontWeight: 600,
            }}>
              Menu
            </button>
          )}
          <Link to="/games" style={{
            background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.12)',
            borderRadius: 8, color: '#a0c0ff', textDecoration: 'none',
            padding: '8px 14px', fontSize: 13, fontWeight: 600, display: 'inline-flex', alignItems: 'center',
          }}>
            Games
          </Link>
        </div>
      </div>

      {!activeGame ? (
        /* GAME MENU */
        <div style={{ flex: 1, overflowY: 'auto' }}>
        <div style={{ padding: '32px 24px', maxWidth: 920, margin: '0 auto' }}>
          <div style={{ marginBottom: 28, textAlign: 'center' }}>
            <div style={{ fontSize: 28, fontWeight: 800, color: '#fff', marginBottom: 8 }}>Choose Your Game</div>
            <div style={{ color: '#7070aa', fontSize: 15 }}>
              Every game has a live math panel — watch probability update in real time as you play
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 16 }}>
            {CARD_GAMES.map(g => (
              <div
                key={g.id}
                onClick={() => setActiveGame(g.id)}
                style={{
                  background: 'rgba(255,255,255,0.04)', borderRadius: 16,
                  border: '1px solid rgba(255,255,255,0.1)', padding: '22px 20px',
                  cursor: 'pointer', transition: 'all 0.2s',
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.background = 'rgba(255,255,255,0.08)'
                  e.currentTarget.style.borderColor = g.color
                  e.currentTarget.style.transform = 'translateY(-3px)'
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.background = 'rgba(255,255,255,0.04)'
                  e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)'
                  e.currentTarget.style.transform = 'none'
                }}
              >
                <div style={{
                  width: 44, height: 44, borderRadius: 10,
                  background: g.color + '33', border: `1px solid ${g.color}66`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 16, fontWeight: 900, color: g.color, fontFamily: 'monospace',
                  marginBottom: 12,
                }}>
                  {g.emoji}
                </div>
                <div style={{ fontSize: 20, fontWeight: 800, color: '#fff', marginBottom: 6 }}>{g.name}</div>
                <div style={{
                  display: 'inline-block', background: g.color + '33', border: `1px solid ${g.color}66`,
                  borderRadius: 6, padding: '3px 10px', fontSize: 11, color: g.color, fontWeight: 700,
                  letterSpacing: 0.5, marginBottom: 10,
                }}>
                  {g.stem}
                </div>
                <div style={{ color: '#8080aa', fontSize: 13, lineHeight: 1.5 }}>{g.desc}</div>
              </div>
            ))}
          </div>

          <div style={{ marginTop: 32, background: 'rgba(255,255,255,0.03)', borderRadius: 14, border: '1px solid rgba(255,255,255,0.07)', padding: '20px 24px' }}>
            <div style={{ color: '#4dd0ff', fontWeight: 700, fontSize: 14, marginBottom: 14, fontFamily: 'monospace', letterSpacing: 1 }}>
              MATH CONCEPTS COVERED
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 8 }}>
              {[
                ['Probability Theory', 'blackjack/higher-lower'],
                ['Expected Value', 'blackjack'],
                ['Conditional Probability', 'go fish/card counter'],
                ['Bayesian Reasoning', 'higher-lower'],
                ['Hi-Lo Card Counting', 'blackjack/counter'],
                ["Gambler's Ruin", 'war'],
                ['Hypergeometric Distribution', 'go fish'],
                ['Reaction Time Analysis', 'snap'],
                ['Running & True Count', 'blackjack/counter'],
                ['Sampling Without Replacement', 'all games'],
              ].map(([concept, game]) => (
                <div key={concept} style={{ color: '#a0c0ff', fontSize: 12, display: 'flex', alignItems: 'flex-start', gap: 6 }}>
                  <span style={{ color: '#4dff91', marginTop: 1 }}>+</span>
                  <span>
                    {concept}
                    <span style={{ color: '#444', fontSize: 10, display: 'block' }}>{game}</span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
        </div>
      ) : (
        /* ACTIVE GAME — flex column filling remaining height */
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <div style={{ padding: '10px 24px', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
            <div style={{
              width: 30, height: 30, borderRadius: 8,
              background: game.color + '33', border: `1px solid ${game.color}66`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 13, fontWeight: 900, color: game.color, fontFamily: 'monospace',
            }}>
              {game.emoji}
            </div>
            <div>
              <div style={{ fontSize: 16, fontWeight: 800, color: '#fff' }}>{game.name}</div>
              <div style={{
                display: 'inline-block', background: game.color + '33', border: `1px solid ${game.color}66`,
                borderRadius: 6, padding: '1px 8px', fontSize: 10, color: game.color, fontWeight: 700,
              }}>
                {game.stem}
              </div>
            </div>
          </div>
          <GameComponent />
        </div>
      )}
    </div>
  )
}
