// The pictures of lesson 4. Up is how hot it is, and to the right is the way through the wall.
import { Frame, Text } from './heatFigures.jsx'

const Arrow = ({ x, y, thick }) => <polygon className="hot" points={`${x},${y - thick / 2} ${x + 30},${y - thick / 2} ${x + 30},${y - thick / 2 - 6} ${x + 44},${y} ${x + 30},${y + thick / 2 + 6} ${x + 30},${y + thick / 2} ${x},${y + thick / 2}`} />

const Conduct = () => (
  <Frame size="440 215" label="Two walls of the same material with the same gap of 20 degrees. The temperature falls steeply through the thin one and gently through the thick one, and half as much heat gets through the thick one" caption="The line shows the temperature inside each wall. The gap is the same, but in the thick wall it's spread over twice the way. The slope is half as steep, and only half as much heat gets through.">
    {[[70, 45, 24, '20 W'], [265, 90, 12, '10 W']].map(([left, wide, thick, watts]) => (
      <g key={left}>
        <rect x={left} y="20" width={wide} height="140" className="cold" />
        <line x1={left - 40} x2={left} y1="50" y2="50" className="pointer" /><line x1={left} x2={left + wide} y1="50" y2="120" className="pointer" /><line x1={left + wide} x2={left + wide + 60} y1="120" y2="120" className="pointer" />
        <Text x={left - 24} y="42">hot</Text><Text x={left + wide + 30} y="140">cold</Text>
        <Arrow x={left + wide + 8} y={70} thick={thick} /><Text x={left + wide + 32} y="42">{watts}</Text>
      </g>
    ))}
    <Text x="92" y="180">2 cm</Text><Text x="310" y="180">4 cm</Text><Text x="220" y="205">thickness of the wall</Text>
  </Frame>
)

// 35 degrees are 140 high: 25 of them over the foam, 10 over the air.
const Layers = () => (
  <Frame size="440 230" label="Temperature through foam and air: it falls by 25 degrees in the foam and by 10 degrees in the air" caption="5 W go through both layers. The foam uses up 5 × 5 = 25 degrees of the gap, and the air 5 × 2 = 10. Together that's the whole gap of 35 degrees. The layer with the larger resistance takes the larger drop.">
    <rect x="90" y="20" width="110" height="160" className="cold" /><rect x="200" y="20" width="110" height="160" className="edge" />
    <line x1="20" x2="90" y1="30" y2="30" className="pointer" /><line x1="90" x2="200" y1="30" y2="130" className="pointer" /><line x1="200" x2="310" y1="130" y2="170" className="pointer" /><line x1="310" x2="420" y1="170" y2="170" className="pointer" />
    <line x1="200" x2="340" y1="130" y2="130" className="tick faint" />
    <Text x="50" y="50">hot can</Text><Text x="145" y="200">foam</Text><Text x="145" y="218">resistance 5</Text><Text x="255" y="200">air at the surface</Text><Text x="255" y="218">resistance 2</Text><Text x="370" y="190">room</Text>
    <Text start x="152" y="70">−25</Text><Text start x="262" y="148">−10</Text>
  </Frame>
)

export const FLOW_FIGURES = { conduct: Conduct, layers: Layers }
