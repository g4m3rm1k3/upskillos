// The pictures of lesson 6.
import { Frame, Text } from './heatFigures.jsx'

const LEFT = [1, 2, 4, 10, 100].map(n => [n, (1 - 1 / n) ** n])
const up = (value) => 170 - value * 360
const Closing = () => (
  <Frame size="440 225" label="What is left of the gap with 1, 2, 4, 10 and 100 steps: 0, 0.25, 0.316, 0.349 and 0.366. A dashed line shows the limit, 0.368" caption="Each column shows what is left of the gap after 50 minutes. They climb towards the dashed line, less and less each time. None of them ever reaches it.">
    <line x1="30" x2="425" y1="170" y2="170" className="tick" />
    {LEFT.map(([n, left], i) => <g key={n}><rect x={45 + i * 76} y={up(left)} width="40" height={left * 360} className="hot" /><Text x={65 + i * 76} y={up(left) + (left > 0 ? 18 : -6)}>{Math.round(left * 1000) / 1000}</Text><Text x={65 + i * 76} y="188">{n}</Text></g>)}
    <line x1="30" x2="425" y1={up(Math.exp(-1))} y2={up(Math.exp(-1))} className="fit guess" /><Text start x="34" y="30">limit 0.3679</Text>
    <Text x="220" y="212">number of steps</Text>
  </Frame>
)

// 5.5 to the minute, 3.2 to the degree above 20.
const at = (t) => 60 * Math.exp(-0.02 * t), x = (t) => 40 + t * 5.5, y = (gap) => 205 - gap * 3.2
const CURVE = Array.from({ length: 36 }, (_, i) => `${x(i * 2)},${y(at(i * 2)).toFixed(1)}`).join(' ')
const Chords = () => (
  <Frame size="440 250" label="The cooling curve with three lines from its start: through the points at 40 and 15 minutes, and the dashed line that only touches the curve at the start" caption="A line through the start and a later point shows the average speed between the two. Move the later point closer (40 minutes, then 15), and the line gets steeper. It settles on the dashed line, which only touches the curve. Its slope is the speed right at the start.">
    <line x1="40" x2="430" y1="205" y2="205" className="tick" /><line x1="40" x2="40" y1="10" y2="205" className="tick" />
    {[40, 15].map(t => <g key={t}><line x1={x(0)} y1={y(60)} x2={x(t * 1.15)} y2={y(60 + (at(t) - 60) * 1.15)} className="tick" /><circle cx={x(t)} cy={y(at(t))} r="4" className="measured" /><Text start x={x(t) + 7} y={y(at(t)) - 7}>{t} minutes</Text></g>)}
    <polyline points={CURVE} className="fit" fill="none" />
    <line x1={x(0)} y1={y(60)} x2={x(50)} y2={y(0)} className="pointer guess" /><circle cx={x(0)} cy={y(60)} r="5" className="now" />
    <Text x={x(50)} y="222">50</Text><Text x="235" y="242">time in minutes</Text><Text start x="52" y="10">gap in degrees</Text>
  </Frame>
)

export const STEP_FIGURES = { closing: Closing, chords: Chords }
