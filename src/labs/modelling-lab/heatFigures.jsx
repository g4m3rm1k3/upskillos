// Lesson 2 draws water as boxes: the width is how much there is, the height how much hotter it is,
// and so the area is the energy.
export const Frame = ({ size, label, caption, children }) => (
  <figure className="ml-figure">
    <div className="ml-figure-row"><svg viewBox={`0 0 ${size}`} role="img" aria-label={label}>{children}</svg></div>
    <figcaption>{caption}</figcaption>
  </figure>
)
export const Text = ({ x, y, children, start }) => <text x={x} y={y} textAnchor={start ? 'start' : 'middle'}>{children}</text>

const Amounts = () => (
  <Frame size="440 210" label="A narrow box for the cup and a very wide one for the bath, equally high" caption="Equally high, so equally hot. But the bath has far more area, and the area is the energy. (It isn't to scale: a real bath would be 750 cups wide.)">
    <line x1="10" x2="430" y1="160" y2="160" className="tick" />
    <rect x="35" y="50" width="10" height="110" className="hot" /><rect x="100" y="50" width="320" height="110" className="hot" />
    <line x1="10" x2="430" y1="50" y2="50" className="tick faint" />
    <Text x="40" y="40">40 °C</Text><Text x="260" y="40">40 °C</Text>
    <Text x="40" y="180">cup</Text><Text x="260" y="180">bath</Text><Text x="220" y="202">width: how much water</Text>
  </Frame>
)

const Boxes = () => (
  <Frame size="440 220" label="250 grams warmed by 60 degrees, and 500 grams warmed by 30 degrees: two boxes with the same area" caption="Half as much water, warmed twice as far. Both boxes have an area of 15,000 gram-degrees, so both cost 63 kJ.">
    <line x1="10" x2="430" y1="170" y2="170" className="tick" />
    <rect x="45" y="50" width="100" height="120" className="hot" /><rect x="205" y="110" width="200" height="60" className="hot" />
    <Text x="95" y="40">60 degrees</Text><Text x="305" y="100">30 degrees</Text>
    <Text x="95" y="114">15,000</Text><Text x="305" y="144">15,000</Text>
    <Text x="95" y="190">250 g</Text><Text x="305" y="190">500 g</Text>
  </Frame>
)

// 0.36 to the gram, 1.8 to the degree.
const Mixing = () => (
  <Frame size="440 215" label="Before mixing, 200 grams stand 50 degrees above the rest. After mixing, that extra is spread over all 500 grams, 20 degrees high" caption="The extra on the left (200 g × 50 degrees) and the layer on the right (500 g × 20 degrees) have the same area. Nothing was lost. It only spread out.">
    <line x1="10" x2="430" y1="170" y2="170" className="tick" />
    <rect x="20" y="134" width="180" height="36" className="cold" /><rect x="128" y="44" width="72" height="90" className="hot" />
    <rect x="240" y="134" width="180" height="36" className="cold" /><rect x="240" y="98" width="180" height="36" className="hot" /><rect x="348" y="44" width="72" height="90" className="edge" />
    <Text x="74" y="126">20 °C</Text><Text x="164" y="36">70 °C</Text><Text x="164" y="93">extra</Text><Text x="290" y="90">40 °C</Text>
    <Text x="74" y="188">300 g</Text><Text x="164" y="188">200 g</Text><Text x="330" y="188">500 g</Text>
    <Text x="110" y="208">before</Text><Text x="330" y="208">after</Text>
  </Frame>
)

export const HEAT_FIGURES = { amounts: Amounts, boxes: Boxes, mixing: Mixing }
