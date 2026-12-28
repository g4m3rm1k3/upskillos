// Lesson 4: How fast heat flows. The same shape as lesson 1 (see temperature.js).
import { DERIVE } from './flowDerive.js'
import { GLOSSARY, HELP } from './flowGlossary.js'
import { modelSteps } from './flowModel.js'
import { KINDS } from './flowProblems.js'

export const flow = {
  id: 'flow', file: 'flow.py', kinds: KINDS, glossary: GLOSSARY, help: HELP, derive: DERIVE,
  title: 'How fast heat flows',
  question: 'Why does a lid keep tea hot?',
  before: 'You need lesson 2 (joules and watts) and lesson 3 (heat capacity). Everything else is explained here. The test on lesson 3 is at the end of this lesson, under Practise.',
  steps: [
    {
      id: 'rate', title: 'How much, or how fast?', words: ['heat flow'], problems: ['rate', 'left'],
      read: `
You can already work out *how much* heat a cup of tea has to give before it's cold. But that doesn't tell you *when* it will be cold. The same tea takes ten minutes in a thin metal cup, and hours in a good flask. The amount of heat is the same. What differs is how fast it leaves.

You know a unit for "how fast": the **watt**, one joule every second. A heater of 300 W puts 300 J into the water each second. In the same way, a cup can *lose* 30 J each second. Then its **heat flow** is 30 W.

**How do you measure it?** You can't see heat leaving. But you can see the temperature drop, and you know what each degree is worth.

A cup holds 200 g of water. In 60 seconds it cools by 2 degrees.

1. One degree of this water is worth 200 × 4.2 = 840 J.
2. It dropped 2 degrees, so it lost 2 × 840 = 1680 J.
3. That took 60 seconds: 1680 ÷ 60 = **28 J each second, so 28 W**.

Three numbers that belong together, and that people often mix up:

| | tells you | unit |
|---|---|---|
| temperature | how hot it is | °C |
| energy | how much there is to lose | J |
| heat flow | how fast it's leaving | W |

Think of a bathtub without its plug: how high the water stands, how much water there is, and how fast it runs out.

**One thing to be careful about.** Those 28 W are true for *this* minute. Later, when the cup is cooler, it may lose less. That's what the next step is about.`,
      worked: { ask: 'A pot with 1000 g of soup (count it as water) cools from 80 °C to 77 °C in 5 minutes. What is the heat flow?', steps: [
        'One degree is worth 1000 × 4.2 = 4200 J.',
        'It dropped 80 − 77 = 3 degrees: 3 × 4200 = 12,600 J.',
        '5 minutes are 5 × 60 = 300 seconds.',
        '12,600 ÷ 300 = **42 W**.',
      ] },
      again: `You have some savings, and you spend from them. The *amount* you have is one thing. How much you spend *each day* is another. With 1000 in the bank and 10 a day you can go on for a long time, and with 100 a day you can't. The heat flow is what the cup spends each second.`,
    },
    {
      id: 'gap', title: 'The bigger the gap, the faster', words: [], problems: ['gapflow', 'gapchoice'],
      read: `
Tea at 80 °C in a room at 20 °C loses heat quickly. At 25 °C it hardly changes any more. And at 20 °C it stops completely. So what counts is not how hot the tea is, but **how much hotter than the room**. Let's call that the *gap*.

**Why should that be?** Look at the place where they touch. On one side are particles of the tea, on the other those of the room, and they keep knocking against each other. The knocks go *both ways*.

- The hot side passes energy across. The hotter it is, the more. Let's say 80 units a second at 80 °C.
- The cold side passes some back. At 20 °C that's 20 units a second.
- What really gets across is the *difference*: 80 − 20 = 60.

Cool the tea to 50 °C. Now 50 go one way and 20 come back, so 30 get across. The gap was halved, from 60 to 30 degrees, and so was the flow. At 20 °C, 20 go and 20 come back. Nothing has stopped moving, and still nothing gets across. That's what "settled" really means.

So heat flow and gap are **proportional**: twice the gap, twice the flow, and no gap, no flow.

**Use it.** A cup loses 30 W when it is 60 degrees hotter than the room.

1. For one degree of gap that's 30 ÷ 60 = 0.5 W.
2. When the gap is 40 degrees, it loses 40 × 0.5 = **20 W**.

This is called *Newton's law of cooling*, and it's more than 300 years old.

**When is this true?** When the heat goes through a wall, or into the air beside it, and the gap isn't huge. It isn't exact. Something that glows, or steams, loses more than this rule says. You'll meet both of them soon.`,
      worked: { ask: 'A radiator at 60 °C gives off 800 W in a room at 20 °C. How much does it give off at 45 °C?', steps: [
        'The gap was 60 − 20 = 40 degrees, and 800 ÷ 40 = 20 W for each degree.',
        'The new gap is 45 − 20 = 25 degrees.',
        '25 × 20 = **500 W**.',
      ] },
      again: `Two rooms are joined by a door, and children run about in both. The more there are in a room, the more of them happen to run out of its door. With 80 children on the left and 20 on the right, many cross to the right and a few cross back. With 20 in each, as many go as come. They still run, but the numbers don't change. The flow comes from the *difference* between the two rooms, and not from how full one of them is.`,
    },
    {
      id: 'area', title: 'More skin, more loss', words: [], problems: ['areaflow', 'areachoice'],
      read: `
Pour the same soup once into a mug, and once onto a wide flat plate. The plate is cold first. Same soup, same temperature, same room. But on the plate, far more of the soup touches the air.

Heat can only leave where the hot thing *ends*: through its surface. Twice as much surface means twice as many places where particles can pass something on. So **twice the area, twice the flow**.

**We measure area in square metres.** A square metre is a square of 1 m by 1 m. The outside of a mug has about 0.03 square metres, and your skin nearly 2.

**Joining the two rules.** In a room with still air, something warm loses about 10 W for *each square metre* and *each degree* of gap. So:

> **heat flow = 10 × area × gap**, in still air

A closed can with 0.05 square metres of surface is 40 degrees hotter than the room.

1. For one degree of gap: 10 × 0.05 = 0.5 W.
2. For 40 degrees: 0.5 × 40 = **20 W**.

The 10 isn't a law of nature. It's a rough number for quiet air, and between 5 and 15 is normal. Wind makes it much bigger.

**Why small things cool fast.** Take a cube of water with sides of 1 cm. It holds 1 gram and has 6 sides, so 6 square centimetres of skin for one gram. Now a cube with sides of 10 cm. It holds 1000 grams, and has 6 sides of 100, so 600 square centimetres. That's only 0.6 for each gram. *The big cube has ten times less skin for each gram.* So it cools ten times more slowly.

That's why crumbs cool before the loaf, why babies need warmer clothes than adults, and why a radiator is made of thin plates.`,
      worked: { ask: 'The outside of a pot has 0.2 square metres, and it is 50 degrees hotter than the still air. How much heat does it lose each second? What if you could wrap half of it up perfectly?', steps: [
        'For one degree: 10 × 0.2 = 2 W.',
        'For 50 degrees: 2 × 50 = **100 W**.',
        'If half of the surface loses nothing, only 0.1 square metres are left: 10 × 0.1 × 50 = **50 W**.',
      ] },
      again: `A hall full of people has to be emptied. How fast that goes depends on how many doors there are, and not on how nice the hall is. A plate of soup is a hall with doors all around, and a mug has only a few. For each person in a small room, there is a door nearby. In a huge hall, most people stand far away from any.`,
    },
    {
      id: 'wall', title: 'Through the wall', words: ['conductivity'], problems: ['wallflow', 'feels'], figure: 'conduct',
      read: `
Put a metal spoon and a wooden spoon into hot soup. After a minute you can hardly hold the metal one, and the wooden one is fine. Heat travels *through* metal easily, and through wood badly.

Inside a solid, particles pass the shaking on to their neighbours, one after another, like a bucket going from hand to hand along a row of people. In metals there are also tiny loose particles that run about and carry energy far. That's why metals are so good at it.

How well a material does it is its **conductivity**. It says how many watts go through a block of 1 square metre that is 1 metre thick, for each degree of gap between its two sides:

| Copper | Aluminium | Steel | Glass | Water | Wood | Foam | Still air |
|---|---|---|---|---|---|---|---|
| 400 | 240 | 50 | 1 | 0.6 | 0.15 | 0.04 | 0.025 |

Copper is 10,000 times as good as foam! And look at the last one. Still air hardly lets anything through. Foam is so good only because it's full of tiny bubbles, in which the air can't move. A woollen jumper works in the same way.

**And the thickness?** Through a wall that's twice as thick, the gap is spread over twice the way. Each layer sees only half as much difference. So **twice as thick, half the flow**.

> **heat flow = conductivity × area × gap ÷ thickness**

Thickness has to be in metres. A foam box has 0.5 square metres of wall, 2 cm thick, and it is 20 degrees colder inside than out.

1. 2 cm are 0.02 m.
2. 0.04 × 0.5 = 0.02 W, for one degree and a wall 1 m thick.
3. For 20 degrees: 0.02 × 20 = 0.4 W.
4. But it's only 0.02 m thick, so much more gets through: 0.4 ÷ 0.02 = **20 W**.

**A riddle from lesson 1, solved.** Metal in a room feels colder than wood, although a thermometer says they're the same. Now you know why. Your hand is at 33 °C, so heat flows out of it into both. Metal carries it away at once and keeps your skin cold. Wood doesn't, so the place you touch warms up. You don't feel *temperature*. You feel **how fast heat leaves you**.`,
      worked: { ask: 'A steel plate of 0.1 square metres is 5 mm thick. One side is 2 degrees hotter than the other. How much heat flows through? And through wood of the same size? (Steel 50, wood 0.15.)', steps: [
        '5 mm are 0.005 m.',
        'Steel: 50 × 0.1 × 2 = 10, and 10 ÷ 0.005 = **2000 W**.',
        'Wood: 0.15 × 0.1 × 2 = 0.03, and 0.03 ÷ 0.005 = **6 W**.',
        'That\'s more than 300 times less, and it\'s why pots have wooden handles.',
      ] },
      again: `A crowd wants to get through a corridor. A slippery floor lets them rush, and deep sand slows them down: that's the material. A wide corridor lets more of them through: that's the area. If they push harder at one end, they go faster: that's the gap. And a long corridor takes longer: that's the thickness. Three things help and one hinders, so you multiply by three and divide by one.`,
    },
    {
      id: 'row', title: 'One layer after another', words: ['resistance'], problems: ['rowflow', 'weakest'], figure: 'layers',
      read: `
Heat that leaves a wrapped-up can has to get through the foam *and then* out into the air. One hurdle after the other. How do you count them together?

Turn the question round. Don't ask how much gets through. Ask **how much gap it takes to push 1 W through**. That's called the **resistance**, in degrees for each watt. Good conductors have little of it, and foam has a lot.

Why is that handy? Because in a row, the *same* watts have to pass every layer. If 1 W needs 5 degrees to get through the foam, and then 2 degrees to get from the foam into the air, it needs 5 + 2 = 7 degrees altogether. **Resistances in a row simply add up.**

So for a gap of 35 degrees:

1. All of the resistance: 5 + 2 = 7 degrees for each watt.
2. How many watts can 35 degrees push through? 35 ÷ 7 = **5 W**.

> **heat flow = gap ÷ resistance**

**Which layer matters?** The one with the largest resistance. Say a steel can has a wall with a resistance of 0.0002, and the air outside has 2. Make the steel twice as thick, and you get 2.0004 in place of 2.0002. Nobody will ever notice. Put foam with a resistance of 5 around it, and you go from 2 to 7. The flow drops to less than a third.

So ask first: *what is holding the heat back now?* Improving anything else is wasted work. That's true of queues, factories and computers too.

**Where do the numbers come from?** From the two rules you know.

- For a wall: thickness ÷ (conductivity × area).
- For still air at a surface: 1 ÷ (10 × area).

For our can with 0.05 square metres: 10 × 0.05 = 0.5, and 1 ÷ 0.5 = **2** degrees for each watt.`,
      worked: { ask: 'A window has a resistance of 0.004 for the glass, and 0.1 for the still air on each side, in degrees for each watt. Inside it\'s 20 degrees warmer than outside. How much heat is lost? What holds it back?', steps: [
        'In a row: air, glass, air. 0.1 + 0.004 + 0.1 = 0.204 degrees for each watt.',
        '20 ÷ 0.204 = **98 W**.',
        'Nearly all of the resistance is in the *air*. The glass does almost nothing except keep the air still and the wind out.',
        'That\'s why a second pane helps. It isn\'t the glass, it\'s the extra layer of air.',
      ] },
      again: `You have to pay a toll at two gates, one after the other: 5 at the first, 2 at the second. Each car needs 7 to get all the way. If you have 35, you can send 5 cars. Making the second gate cheaper helps a bit, and making the first one cheaper helps a lot. The money is the gap, the cars are the watts, and the tolls are the resistances.`,
    },
    {
      id: 'air', title: 'Wind, glow and steam', words: ['convection', 'radiation'], problems: ['steamflow', 'ways'],
      read: `
Still air is a wonderful insulator. So why does tea cool at all quickly? Because air doesn't stay still.

**1. The air moves off with the heat.** Air beside the cup warms up, gets lighter and rises. Cold air takes its place, warms up and rises too. So the cup always has *fresh* cold air at its side. Heat that is carried away by something that flows is called **convection**. When you blow, or when it's windy, it goes much faster: 50 or more in place of the 10.

**2. It glows.** Everything sends out light, but at everyday temperatures it's a kind that you can't see. You feel it when you hold your hand *beside* a hot stove, and not above it. That's **radiation**, and it needs no air at all. It's how the sun warms us. Around a cup of tea, about half of our "10" is really radiation.

**3. It steams.** This is the big one. The fastest particles at the surface of the tea break free and fly away. They take a lot of energy with them, and the slower ones stay behind. *Every gram of water that leaves takes about 2300 J.* (Why so much? That's for the lesson on melting and boiling.)

An open mug at 80 °C may lose a gram each minute:

1. That's 2300 J each minute.
2. A minute has 60 seconds: 2300 ÷ 60 = **38 W**.

All of the outside of the mug together loses only about 20 W! **The steam takes more than everything else.**

**So why does a lid help?** Now you can answer. The lid stops the steam. Water gathers on its underside and drips back. The lid also keeps warm air above the tea, so fresh cold air can't get in. It doesn't matter much what the lid is made of. A thin plastic one does it.

That's a good example of how to think. If you'd wrapped the mug in thick foam, but left it open, you'd have worked hard on the smaller part.

**And a flask?** It has a stopper against steam, *no air* between its two walls, so nothing can carry the heat, and a mirror on the inside, which sends the glow back. Three ways out, and all three are closed.`,
      worked: { ask: 'A pan of water at 90 °C loses 12 g of water in 4 minutes. How many watts go out as steam? The sides lose 40 W. What do you do first, put on a lid or wrap the sides?', steps: [
        '12 × 2300 = 27,600 J.',
        '4 minutes are 240 seconds: 27,600 ÷ 240 = **115 W**.',
        'That\'s nearly three times as much as the sides lose. So put on the lid first.',
      ] },
      again: `A shop loses money in three ways: a little at the till, some in the storeroom, and a lot through a back door that stands open. The owner buys a better till. It hardly helps. First find out *where* most of it goes, and close that door. The steam is the back door, and a lid closes it.`,
    },
    ...modelSteps,
  ],
  done: `You can now say how fast heat leaves, and why. Three things push it along: the gap, the area and a material that lets it through. Thickness holds it back, and layers in a row add up. The steam is a back door, and a lid closes it.

Your program found out something that no thermometer shows. By turning watts into resistance, you made a bent rule *straight*, and then you could read off how much the foam does and how much the air does. Turning a curve into a line is one of the most useful tricks there is with data.

And at the end your model was wrong again, in an interesting way. It thought that the tea loses the same watts all the time. But as it cools, the gap gets smaller, and so the flow does too. When you did it in four pieces, you got much closer.

**The test on this lesson comes in lesson 5.** Until then, **Review** brings single questions back when they're due.

**Next, lesson 5:** if four pieces are better than one, what about one for each minute? That's your first real model of a cooling cup, and it can say how warm your tea will be at any moment.`,
}
