import { MODEL_KINDS } from './materialsModelProblems.js'
import { choice, pick, round, show } from './problemKit.js'

// The problems of lesson 3. The same shape as lesson 1's. `c` is in joules for one gram and one degree.
const METALS = [['aluminium', 0.9], ['iron', 0.45], ['copper', 0.39], ['lead', 0.13]]
const COMPARE = [
  { ask: '500 g of water and 500 g of cooking oil stand on two equal burners for the same time. Oil has a specific heat of 2.0, water 4.2. Which is hotter afterwards?', answer: 'The oil, because each degree costs it less heat', others: ['The water, because it has the bigger specific heat', 'Both are equally hot, because they got the same heat', 'The oil, because it contains more heat'], steps: ['They got the same heat, and there are equally many grams.', 'A degree costs 4.2 J for each gram of water, and only 2.0 J for each gram of oil.', 'So the same joules pay for more degrees in the oil.'] },
  { ask: 'Two blocks of 1 kg were heated by the same burner for the same time. Block A got 10 degrees warmer, block B 20 degrees. What do you know?', answer: 'A has twice the specific heat of B', others: ['B has twice the specific heat of A', 'They have the same specific heat', 'B got twice as much heat'], steps: ['Same grams, same joules.', 'A climbed only half as far, so each degree cost twice as much.', 'What a gram costs for a degree is the specific heat, so A\'s is twice as big.'] },
  { ask: 'You cut an iron bar in half. What happens to its specific heat?', answer: 'It stays at 0.45, because it belongs to the material', others: ['It is halved, because there is half as much iron', 'It doubles, because each half warms twice as fast', 'It becomes 0, until you heat it'], steps: ['The specific heat is what *one gram* needs for one degree.', 'A gram of iron is a gram of iron, in a long bar or in a short one.', 'So it stays the same. The whole piece needs less, but only because it has fewer grams.'] },
  { ask: 'Iron and water both cool from 60 °C to 20 °C, 1 kg of each. Which gives off more heat? (Iron 0.45, water 4.2.)', answer: 'The water, more than 9 times as much', others: ['The iron, because metal feels hotter', 'Both the same, because they cool by the same degrees', 'The iron, because it cools faster'], steps: ['Cooling gives back what warming took.', 'Same grams and same degrees, so only the specific heat differs.', '4.2 ÷ 0.45 = 9.3, so the water gives 9.3 times as much.'] },
]
const ATOMS = [
  { ask: 'Why does a gram of lead need so much less heat than a gram of aluminium, for the same warming?', answer: 'Lead atoms are heavier, so there are fewer of them in a gram', others: ['Lead atoms are too heavy to move', 'Lead is softer than aluminium', 'Lead atoms are lighter, so they are easily moved'], steps: ['Each atom wants about the same heat for one degree.', 'A lead atom weighs nearly 8 times as much, so a gram holds nearly 8 times fewer.', 'Fewer atoms to serve, so less heat.'] },
  { ask: 'You compare metals not by the gram, but take *equally many atoms* of each. What do you expect?', answer: 'They all need about the same heat for one degree', others: ['The heavy ones need much more', 'The light ones need much more', 'Nothing can be said without measuring each one'], steps: ['The table differs because a gram holds different numbers of atoms.', 'With equally many atoms, that difference is gone.', 'If each atom wants the same, equally many want the same altogether.'] },
  { ask: 'A gram of silver has fewer atoms than a gram of copper. Which has the smaller specific heat?', answer: 'Silver, because fewer atoms share out less heat', others: ['Copper, because its atoms are lighter', 'Both have the same, because both are metals', 'Silver, because its atoms are smaller'], steps: ['Every atom wants about the same heat for one degree.', 'Fewer atoms in the gram means less heat for the gram.', 'So silver needs less: 0.24 against 0.39.'] },
  { ask: 'Water has a specific heat of 4.2. Can you explain that by the weight of its particles alone, as for metals?', answer: 'No, its particles are made of several atoms and pull on each other', others: ['Yes, the rule holds for everything', 'No, because water has no particles', 'Yes, because water is a metal when it is cold'], steps: ['The rule was found for solid metals.', 'A particle of water is three atoms held together, and pulls strongly on its neighbours.', 'That takes heat as well. So you can\'t simply count particles.'] },
]
const NEARER = [
  { ask: '1000 g of hot iron go into 1000 g of cold water. Does it settle nearer to where the water was, or where the iron was?', answer: 'Nearer to the water, because it has the bigger heat capacity', others: ['Exactly in the middle, because the grams are equal', 'Nearer to the iron, because metal is heavier', 'Nearer to the iron, because it was hotter'], steps: ['One degree costs 450 J for the iron, and 4200 J for the water.', 'What the iron gives moves the iron a lot and the water only a little.', 'So it settles near the water\'s old temperature.'] },
  { ask: 'Hot metal goes into water. The metal drops by 60 degrees, and the water climbs by 6. What do you know?', answer: 'The water has 10 times the heat capacity of the metal', others: ['The water weighs 10 times as much as the metal', 'The metal gave 10 times as much heat as the water got', 'The metal has 10 times the heat capacity of the water'], steps: ['What the metal gave, the water got: the same joules.', 'The metal changed by 60 degrees for them, and the water by 6.', 'So a degree costs the water 10 times as much. The grams you can\'t know, because a gram of each costs differently.'] },
  { ask: 'A cook drops a hot iron pan into a full sink. The water is hardly warmer afterwards. Why?', answer: 'The water\'s heat capacity is far bigger than the pan\'s', others: ['The pan gave off no heat', 'Water can\'t get warm from iron', 'The heat of the pan was destroyed by the water'], steps: ['The pan did give off its heat, and the water got it.', 'But a sink full of water costs far more joules for each degree than a pan.', 'So those joules pay for only a small climb.'] },
  { ask: 'Two things of the *same* heat capacity meet, one at 20 °C and one at 80 °C. One is of iron, the other of glass. Where do they settle?', answer: 'At 50 °C, because one degree costs both the same', others: ['Nearer to 80 °C, if that is the iron', 'That depends on which is heavier', 'Nearer to 20 °C, because heat gets lost'], steps: ['The heat capacity already counts both the grams and the material.', 'So each degree that one drops, the other climbs.', 'They meet in the middle: 50 °C.'] },
]
const CAREFUL = [
  { ask: 'You carry a hot piece of metal across the room to the cup. It cools on the way, and you don\'t notice. What happens to your result for its specific heat?', answer: 'It comes out too low', others: ['It comes out too high', 'It stays right, because the cup is made of foam', 'It could go either way'], steps: ['The metal arrives with less than you think, so the water gets fewer joules.', 'You still divide by the full drop from 100 °C.', 'Fewer joules, divided by too many gram-degrees: too low.'] },
  { ask: 'You forget to wipe the metal, and some boiling water comes along with it. What happens to your result?', answer: 'It comes out too high', others: ['It comes out too low', 'Nothing, because water is only water', 'It could go either way'], steps: ['The hot drops give heat to the cold water too, and a gram of water gives a lot.', 'You count all of that as the metal\'s.', 'So the metal seems to have given more than it did: too high.'] },
  { ask: 'Why do we hang the metal in *boiling* water before we drop it in?', answer: 'Because then we know its temperature: 100 °C', others: ['Because metal only gives off heat above 99 °C', 'Because boiling water cleans it', 'Because the metal then has the specific heat of water'], steps: ['We need to know how far the metal drops, so we need its starting temperature.', 'You can\'t put a thermometer into a solid lump.', 'But boiling water stays at 100 °C, and after some minutes the metal has settled with it.'] },
  { ask: 'Why is the cup made of foam, and not of china?', answer: 'Foam takes and lets through very little heat, so nearly all of it stays in the water', others: ['Foam makes the water hotter', 'Foam has the same specific heat as metal', 'China would break when the metal drops in'], steps: ['We say that the water got all that the metal gave.', 'A china mug takes a share of its own, as you saw in lesson 2.', 'With foam that share is tiny, so the books nearly balance with only two of them.'] },
]

export const KINDS = {
  compare: { step: 'same', make: (random) => choice(random, pick(random, COMPARE)) },

  specific: { step: 'same', make: (random) => {
    const answer = pick(random, [0.13, 0.24, 0.39, 0.45, 0.8, 0.9, 2]), g = pick(random, [100, 200, 300, 500]), d = pick(random, [10, 20, 40]), gd = g * d, joules = Math.round(gd * answer)
    return {
      ask: `**${g} g** of a material take **${show(joules)} J** to get **${d} degrees** warmer. What is its specific heat, in joules for one gram and one degree?`, answer, unit: 'J', tolerance: 0.006,
      steps: [`${g} × ${d} = ${show(gd)} gram-degrees.`, `Each costs ${show(joules)} ÷ ${show(gd)} = ${answer} J.`],
      slips: [{ value: round(gd / joules, 2), tolerance: 0.02, say: 'You divided the gram-degrees by the joules. We want joules for *one* gram-degree, so turn it round.' }, { value: round(joules / g, 2), tolerance: 0.02, say: `That is what one gram took for all ${d} degrees. How much is it for one degree?` }, { value: round(joules / d, 1), say: 'That is what the whole piece takes for one degree. How much is it for one gram?' }],
    }
  } },

  needs: { step: 'rule', make: (random) => {
    const [name, c] = pick(random, [...METALS, ['glass', 0.8], ['cooking oil', 2]]), g = pick(random, [200, 500, 800, 1000, 2000]), [from, to] = pick(random, [[20, 70], [15, 95], [20, 120], [25, 45], [10, 60]]), d = to - from, gd = g * d, answer = Math.round(gd * c)
    return {
      ask: `How many **joules** does it take to warm **${g} g** of ${name} from **${from} °C** to **${to} °C**? (Specific heat: ${c}.)`, answer, unit: 'J', tolerance: 1,
      steps: [`The climb is ${to} − ${from} = ${d} degrees.`, `${g} × ${d} = ${show(gd)} gram-degrees.`, `Each costs ${c} J: ${show(gd)} × ${c} = ${show(answer)} J.`],
      slips: [{ value: Math.round(gd * 4.2), tolerance: 1, say: `You used the 4.2 of water. This is ${name}.` }, { value: gd, say: `Those are the gram-degrees. Each of them costs ${c} J.` }, { value: Math.round(g * to * c), tolerance: 1, say: `It is at ${from} °C already. Only the climb costs anything.` }],
    }
  } },

  climb: { step: 'rule', make: (random) => {
    const [name, c] = pick(random, METALS), g = pick(random, [200, 400, 500, 1000]), answer = pick(random, [5, 10, 20, 30, 50]), one = round(g * c, 1), joules = round(one * answer, 0)
    return {
      ask: `**${show(joules)} J** go into **${g} g** of ${name}. By how many degrees does it get warmer? (Specific heat: ${c}.)`, answer, unit: 'degrees', tolerance: 0.1,
      steps: [`One degree for the whole piece costs ${g} × ${c} = ${one} J.`, `${show(joules)} ÷ ${one} = ${answer} degrees.`],
      slips: [{ value: round(joules / g / 4.2, 2), tolerance: 0.05, say: `You used the 4.2 of water. This is ${name}.` }, { value: round(joules / g, 1), say: `That is how many joules each gram gets. A gram needs ${c} of them for one degree.` }],
    }
  } },

  atoms: { step: 'why', make: (random) => choice(random, pick(random, ATOMS)) },

  lighter: { step: 'why', make: (random) => {
    const times = pick(random, [2, 3, 4, 5]), light = pick(random, [20, 25, 30, 40]), answer = pick(random, [0.1, 0.12, 0.15, 0.2, 0.25]), c = round(times * answer, 2)
    return {
      ask: `An atom of metal A weighs **${light}** and one of metal B **${light * times}**. A has a specific heat of **${c}**. If every atom wants the same heat, what should the specific heat of B be?`, answer, unit: 'J', tolerance: 0.006,
      steps: [`An atom of B is ${light * times} ÷ ${light} = ${times} times as heavy.`, `So a gram of B has ${times} times fewer atoms.`, `It needs ${times} times less heat: ${c} ÷ ${times} = ${answer} J.`],
      slips: [{ value: round(c * times, 2), tolerance: 0.01, say: 'Heavier atoms means *fewer* of them in a gram. So a gram needs less heat, and not more.' }, { value: times, tolerance: 0.01, say: 'That is how many times as heavy the atoms of B are. What does it do to the heat for one gram?' }],
    }
  } },

  object: { step: 'capacity', make: (random) => {
    const [thing, name, c] = pick(random, [['A mug', 'china', 0.9], ['A pan', 'iron', 0.45], ['A pot', 'copper', 0.39], ['A bowl', 'glass', 0.8], ['A pot', 'aluminium', 0.9]]), g = pick(random, [200, 400, 600, 800, 1500]), answer = round(g * c, 1)
    return {
      ask: `${thing} of ${name} weighs **${g} g**, and ${name} has a specific heat of **${c}**. What is the heat capacity of the whole thing?`, answer, unit: 'J a degree', tolerance: 0.5,
      steps: ['The heat capacity is what the whole thing needs for one degree.', `Each gram needs ${c} J: ${g} × ${c} = ${answer} J a degree.`],
      slips: [{ value: round(g / c, 1), say: `You divided. Every one of the ${g} grams needs ${c} J, so multiply.` }, { value: round(g * 4.2, 1), say: `That would be right for water. This is ${name}.` }],
    }
  } },

  together: { step: 'capacity', make: (random) => {
    const [name, c, m] = pick(random, [['iron', 0.45, 1000], ['iron', 0.45, 2000], ['aluminium', 0.9, 500], ['aluminium', 0.9, 1000], ['china', 0.9, 400]]), w = pick(random, [500, 1000, 1500, 2000]), d = pick(random, [10, 20, 50, 60]), pot = round(m * c, 1), water = Math.round(w * 4.2), both = pot + water, joules = Math.round(both * d), answer = joules / 1000
    return {
      ask: `A pot of ${name} weighs **${m} g** and holds **${w} g** of water. How many **kJ** make both **${d} degrees** warmer? (${name[0].toUpperCase()}${name.slice(1)}: ${c}, water: 4.2.)`, answer, unit: 'kJ', tolerance: 0.3,
      steps: [`One degree costs ${m} × ${c} = ${pot} J for the pot.`, `And ${w} × 4.2 = ${water} J for the water.`, `Together: ${pot} + ${water} = ${both} J for each degree.`, `${show(both)} × ${d} = ${show(joules)} J.`, `In thousands: ${show(joules)} ÷ 1000 = ${answer} kJ.`],
      slips: [{ value: round(water * d / 1000, 2), tolerance: 0.2, say: 'That is only the water. The pot has to get hot too.' }, { value: joules, tolerance: 1, say: 'That is right in joules. The question asks for kilojoules.' }, { value: round((m + w) * 4.2 * d / 1000, 2), tolerance: 0.2, say: `You treated the pot as if it were water. It is ${name}.` }],
    }
  } },

  meet: { step: 'meet', make: (random) => {
    const [name, c, m, w] = pick(random, [['iron', 0.45, 1000, 500], ['iron', 0.45, 2000, 1000], ['aluminium', 0.9, 500, 300], ['aluminium', 0.9, 700, 350], ['copper', 0.39, 1000, 400], ['lead', 0.13, 2000, 500]]), tw = pick(random, [10, 15, 20]), spare = pick(random, [50, 60, 70, 80]), hot = round(m * c, 1), water = Math.round(w * 4.2), extra = round(spare * hot, 0), both = hot + water, up = round(extra / both, 1), answer = round(tw + up, 1)
    return {
      ask: `**${m} g** of ${name} at **${tw + spare} °C** go into **${w} g** of water at **${tw} °C**. Nothing else takes any heat. Where does it settle? (${name[0].toUpperCase()}${name.slice(1)}: ${c}, water: 4.2. One digit after the point.)`, answer, unit: '°C', tolerance: 0.15,
      steps: [`One degree costs ${m} × ${c} = ${hot} J for the metal, and ${w} × 4.2 = ${water} J for the water.`, `The metal is ${tw + spare} − ${tw} = ${spare} degrees hotter, so the extra is ${spare} × ${hot} = ${show(extra)} J.`, `One degree for both costs ${hot} + ${water} = ${both} J.`, `${show(extra)} ÷ ${both} = ${up} degrees for everybody.`, `On top of the cold temperature: ${tw} + ${up} = ${answer} °C.`],
      slips: [{ value: round(tw + m * spare / (m + w), 1), tolerance: 0.15, say: 'You shared by the grams. But a gram of metal costs less than a gram of water. Share by what one degree costs for each.' }, { value: up, tolerance: 0.15, say: `That is how much everybody goes up. They start from ${tw} °C.` }, { value: round(tw + extra / water, 1), tolerance: 0.15, say: 'You shared the extra over the water only. The metal keeps its share too.' }],
    }
  } },

  nearer: { step: 'meet', make: (random) => choice(random, pick(random, NEARER)) },

  find: { step: 'unknown', make: (random) => {
    const [m, w, up] = pick(random, [[200, 200, 7], [300, 400, 6], [500, 300, 11], [500, 500, 6], [400, 200, 5], [600, 400, 8], [250, 300, 4]]), tw = 20, end = tw + up, one = Math.round(w * 4.2), joules = one * up, drop = 100 - end, gd = m * drop, answer = round(joules / gd, 2)
    return {
      ask: `**${m} g** of a metal come out of boiling water at **100 °C** and go into **${w} g** of water at **${tw} °C**. It settles at **${end} °C**. What is the specific heat of the metal? (Two digits after the point.)`, answer, unit: 'J', tolerance: 0.011,
      steps: [`The water climbed ${end} − ${tw} = ${up} degrees. One degree costs it ${w} × 4.2 = ${one} J, so it got ${up} × ${one} = ${show(joules)} J.`, `The metal gave that. It dropped 100 − ${end} = ${drop} degrees: ${m} × ${drop} = ${show(gd)} gram-degrees.`, `Each was worth ${show(joules)} ÷ ${show(gd)} = ${answer} J.`],
      slips: [{ value: round(joules / (m * up), 2), tolerance: 0.02, say: `You divided by the *water's* climb. The metal dropped from 100 to ${end} °C.` }, { value: round(joules / (m * 80), 2), tolerance: 0.004, say: `You let the metal drop all the way to ${tw} °C. It stopped at ${end} °C.` }, { value: joules, tolerance: 1, say: 'That is how many joules the metal gave. Share them out over its gram-degrees.' }],
    }
  } },

  careful: { step: 'unknown', make: (random) => choice(random, pick(random, CAREFUL)) },

  ...MODEL_KINDS,
}
