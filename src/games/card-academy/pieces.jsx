// What every game on the page is drawn with: cards, the maths panel and its parts.

// ═══════════════════════════════════════════════
//  SHARED BUTTON STYLE
// ═══════════════════════════════════════════════
export const btnStyle = (bg, disabled = false) => ({
  background: disabled ? '#333' : bg,
  color: disabled ? '#666' : '#fff',
  border: 'none',
  borderRadius: 8,
  padding: '10px 20px',
  fontWeight: 700,
  fontSize: 14,
  cursor: disabled ? 'not-allowed' : 'pointer',
  letterSpacing: 0.5,
  transition: 'filter 0.15s, transform 0.1s',
  fontFamily: 'inherit',
  opacity: disabled ? 0.6 : 1,
})

// ═══════════════════════════════════════════════
//  CARD COMPONENT
// ═══════════════════════════════════════════════
export const Card = ({ card, faceDown = false, small = false, selected = false, onClick, style = {} }) => {
  const sz = small
    ? { w: 52, h: 74, font: 13, center: 28 }
    : { w: 72, h: 100, font: 17, center: 38 }
  const isRed = card && (card.suit === '♥' || card.suit === '♦')
  return (
    <div
      onClick={onClick}
      style={{
        width: sz.w, height: sz.h, borderRadius: 8,
        background: faceDown
          ? 'linear-gradient(135deg, #1a1a3e 0%, #2d2d6e 50%, #1a1a3e 100%)'
          : '#fefefe',
        border: selected ? '2.5px solid #f0a500' : '1.5px solid #ccc',
        boxShadow: selected ? '0 0 12px #f0a50088' : '0 3px 10px rgba(0,0,0,0.18)',
        display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
        padding: faceDown ? 4 : 6,
        cursor: onClick ? 'pointer' : 'default',
        position: 'relative', flexShrink: 0,
        transform: selected ? 'translateY(-10px)' : 'none',
        transition: 'transform 0.18s, box-shadow 0.18s',
        userSelect: 'none', ...style,
      }}
    >
      {faceDown ? (
        <div style={{
          width: '100%', height: '100%', borderRadius: 4,
          background: 'repeating-linear-gradient(45deg,#2a2a5e,#2a2a5e 4px,#1a1a3e 4px,#1a1a3e 8px)',
          opacity: 0.8,
        }} />
      ) : (
        <>
          <div style={{ fontSize: sz.font, fontWeight: 700, color: isRed ? '#c0392b' : '#1a1a2e', lineHeight: 1 }}>
            {card.rank}<br /><span style={{ fontSize: sz.font - 2 }}>{card.suit}</span>
          </div>
          <div style={{ fontSize: sz.font + 4, color: isRed ? '#c0392b' : '#1a1a2e', textAlign: 'center', lineHeight: 1 }}>
            {card.suit}
          </div>
          <div style={{ fontSize: sz.font, fontWeight: 700, color: isRed ? '#c0392b' : '#1a1a2e', lineHeight: 1, alignSelf: 'flex-end', transform: 'rotate(180deg)' }}>
            {card.rank}<br /><span style={{ fontSize: sz.font - 2 }}>{card.suit}</span>
          </div>
        </>
      )}
    </div>
  )
}

// ═══════════════════════════════════════════════
//  MATH PANEL WRAPPER
// ═══════════════════════════════════════════════
const MathPanel = ({ children }) => (
  <div style={{
    width: 320, flexShrink: 0,
    background: '#060c18',
    borderLeft: '1px solid rgba(77,208,255,0.2)',
    padding: '16px 14px',
    overflowY: 'auto',
    display: 'flex', flexDirection: 'column', gap: 16,
  }}>
    <div style={{
      fontFamily: 'monospace',
      fontSize: 13,
      fontWeight: 700,
      letterSpacing: 2,
      color: '#4dd0ff',
      borderBottom: '1px solid rgba(77,208,255,0.25)',
      paddingBottom: 10,
    }}>
      MATH PANEL
    </div>
    {children}
  </div>
)

// ═══════════════════════════════════════════════
//  MATH PANEL SECTION
// ═══════════════════════════════════════════════
export const MPSection = ({ title, children }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
    <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: 1.5, color: '#4dd0ff', textTransform: 'uppercase', opacity: 0.7 }}>
      {title}
    </div>
    {children}
  </div>
)

// ═══════════════════════════════════════════════
//  HORIZONTAL BAR CHART (inline divs)
// ═══════════════════════════════════════════════
export const HBar = ({ label, value, max, color = '#4dff91', subtitle = '' }) => {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0
  return (
    <div style={{ marginBottom: 6 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3, fontSize: 11, color: '#aaa' }}>
        <span style={{ color: '#ddd' }}>{label}</span>
        <span style={{ color, fontWeight: 700 }}>{value} {subtitle && <span style={{ color: '#666', fontWeight: 400 }}>({subtitle})</span>}</span>
      </div>
      <div style={{ background: 'rgba(255,255,255,0.07)', borderRadius: 4, height: 10, overflow: 'hidden' }}>
        <div style={{ width: `${pct}%`, height: '100%', background: color, borderRadius: 4, transition: 'width 0.4s ease' }} />
      </div>
    </div>
  )
}

// ═══════════════════════════════════════════════
//  BIG NUMBER DISPLAY
// ═══════════════════════════════════════════════
export const BigNum = ({ value, label, color = '#fff', formula = '' }) => (
  <div style={{ textAlign: 'center', padding: '8px 0' }}>
    <div style={{ fontSize: 42, fontWeight: 900, color, lineHeight: 1, fontFamily: 'monospace' }}>{value}</div>
    <div style={{ fontSize: 11, color: '#aaa', marginTop: 4 }}>{label}</div>
    {formula && <div style={{ fontSize: 10, color: '#555', marginTop: 3, fontFamily: 'monospace' }}>{formula}</div>}
  </div>
)

// ═══════════════════════════════════════════════
//  BADGE
// ═══════════════════════════════════════════════
export const Badge = ({ label, color = '#4dff91', bg }) => (
  <div style={{
    display: 'inline-block',
    background: bg || (color + '22'),
    border: `1.5px solid ${color}88`,
    borderRadius: 8,
    padding: '5px 14px',
    fontSize: 14,
    fontWeight: 800,
    color,
    letterSpacing: 1,
    textAlign: 'center',
  }}>
    {label}
  </div>
)

// ═══════════════════════════════════════════════
//  FORMULA LINE
// ═══════════════════════════════════════════════
export const Formula = ({ text }) => (
  <div style={{
    fontFamily: 'monospace',
    fontSize: 11,
    color: '#888',
    background: 'rgba(255,255,255,0.04)',
    borderRadius: 6,
    padding: '5px 8px',
    lineHeight: 1.6,
  }}>
    {text}
  </div>
)

// ═══════════════════════════════════════════════
//  GAME LAYOUT WRAPPER (two-column)
// ═══════════════════════════════════════════════
export const GameLayout = ({ left, right }) => (
  <div style={{ display: 'flex', alignItems: 'stretch', flex: 1, overflow: 'hidden' }}>
    <div style={{ flex: 1, padding: '20px 24px', overflowY: 'auto', minWidth: 0 }}>
      {left}
    </div>
    <MathPanel>
      {right}
    </MathPanel>
  </div>
)
