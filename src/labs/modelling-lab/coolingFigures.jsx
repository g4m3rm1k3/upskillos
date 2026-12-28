// The pictures of lesson 5.
import { Frame, Text } from './heatFigures.jsx'

const BOXES = [[30, 20, 'now', '80 °C'], [180, 20, 'the gap', '60 degrees'], [330, 20, 'it loses', '30 W'], [330, 125, 'in a minute', '1800 J'], [180, 125, 'it drops by', '1.8 degrees'], [30, 125, 'then', '78.2 °C']]
const ARROWS = [[110, 48, 174, 48], [260, 48, 324, 48], [370, 78, 370, 119], [330, 153, 266, 153], [180, 153, 116, 153], [70, 125, 70, 84]]
const Round = () => (
  <Frame size="440 200" label="A circle of six boxes: now 80 degrees, the gap 60 degrees, it loses 30 watts, in a minute 1800 joules, it drops by 1.8 degrees, then 78.2 degrees, and back to now" caption="One minute is one trip around. The dashed arrow leads back to the start: what was “then” becomes “now”, and the next minute begins.">
    <defs><marker id="ml-round-head" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" className="hot" /></marker></defs>
    {BOXES.map(([x, y, name, value]) => <g key={name}><rect x={x} y={y} width="80" height="56" rx="8" className="box" /><Text x={x + 40} y={y + 23}>{name}</Text><Text x={x + 40} y={y + 43}>{value}</Text></g>)}
    {ARROWS.map(([x1, y1, x2, y2], i) => <line key={x1 + y1 * 1000} x1={x1} y1={y1} x2={x2} y2={y2} className={i === 5 ? 'pointer guess' : 'pointer'} markerEnd="url(#ml-round-head)" />)}
  </Frame>
)

// 4 to the minute, 2.4 to the degree. The curve is 60 × 0.5^(t / 23).
const x = (t) => 50 + t * 4, y = (gap) => 175 - gap * 2.4
const PATH = Array.from({ length: 47 }, (_, i) => `${x(i * 2)},${y(60 * 0.5 ** ((i * 2) / 23)).toFixed(1)}`).join(' ')
const Halving = () => (
  <Frame size="440 225" label="The gap falls from 60 to 30 to 15 to 7.5 degrees, halving every 23 minutes" caption="Each column is half as high as the one before, and they are all 23 minutes apart. The line between them bends, because each half is a half of less.">
    <line x1="30" x2="430" y1="175" y2="175" className="tick" />
    {[60, 30, 15, 7.5].map((gap, i) => <g key={gap}><rect x={x(i * 23) - 9} y={y(gap)} width="18" height={gap * 2.4} className="hot" /><Text start x={x(i * 23) + 13} y={y(gap) - 2}>{gap}</Text><Text x={x(i * 23)} y="193">{i * 23}</Text></g>)}
    <polyline points={PATH} className="fit" fill="none" />
    <Text x="230" y="215">minutes</Text><Text start x="110" y="30">gap in degrees</Text>
  </Frame>
)

export const COOLING_FIGURES = { round: Round, halving: Halving }
