// The cribbage board, and the tips beside it.

// CribbageBoard SVG
const CribbageBoard = ({ humanScore, aiScore }) => {
  const HOLES = 121
  const TRACK_W = 480
  const TRACK_H = 20
  const HOLE_R = 3.5
  const GROUP_GAP = 6
  const HOLES_PER_GROUP = 5
  const GROUPS = Math.ceil(HOLES / HOLES_PER_GROUP) // 25 groups (holes 0..120)

  // Calculate x position for hole index 0..120
  const holeX = (idx) => {
    const group = Math.floor(idx / HOLES_PER_GROUP)
    const pos = idx % HOLES_PER_GROUP
    const usableW = TRACK_W - (GROUPS - 1) * GROUP_GAP
    const holeSpacing = usableW / (HOLES - 1 + (GROUPS - 1) * (GROUP_GAP / ((TRACK_W - GROUP_GAP * (GROUPS - 1)) / (HOLES - 1))))
    // Simpler: distribute evenly with slight gap every 5
    const totalSlots = HOLES + (GROUPS - 1) * 0.8
    const slotW = TRACK_W / totalSlots
    return group * (HOLES_PER_GROUP * slotW + GROUP_GAP * 0.3) + pos * slotW + slotW / 2
  }

  // Simpler uniform distribution
  const hx = (idx) => {
    if (idx <= 0) return 10
    if (idx >= 120) return TRACK_W - 10
    const group = Math.floor(idx / HOLES_PER_GROUP)
    const pos = idx % HOLES_PER_GROUP
    const cellW = (TRACK_W - 20) / (HOLES - 1)
    return 10 + idx * cellW + group * 1.5
  }

  const SVG_W = TRACK_W + 20
  const SVG_H = 110

  const PEG_Y_FRONT = 30
  const PEG_Y_BACK = 50
  const AI_Y_FRONT = 75
  const AI_Y_BACK = 93

  return (
    <div style={{ margin: '12px 0', overflowX: 'auto' }}>
      <svg width={SVG_W} height={SVG_H} style={{ display: 'block' }}>
        {/* Track labels */}
        <text x={10} y={20} fill="#4dff91" fontSize={10} fontFamily="monospace">YOU</text>
        <text x={10} y={68} fill="#ff4455" fontSize={10} fontFamily="monospace">AI</text>

        {/* Holes - human track */}
        {Array.from({ length: HOLES }).map((_, i) => (
          <circle
            key={`h${i}`}
            cx={hx(i) + 10}
            cy={PEG_Y_FRONT}
            r={HOLE_R}
            fill={i <= humanScore ? '#1a3d1a' : '#1a2a1a'}
            stroke={i % 5 === 0 ? '#2a5a2a' : '#1a3a1a'}
            strokeWidth={0.8}
          />
        ))}
        {/* Holes - AI track */}
        {Array.from({ length: HOLES }).map((_, i) => (
          <circle
            key={`a${i}`}
            cx={hx(i) + 10}
            cy={AI_Y_FRONT}
            r={HOLE_R}
            fill={i <= aiScore ? '#3d1a1a' : '#2a1a1a'}
            stroke={i % 5 === 0 ? '#5a2a2a' : '#3a1a1a'}
            strokeWidth={0.8}
          />
        ))}

        {/* Milestone markers every 10 */}
        {[10,20,30,40,50,60,70,80,90,100,110,120].map(m => (
          <g key={m}>
            <line x1={hx(m)+10} y1={22} x2={hx(m)+10} y2={62} stroke="#333" strokeWidth={0.5} />
            <text x={hx(m)+10} y={61} fill="#555" fontSize={8} fontFamily="monospace" textAnchor="middle">{m}</text>
          </g>
        ))}

        {/* Human front peg */}
        {humanScore > 0 && (
          <circle cx={hx(Math.min(humanScore, 120))+10} cy={PEG_Y_FRONT} r={5.5} fill="#4dff91" stroke="#fff" strokeWidth={1.5} />
        )}
        {/* Human back peg (previous position) */}
        {humanScore > 0 && (
          <circle cx={hx(Math.max(0, humanScore - 1))+10} cy={PEG_Y_BACK - 8} r={3.5} fill="#26a050" stroke="#4dff91" strokeWidth={1} opacity={0.7} />
        )}

        {/* AI front peg */}
        {aiScore > 0 && (
          <circle cx={hx(Math.min(aiScore, 120))+10} cy={AI_Y_FRONT} r={5.5} fill="#ff4455" stroke="#fff" strokeWidth={1.5} />
        )}
        {/* AI back peg */}
        {aiScore > 0 && (
          <circle cx={hx(Math.max(0, aiScore - 1))+10} cy={AI_Y_FRONT + 12} r={3.5} fill="#a02626" stroke="#ff4455" strokeWidth={1} opacity={0.7} />
        )}

        {/* Score labels */}
        <text x={SVG_W - 6} y={PEG_Y_FRONT + 4} fill="#4dff91" fontSize={11} fontFamily="monospace" fontWeight="bold" textAnchor="end">{humanScore}</text>
        <text x={SVG_W - 6} y={AI_Y_FRONT + 4} fill="#ff4455" fontSize={11} fontFamily="monospace" fontWeight="bold" textAnchor="end">{aiScore}</text>
      </svg>
    </div>
  )
}

// Tutorial tips per phase
export const CRIB_TIPS = {
  intro: null,
  deal: "Each player gets 6 cards. You'll keep 4 and send 2 to the 'crib' — the bonus hand.",
  discard: "Pick exactly 2 cards to discard to the crib. The crib belongs to the dealer — it scores for them at the end. Keep cards that make 15s and pairs.",
  cut: "The starter card applies to everyone's hand. A Jack starter scores 2 pts for the dealer ('His Heels').",
  peg: "Take turns playing cards. The running total resets after 31. Score 2 pts for hitting 15 or 31 exactly, 1 pt for 'Go' (opponent can't play).",
  count: "Count your hand + the starter card. Every combo summing to 15 = 2 pts. Pairs = 2 pts. Runs = 1 pt per card.",
  gameover: null,
}
