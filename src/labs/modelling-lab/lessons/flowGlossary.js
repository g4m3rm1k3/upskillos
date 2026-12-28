// The words of lesson 4. The same shape as lesson 1's, and ids must differ from those of every lesson.
import { MODEL_GLOSSARY } from './flowModel.js'

export const GLOSSARY = [
  { id: 'heatflow', step: 'rate', term: 'Heat flow', means: 'How fast heat leaves or arrives, in watts: joules, divided by the seconds.', example: 'A cup that loses 1680 J in 60 seconds has a heat flow of 28 W.', cards: [
    { id: 'unit', ask: 'In what unit do you measure *how fast* heat leaves a cup?', accept: ['watt', 'watts', 'w'], answer: 'the watt' },
    { id: 'share', ask: 'A cup loses 600 J in 20 seconds. How many watts is that?', answer: 30, unit: 'W', tolerance: 0 },
  ] },
  { id: 'gaprule', step: 'gap', term: 'The gap pushes', means: 'Heat flow is proportional to the gap: how much hotter one side is than the other. Twice the gap, twice the flow. No gap, no flow.', example: 'A cup that loses 30 W at a gap of 60 degrees loses 20 W at 40.', cards: [
    { id: 'half', ask: 'A cup loses 40 W when it is 60 degrees hotter than the room. How much does it lose when it is 30 degrees hotter?', answer: 20, unit: 'W', tolerance: 0 },
    { id: 'zero', ask: 'A cup has the same temperature as the room. How many watts does it lose?', answer: 0, unit: 'W', tolerance: 0 },
  ] },
  { id: 'arearule', step: 'area', term: 'Area', means: 'Heat leaves through the surface. Twice the area, twice the flow. In still air it is about 10 W for each square metre and each degree of gap.', example: '0.05 square metres, 40 degrees hotter: 10 × 0.05 × 40 = 20 W.', cards: [
    { id: 'small', ask: 'Which has more skin for each gram: a crumb or a loaf?', accept: ['crumb', 'small one'], answer: 'the crumb' },
    { id: 'double', ask: 'A pot loses 50 W. How much does a pot with twice the surface lose, at the same gap?', answer: 100, unit: 'W', tolerance: 0 },
  ] },
  { id: 'conductivity', step: 'wall', term: 'Conductivity', means: 'How well a material lets heat through: the watts through 1 square metre that is 1 metre thick, for each degree of gap. Heat flow = conductivity × area × gap ÷ thickness.', example: 'Copper 400, steel 50, glass 1, wood 0.15, foam 0.04, still air 0.025.', cards: [
    { id: 'word', ask: 'What do we call how well a material lets heat through?', accept: ['conductivity', 'thermal conductivity', 'heat conductivity'], answer: 'its conductivity' },
    { id: 'thick', ask: 'You make a wall twice as thick. What part of the flow is left?', accept: ['half', 'one half', '1/2', '50%'], answer: 'half' },
  ] },
  { id: 'feel', step: 'wall', term: 'Why metal feels cold', means: 'You feel how fast heat leaves your skin, and not how hot a thing is. Metal takes the heat away quickly.', example: 'A metal and a wooden spoon in one drawer have the same temperature, and the metal one feels colder.', cards: [
    { id: 'same', ask: 'A steel rail and a wooden bench have been outside all night. Which one is colder: the rail, the bench or neither?', accept: ['neither', 'neither of them', 'none', 'both the same'], answer: 'neither' },
  ] },
  { id: 'resistance', step: 'row', term: 'Resistance', means: 'How many degrees of gap it takes to push 1 W through. Layers in a row add up, and heat flow = gap ÷ resistance.', example: 'Foam 5 and air 2 make 7. A gap of 35 degrees pushes 35 ÷ 7 = 5 W through.', cards: [
    { id: 'add', ask: 'Two layers in a row have resistances of 3 and 4 degrees for each watt. What is it for both?', answer: 7, unit: '', tolerance: 0 },
    { id: 'which', ask: 'A wall has one layer with a small resistance and one with a large one. Which layer decides how much gets through?', accept: ['large one', 'one with the large resistance', 'large', 'layer with the large resistance', 'bigger one'], answer: 'the one with the large resistance' },
  ] },
  { id: 'convection', step: 'air', term: 'Convection and radiation', means: 'Convection: something that flows, such as air, carries the heat away. Radiation: a hot thing sends it out as light, mostly a kind that we can\'t see.', example: 'Blowing on soup is convection. The warmth beside a campfire is radiation.', cards: [
    { id: 'blow', ask: 'You blow on your soup, and moving air carries the heat away. What is that called?', accept: ['convection'], answer: 'convection' },
    { id: 'sun', ask: 'The heat of the sun reaches us through empty space. What is that called?', accept: ['radiation'], answer: 'radiation' },
  ] },
  { id: 'steam', step: 'air', term: 'Steam takes heat', means: 'Every gram of water that leaves as steam takes about 2300 J with it. For hot tea in an open mug that is more than everything else together.', example: '1 g each minute: 2300 ÷ 60 = 38 W.', cards: [
    { id: 'lid', ask: 'A lid keeps tea hot mostly because it stops one thing. Which?', accept: ['steam', 'evaporation', 'evaporating', 'water vapour', 'vapour', 'water vapor'], answer: 'the steam' },
  ] },
  ...MODEL_GLOSSARY,
]

/** The words that help with each kind of problem, linked from the problem set. */
export const HELP = {
  rate: ['heatflow', 'waterrule'], left: ['heatflow', 'watt'], gapflow: ['gaprule', 'proportional'], gapchoice: ['gaprule'], areaflow: ['arearule'], areachoice: ['arearule'],
  wallflow: ['conductivity'], feels: ['feel', 'conductivity'], rowflow: ['resistance'], weakest: ['resistance'], steamflow: ['steam', 'heatflow'], ways: ['convection', 'steam'],
  hold: ['holding', 'heatflow'], fitgap: ['average', 'gaprule'], turnround: ['makestraight', 'resistance'], hidden: ['makestraight', 'startingvalue'],
  share: ['percent', 'steam'], tworoads: ['steam', 'heatflow'], pace: ['pace', 'heatcapacity'], shrinking: ['pieces', 'gaprule'],
}
