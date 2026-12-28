// Lesson 2: Heat and energy. The same shape as lesson 1 (see temperature.js).
import { DERIVE } from './heatDerive.js'
import { GLOSSARY, HELP } from './heatGlossary.js'
import { modelSteps } from './heatModel.js'
import { KINDS } from './heatProblems.js'

export const heat = {
  id: 'heat', file: 'water.py', kinds: KINDS, glossary: GLOSSARY, help: HELP, derive: DERIVE,
  title: 'Heat and energy',
  question: 'What does a bath have more of than a cup?',
  before: 'You need lesson 1: what temperature is, and how to build a small model in Python. Everything else is explained here. The test on lesson 1 is at the end of this lesson, under Practise.',
  steps: [
    {
      id: 'bath', title: 'A cup and a bath', words: ['energy'], problems: ['total', 'times'], figure: 'amounts',
      read: `
Take a cup of water out of a warm bath. Both are at 40 °C. In lesson 1 you saw why: the particles in the cup move just as hard, on average, as the ones in the bath.

Now put the cup in a cold room, and imagine the bath in another room just like it. Come back in an hour.

- The cup is cold, and its room feels as cold as before.
- The bath is still warm, and its room is less cold.

The thermometer said that they were the same. So the bath has more of something that a thermometer can't show. What is it?

Think of the particles again. Each one moves, and moving particles can set others moving. That's what happens to the air of the room: particles of the bath knock against it and pass on some of their motion. A cup has a certain number of particles that can do this. A bath has hundreds of times as many.

So there are two different questions:

| Question | What answers it |
|---|---|
| How hard does **one** particle move, on average? | temperature |
| How much is there in **all** of them together? | energy |

**Energy** is what you get when you add up all the particles. It grows when they move harder, and it also grows when there are more of them.

The picture below shows both at once. The *height* of a box is how hot the water is. The *width* is how much water there is. The energy is the whole **area**.

**How many times as much?** If the water is equally hot, only the amount counts. A cup holds 200 g and a bath 150,000 g. That's 150,000 ÷ 200 = 750 cups, and each cupful has the same energy. So the bath has **750 times** as much.

(Particles also pull on each other, and that counts as energy too. It doesn't matter as long as water stays liquid. When ice melts it does, and a later lesson is about that.)`,
      worked: { ask: 'A pot with 3000 g of water and a glass with 250 g are both at 60 °C. Compare their temperature and their energy.', steps: [
        'The temperature is the same for both: 60 °C. Each particle moves equally hard, on average.',
        'The pot has more water: 3000 ÷ 250 = 12 glasses.',
        'Each of those has as much energy as the glass, so the pot has **12 times** the energy.',
      ] },
      again: `Think of money in a crowd. The *average* tells you how rich a typical person is, and the *total* tells you what the whole crowd could buy. Ten people with 40 dollars each and a thousand people with 40 dollars each have the same average. But the thousand could buy a house together. Temperature is the average. Energy is the total.`,
    },
    {
      id: 'joule', title: 'Where does warmth come from?', words: ['joule'], problems: ['lift', 'account'],
      read: `
Rub your hands together, hard. They get warm. But nothing hot touched them, so where did the warmth come from?

It came from the rubbing. You put motion in, and warmth came out. In the 1840s an English brewer, James Joule, wanted to know *how much* warmth you get for how much motion. This is what he built:

- A paddle stands in a closed pot of water.
- A string runs from the paddle to a heavy weight.
- The weight sinks, the string turns the paddle, and the paddle stirs the water.

The water got warmer. Only by a fraction of a degree, but it was always the same fraction for the same fall. Twice the fall gave twice the warming.

So the falling weight lost something, the water gained something, and the two always matched. That something is **energy**. A lifted weight has it because it's high up. A thrown ball has it because it moves. Warm water has it because its particles move. It can go from one form into another, and:

> **Energy is never made and never lost. It only moves, or changes its form.**

Nobody has ever found an exception. So if some seems to be missing, it went somewhere, and you can go and look for it. You'll do that at the end of this lesson.

**We need a unit.** Energy is measured in **joules**, written **J**. One joule is about what it takes to lift a small apple, 100 g, by one metre.

- 5 apples up 1 metre: that's lifting one apple five times, so 5 J.
- 1 apple up 3 metres: that's one metre three times, so 3 J.
- 5 apples up 3 metres: 5 × 3 = **15 J**.

So: **joules = apples × metres**. A kilogram is 10 apples.

**And when it falls again?** Coming down, the energy of being high turns into motion. Then it hits the floor and lies still. Is the energy gone? No. The particles of the floor and of the thing itself now shake a little harder. It has become warmth, spread so thin that you don't notice it.`,
      worked: { ask: 'You lift a 2 kg brick onto a shelf, 3 m up. How much energy did the brick get? Later it falls down. Where is the energy after that?', steps: [
        '2 kg is 2 × 10 = 20 apples.',
        '20 apples up 3 metres: 20 × 3 = **60 J**.',
        'While it falls, that turns into motion.',
        'After the crash nothing is high and nothing moves. So the 60 J are in the particles of the brick, the floor and the air. All of them are very slightly warmer.',
      ] },
      again: `Think of a fixed number of coins that are passed around a table. A coin may lie in front of you, or in front of somebody else, or be in someone's pocket. Coins never appear and never vanish. If you count too few, you don't say "a coin has stopped existing". You ask who has it. A joule is one coin.`,
    },
    {
      id: 'flow', title: 'Heat is energy on the move', words: [], problems: ['flow', 'elsewhere'],
      read: `
In daily life "heat" can mean almost anything. From here on we'll use it for one thing only:

> **Heat is energy that moves from a hotter thing to a colder one, because one is hotter.**

So water doesn't *contain* heat. It contains energy, and heat is what we call that energy while it crosses over. Rain is like that: rain falls into a lake, but nobody says that the lake is full of rain. It's full of water.

**Which way does it go?** Always from hot to cold, by itself. And only the *temperature* decides that, not who has more energy.

Drop a red-hot needle into a bath. The bath has far more energy than that tiny needle. Yet energy goes from the needle to the bath. Look at the place where they touch: each particle of the needle shakes much harder than the water particles beside it. So when they bump, the needle's particles lose and the water's gain. It's a matter of one against one, and the size of the crowd behind them doesn't count.

**When does it stop?** When both are equally hot. That's *settling* from lesson 1. Now you can say it better: heat flows until the temperatures are the same.

**Cold is not a thing.** An ice cube in your drink doesn't give off cold. The drink gives energy to the ice, and has less of it afterwards. When you open the door in winter, it feels as if cold comes in. In fact warm air goes out, and your skin gives its energy to the colder air that takes its place.

**The books must balance.** What the hot thing gives, others get. A hot stone gives off 5000 J in a bucket of water, and the water got 4600 J of it. Then 5000 − 4600 = **400 J** went elsewhere: into the bucket, and into the air.`,
      worked: { ask: 'A spoon at 20 °C goes into tea at 80 °C. The tea gives off 900 J, and the spoon gets 750 J. Which way does heat flow, when does it stop, and what about the other joules?', steps: [
        'The tea is hotter, so heat flows from the tea into the spoon.',
        'It stops when both are at the same temperature, a bit below 80 °C.',
        '900 − 750 = **150 J** didn\'t go into the spoon. They went into the cup and the air, which are also colder than the tea.',
      ] },
      again: `Two crowds stand in one hall, and everybody keeps bumping into their neighbours. On the left they push hard, and on the right they push gently. Where the crowds meet, the hard pushers get slowed down and the gentle ones get shoved. It makes no difference that the crowd on the right might be a hundred times bigger. What decides is who pushes harder at the place where they touch.`,
    },
    {
      id: 'watt', title: 'How fast does it come?', words: ['watt', 'kilojoule', 'kJ'], problems: ['supply', 'howlong'],
      read: `
Look at the bottom of a kettle. It says something like 2000 W. That W is a **watt**, and it means **one joule every second**.

So this kettle puts 2000 J into the water in every second that it runs.

- After 1 second: 2000 J.
- After 10 seconds: 10 × 2000 = 20,000 J.
- After 3 minutes, which is 3 × 60 = 180 seconds: 180 × 2000 = 360,000 J.

**joules = watts × seconds**

Watts are not an amount. They say how *fast* energy comes, just as "5 litres a minute" says how fast a tap runs, and not how much is in the bucket. A small heater that runs for a long time can give more energy than a big one that runs for a moment.

**Big numbers.** 360,000 J is a mouthful, so we count in thousands. 1000 joules are one **kilojoule**, written **kJ**. That's the same *kilo* as in kilogram and kilopascal. 360,000 ÷ 1000 = **360 kJ**.

**Backwards.** You need 60,000 J, and your heater has 300 W. Every second brings 300 of them. How many seconds until you have them all? 60,000 ÷ 300 = **200 seconds**.

And you? A person who sits still gives off about 100 W. Ten people warm a room like a small heater.`,
      worked: { ask: 'A 500 W heater runs for 4 minutes. How many kilojoules is that? And how long does it need for 90 kJ?', steps: [
        'Watts count joules each *second*, so first turn the minutes into seconds: 4 × 60 = 240 seconds.',
        'Every second brings 500 J: 240 × 500 = 120,000 J.',
        'In thousands: 120,000 ÷ 1000 = **120 kJ**.',
        'Now backwards. 90 kJ is 90 × 1000 = 90,000 J.',
        '90,000 ÷ 500 = **180 seconds**, or 3 minutes.',
      ] },
      again: `Watts are like a wage per hour, and joules are like the money. Someone who earns 20 an hour has nothing yet when the day begins. After 8 hours they have 160. To know the money you need both: the wage *and* the time. And if you know how much money you want, you divide by the wage to see how long you'll have to work.`,
    },
    {
      id: 'need', title: 'How much does water need?', words: ['gram-degree'], problems: ['need', 'warmby'], figure: 'boxes',
      read: `
Now we can ask Joule's question properly. How much energy does it take to make water warmer?

Start as small as possible: **one gram of water, one degree warmer**. That takes about **4.2 J**. (One gram is about 20 drops.)

That is a lot more than it sounds. It's an apple, lifted higher than the ceiling, for 20 drops of water and a single degree. No wonder that Joule needed so many falls to see anything.

Now make it bigger, in two ways.

- **More water.** Two grams are twice as many particles, and each wants its share. So twice the energy.
- **More degrees.** Going up two degrees is going up one degree, twice. So again twice the energy.

Say you want to make tea with 250 g of water. It is at 20 °C, and you want 80 °C.

1. How far does it have to climb? 80 − 20 = **60 degrees**. This is a *change* in temperature, and not a temperature.
2. How many times must one gram climb one degree? 250 grams, 60 degrees each: 250 × 60 = 15,000 times. Let's call these **gram-degrees**.
3. Each costs 4.2 J: 15,000 × 4.2 = 63,000 J.
4. In thousands: **63 kJ**.

In one line: **energy = 4.2 × grams × degrees**.

**Backwards.** You put 21,000 J into 500 g of water. How much warmer does it get? Making all of it *one* degree warmer costs 500 × 4.2 = 2100 J. And 21,000 ÷ 2100 = 10. So it gets **10 degrees** warmer.

**When is this true?** For water, while it is liquid. You know from lesson 1 that icy water stays at 0 °C and boiling water at 100 °C, whatever you put in. Other materials have another number than 4.2, and lesson 3 is about those.

One handy fact: a litre of water weighs 1000 g.

And where does 4.2 come from? From measuring. You shouldn't just believe it, so in "Model it" you'll find that number yourself.`,
      worked: { ask: 'How much energy warms 2 litres of water from 15 °C to 40 °C? And how much warmer does the same water get from 42 kJ?', steps: [
        '2 litres are 2 × 1000 = 2000 g.',
        'The climb: 40 − 15 = 25 degrees.',
        '2000 × 25 = 50,000 gram-degrees.',
        '50,000 × 4.2 = 210,000 J, which is **210 kJ**.',
        'Now backwards. One degree for all of it costs 2000 × 4.2 = 8400 J.',
        '42 kJ is 42,000 J, and 42,000 ÷ 8400 = **5 degrees**.',
      ] },
      again: `Imagine that you have to carry bricks upstairs. One brick, one floor, costs you 4.2 of something. 250 bricks up 60 floors is 250 × 60 trips of one brick and one floor. So count the trips first, and then multiply by what each one costs. Bricks are grams, floors are degrees. It doesn't matter whether you carry many bricks up a few floors or a few bricks up many floors: only the number of trips counts.`,
    },
    {
      id: 'give', title: 'What the bath can give', words: [], problems: ['give'],
      read: `
When water cools, it gives back exactly what it took to warm it. It has to, because energy is never lost. So the same rule works in both directions.

Now back to the cold rooms. Both are at 15 °C, and the water starts at 40 °C.

**How far can it cool?** Only down to 15 °C, because then it's as cold as the room, and heat stops flowing. That is 40 − 15 = 25 degrees.

- **The cup**, 200 g: 200 × 25 = 5000 gram-degrees. 5000 × 4.2 = 21,000 J, so **21 kJ**.
- **The bath**, 150,000 g: 150,000 × 25 = 3,750,000 gram-degrees. Times 4.2 that's 15,750,000 J, so **15,750 kJ**.

750 times as much, as we said in the first step. Now it's a number of joules.

What does that do to a room? To make the *air* of a small bathroom one degree warmer takes about 20 kJ. The cup has just enough for that, once. But the walls are cold too, and they take most of it. So you notice nothing. The bath has enough to warm the air and quite a bit of the walls.

That answers the question of this lesson. The bath and the cup have the same temperature. **The bath has more energy**, and so it can give more.

**One thing to be careful about.** "How much energy can it give?" has no answer until you say *how far it may cool*. The same bath gives nothing at all to a room at 40 °C.`,
      worked: { ask: 'A bottle with 2 litres of water at 60 °C lies in a bed at 20 °C until it has settled. How much heat does it give off? (The bed hardly changes its temperature.)', steps: [
        '2 litres are 2000 g.',
        'It cools down to 20 °C: 60 − 20 = 40 degrees.',
        '2000 × 40 = 80,000 gram-degrees.',
        '80,000 × 4.2 = 336,000 J, so **336 kJ**.',
      ] },
      again: `Water behind a dam can only do work by flowing *down*. How much it can do depends on how much water there is, and on how far it can fall. A lake that lies as low as the valley does nothing, however big it is. Grams are the amount of water, and degrees above the room are the height of the fall.`,
    },
    {
      id: 'mix', title: 'Where will it settle?', words: [], problems: ['mix', 'crossed'], figure: 'mixing',
      read: `
You pour hot water into cold water. It settles at one temperature. In lesson 1 you could only wait and see which one. Now you can work it out beforehand, because the books must balance:

> **What the hot water gives, the cold water gets.**

**Equal amounts** are easy. 200 g at 20 °C and 200 g at 70 °C: every degree that the hot water drops, the cold water climbs. They meet in the middle, at 45 °C.

**Unequal amounts** need a little more. Take 300 g at 20 °C, and pour in 200 g at 70 °C.

1. Pretend for a moment that *everything* is at 20 °C. What does the hot water have on top of that? It is 70 − 20 = 50 degrees higher.
2. 200 g, each 50 degrees higher: 200 × 50 = 10,000 gram-degrees extra.
3. After mixing, that extra is shared by all of the water: 300 + 200 = 500 g.
4. 10,000 ÷ 500 = 20 degrees for everyone.
5. We pretended to start at 20 °C, so it settles at 20 + 20 = **40 °C**.

**Check the books.** The hot water dropped 70 − 40 = 30 degrees: 200 × 30 = 6000 gram-degrees given. The cold water climbed 40 − 20 = 20 degrees: 300 × 20 = 6000 gram-degrees taken. They match.

**Where is the 4.2?** Every gram-degree costs 4.2 J on both sides, so it makes no difference to where they meet. You need it only when you ask how many *joules* crossed over: 6000 × 4.2 = 25,200 J.

**What we assumed.** Both are water. And nothing else takes part: no cup, no air. That's never quite true. How much does it matter? That's a question for a model, and you'll test it.`,
      worked: { ask: 'A bucket holds 4000 g of water at 10 °C. You add 1000 g at 60 °C. Where does it settle, and how much heat crosses over?', steps: [
        'How much hotter is the hot water? 60 − 10 = 50 degrees.',
        'The extra: 1000 × 50 = 50,000 gram-degrees.',
        'It\'s shared by 4000 + 1000 = 5000 g: 50,000 ÷ 5000 = 10 degrees.',
        'It settles at 10 + 10 = **20 °C**.',
        'The cold water got 4000 × 10 = 40,000 gram-degrees, and 40,000 × 4.2 = 168,000 J, so **168 kJ**.',
      ] },
      again: `Two groups of friends share their snacks. The 3 on the left have 20 each. The 2 on the right have 70 each. If everyone is to have the same, leave 20 with everybody. The 2 on the right then have 50 each to spare, so 100 together. Share those out over all 5: 20 each. Everyone ends with 40. The bigger group pulls the result closer to where it started.`,
    },
    ...modelSteps,
  ],
  done: `You can now tell two things apart that most people mix up. **Temperature** is how hard the particles move on average. **Energy** is what they have all together, counted in joules. Heat is energy that crosses over from hot to cold, and what one side gives, the other sides get.

And your model grew up. It takes two inputs instead of one. It was built from one experiment and passed on another that it had never seen. Then it failed, always in the same direction, and that told you more than its successes: something in the mixing takes heat that you hadn't counted.

**The test on this lesson comes in lesson 3.** Until then, **Review** brings single questions back when they're due.

**Next, lesson 3:** the mug took more than 4 kJ, and yet it's no water. How much energy do *other* things need, and how do you measure that for something you can't pour?`,
}
