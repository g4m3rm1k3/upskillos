// The pictures of lesson 3.
import { Frame, Text } from './heatFigures.jsx'

const WARMING = [['water', 1], ['oil', 2.1], ['aluminium', 4.7], ['iron', 9.3], ['copper', 10.8], ['lead', 32]]
const Warming = () => (
  <Frame size="440 200" label="Bars for how far the same heat warms 1000 grams of water, oil, aluminium, iron, copper and lead. The bar of lead is 32 times as long as that of water" caption="The same 4200 J into 1000 g of each. The bar shows how many degrees warmer it gets.">
    {WARMING.map(([name, degrees], i) => <g key={name}><text x="82" y={27 + i * 30} textAnchor="end">{name}</text><rect x="92" y={12 + i * 30} width={degrees * 8.6} height="20" className="hot" /><Text start x={100 + degrees * 8.6} y={27 + i * 30}>{degrees}</Text></g>)}
  </Frame>
)

// 27 and 207: for each lead atom there are 7.7 of aluminium in the same weight.
const grid = (count, columns, x, y, step) => Array.from({ length: count }, (_, i) => [x + (i % columns) * step, y + Math.floor(i / columns) * step])
const Grams = () => (
  <Frame size="440 215" label="A pan with 46 small aluminium atoms on the left weighs the same as a pan with 6 lead atoms on the right" caption="Both sides weigh the same. There are 46 light atoms on the left and 6 heavy ones on the right. If each atom wants the same heat, the left side needs almost 8 times as much. (Only the weights are to scale. A real lead atom isn't much wider than one of aluminium.)">
    {grid(46, 10, 34, 42, 18).map(([x, y], i) => <circle key={i} cx={x} cy={y} r="5" className="liquid" />)}
    {grid(6, 3, 278, 60, 50).map(([x, y], i) => <circle key={i} cx={x} cy={y} r="17" className="hot" />)}
    <line x1="20" x2="210" y1="140" y2="140" className="tick" /><line x1="240" x2="420" y1="140" y2="140" className="tick" />
    <Text x="115" y="160">aluminium, 46 atoms</Text><Text x="330" y="160">lead, 6 atoms</Text>
    <Text x="115" y="182">46 × 27 = 1242</Text><Text x="330" y="182">6 × 207 = 1242</Text>
  </Frame>
)

// 1 J a degree is 0.085 wide, 1 degree is 1.8 high.
const Meeting = () => (
  <Frame size="440 215" label="Before, a narrow box for the metal stands 70 degrees above the water. After, that extra is spread over both, 21 degrees high" caption="Now the width isn't the weight. It's what one degree costs. The block weighs twice as much as the water, and yet its box is less than half as wide. The extra on the left and the layer on the right have the same area.">
    <line x1="10" x2="430" y1="170" y2="170" className="tick" />
    <rect x="20" y="134" width="179" height="36" className="cold" /><rect x="145" y="8" width="54" height="126" className="hot" />
    <rect x="240" y="134" width="179" height="36" className="cold" /><rect x="240" y="96" width="179" height="38" className="hot" /><rect x="365" y="8" width="54" height="126" className="edge" />
    <Text x="80" y="126">20 °C</Text><text x="138" y="24" textAnchor="end">90 °C</text><Text x="172" y="76">extra</Text><Text x="300" y="88">41 °C</Text>
    <Text x="80" y="188">water 1470</Text><Text x="172" y="188">block 630</Text><Text x="330" y="188">both 2100 J a degree</Text>
    <Text x="110" y="208">before</Text><Text x="330" y="208">after</Text>
  </Frame>
)

export const MATERIAL_FIGURES = { warming: Warming, grams: Grams, meeting: Meeting }
