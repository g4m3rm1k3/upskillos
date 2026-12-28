// Lesson 1: Temperature. Each step teaches one idea and then practises it. A step's `problems`
// names the kinds in temperatureProblems.js that practise it, and `words` lists the terms it
// introduces: temperature.test.js checks that no problem uses a term before its step.
import { DERIVE } from './temperatureDerive.js'
import { GLOSSARY, HELP } from './temperatureGlossary.js'
import { modelSteps } from './temperatureModel.js'
import { KINDS } from './temperatureProblems.js'

export const temperature = {
  id: 'temperature', file: 'bottle.py', kinds: KINDS, glossary: GLOSSARY, help: HELP, derive: DERIVE,
  title: 'Temperature',
  question: 'What is a thermometer actually measuring?',
  before: 'You need adding, subtracting, multiplying and dividing. Nothing else: no science, no algebra. A calculator is fine. At the end you\'ll build a model in Python, and every line of it is explained.',
  steps: [
    {
      id: 'feel', title: 'Your hand is a bad thermometer', words: [], problems: ['feel'],
      read: `
Put one hand in a bowl of cold water and the other in a bowl of hot water (hot, not painful). Wait a minute. Then put both hands into a third bowl of lukewarm water.

The hand that was cold says the water is **warm**. The hand that was hot says the same water is **cool**. It's one bowl, so it can't be both.

So your skin isn't telling you how hot the water is. It is telling you how the water compares with your skin. Change the skin, and the answer changes, although the water didn't.

That's a problem if you want to describe the world. Two people have to be able to check the same thing and agree. For that we need something that:

1. gives the **same answer** for the same water, whoever asks;
2. gives a **number**, so we can compare a bowl here with a bowl somewhere else;
3. doesn't depend on **what it touched before**.

That something is a thermometer, and the number it gives is called the **temperature**. The rest of this lesson is about where that number comes from, because nobody finds numbers lying around in water. Somebody had to decide how to make them.`,
      worked: { ask: 'You walk out of a cold store into a hallway and it feels hot. A friend walks out of a sauna into the same hallway and says it feels cold. Who is right about the hallway?', steps: [
        'Each of you is comparing the hallway with your own skin.',
        'Your skin was cooled, so the hallway is warmer than your skin. Your friend\'s skin was heated, so the hallway is cooler than theirs.',
        'Both comparisons are right, and neither one tells you the temperature of the hallway. A thermometer on the wall does.',
      ] },
      again: `Think of standing on a moving escalator and judging how fast other people move. Someone standing still on the floor seems to be moving, because you compare them with yourself. Your skin does the same with heat: it always reports "compared with me". A thermometer is like measuring from the floor. It uses the same comparison for everybody.`,
    },
    {
      id: 'settle', title: 'A thermometer measures itself', words: ['settle', 'degree'], problems: ['settle'],
      read: `
Put a cold spoon in hot soup. The spoon warms up, and the soup cools a little. This goes on until spoon and soup are equally hot, and then it stops. It never goes past that point: the spoon doesn't get hotter than the soup.

Everything that touches behaves like this. **Two things in contact change until they have the same temperature, and then they stay the same as each other.** We'll say they have **settled**.

Now the surprising part. A thermometer can't reach into the soup and read its temperature. **A thermometer only ever shows its own temperature.** It works because of settling: leave it in the soup long enough, and its own temperature *becomes* the soup's.

The number on a thermometer is counted in **degrees**. The next step shows where those come from. For now it's enough that more degrees means hotter.

That is all you need to use one, and to see how it goes wrong:

- **Read it too early** and you get a number somewhere between where the thermometer started and what the soup really is.
- **How do you know when it has settled?** The reading stops changing. One reading can't tell you that. You need several, and the last few must be the same.

There's one more catch. While the thermometer warmed up, it cooled the soup slightly, as the spoon did. So measuring changed the thing we measured. With a small thermometer in a big pot you'd never notice. With a big thermometer in a thimble of soup, you would.`,
      worked: { ask: 'A thermometer starts at 20 degrees and goes into a cup of tea. Every 10 seconds it reads 20, 45, 58, 64, 66, 66, 66. How hot is the tea?', steps: [
        'The readings rise at first: 20, 45, 58, 64. The thermometer hasn\'t settled, so these are its own temperature on the way up, not the tea\'s.',
        'Then it reads 66, 66, 66. It has stopped changing, so it has settled.',
        'So the tea is at **66 degrees**. Someone who read it after 20 seconds would have said 58, and been wrong by 8.',
      ] },
      again: `Imagine a person who can only tell you their own mood, but who always picks up the mood of the room after a while. To learn the room's mood, you send them in, *wait*, and ask how they feel. Ask too early and you hear the mood they came in with, half changed. You know they've finished when they give the same answer several times in a row.`,
    },
    {
      id: 'scale', title: 'Turning a length into a number', words: ['°C', 'Celsius'], problems: ['scaleRead', 'scaleLength'], figure: 'column',
      read: `
An old-fashioned thermometer is a thin glass tube with liquid in it. When the liquid warms up it takes up a little more room, and in a thin tube the only way to go is up. So the *length* of the column tells you something about the temperature.

But a length is in millimetres. How do we get a temperature out of it? We need two things that are the same for everyone:

- **Melting ice.** Take a cup packed with crushed ice and a little pure water, stir it, and wait. It settles at the same temperature every time, wherever you do it at sea level. Call that temperature **0**.
- **Boiling water.** Pure water that is boiling steadily at sea level also stays at one temperature. Call that **100**.

**Why does icy water stay at one temperature?** Because the ice pulls it back. Suppose the water gets a little warmer than 0. Then ice melts, and melting *uses up* heat, which it takes from the water, so the water cools again. If the water gets a little colder than 0, some of it freezes, and freezing *gives off* heat, which warms it again. Either way it's pushed back to 0. The heat you add goes into turning ice into water, not into making anything hotter. (How that works inside the ice comes in a later lesson.)

**But couldn't you heat it faster than the ice can cool it?** Yes. Ice only cools the water it touches, and that takes time. In a cold drink on a hot day, a few cubes float at the top while the sun warms the whole glass. The water touching the ice is at 0, but the rest is warmer, and it can stay warmer until the ice is gone. So the rule isn't "water with ice in it is at 0". It is: **ice and water that are well mixed and have settled are at 0.** That's why the cup is packed with crushed ice, so that all of the water is close to some, and why you stir and don't heat it.

Boiling water has a pull of its own. Turn up the flame, and the extra heat goes into making steam faster. The water boils harder, but it doesn't get hotter.

Why 0 and 100? No deep reason. People agreed on it because they're easy to work with. This is the **Celsius** scale, written **°C**. A **degree** is one of the 100 equal steps between the two.

Now mark the tube. Put it in the stirred ice and water, wait until it settles, and mark the top of the column. Do the same in boiling water. Say the marks are at 40 mm and 240 mm. Then:

1. From ice to boiling the column grew 240 − 40 = **200 mm**.
2. We decided that this is 100 degrees. So each degree is 200 ÷ 100 = **2 mm**.

Everything else follows. If the column is at 90 mm, it is 90 − 40 = 50 mm above the ice mark. At 2 mm for each degree, that's 50 ÷ 2 = 25 degrees: **25 °C**.

**Why subtract the 40?** Because the column isn't empty at 0 °C. Those first 40 mm were there already, and only the growth *since the ice mark* counts.

We also assumed that every degree adds the same 2 mm. For real liquids that's very nearly true, but not exactly. Keep hold of that: a scale is a decision people made, and then we check how well the world follows it.`,
      worked: { ask: 'A tube reads 30 mm in melting ice and 180 mm in boiling water. In a room it reads 63 mm. How warm is the room?', steps: [
        'Growth from ice to boiling: 180 − 30 = 150 mm.',
        'That is 100 degrees, so each degree is 150 ÷ 100 = 1.5 mm.',
        'In the room, the column is 63 − 30 = 33 mm above the ice mark.',
        'How many lots of 1.5 mm fit into 33 mm? 33 ÷ 1.5 = 22. The room is at **22 °C**.',
      ], more: { ask: 'And backwards: where will the same column stand at 40 °C?', steps: [
        'Each degree adds 1.5 mm, so 40 degrees add 40 × 1.5 = 60 mm.',
        'They are added on top of the ice mark: 30 + 60 = **90 mm**.',
      ] } },
      again: `Think of a staircase between two floors. The bottom floor is the ice mark, the top floor is the boiling mark, and there are exactly 100 stairs. First find the height of **one stair**: the whole climb divided by 100. To find which stair someone is on, measure how far they are *above the bottom floor* and see how many stairs fit in that. To find the height of stair 40, take 40 stair heights and add the height of the bottom floor.`,
    },
    {
      id: 'fahrenheit', title: 'The same warmth, another number', words: ['°F', 'Fahrenheit'], problems: ['toF', 'toC'],
      read: `
If a scale is something people decided, other people could decide differently. They did. On the **Fahrenheit** scale (**°F**), melting ice is **32** and boiling water is **212**.

It's the same ice and the same boiling water. Only the numbers on the marks are different. So how do you get from one scale to the other?

Count the steps between the two marks:

- Celsius: from 0 to 100 is **100** steps.
- Fahrenheit: from 32 to 212 is 212 − 32 = **180** steps.

The same climb is cut into 180 small steps instead of 100 bigger ones. So each Celsius step covers 180 ÷ 100 = **1.8** Fahrenheit steps.

**From °C to °F.** Take 25 °C. It is 25 Celsius steps above ice. Each one is 1.8 Fahrenheit steps, so that's 25 × 1.8 = 45 Fahrenheit steps above ice. But on that scale ice isn't at 0, it's at 32. So 32 + 45 = **77 °F**.

**From °F to °C.** Undo it, last thing first. Take 77 °F. First go back to "steps above ice": 77 − 32 = 45. Then turn them into the bigger Celsius steps: 45 ÷ 1.8 = **25 °C**.

You don't have to remember a formula. You only need the two facts about ice and boiling water, and you can work out 1.8 and 32 again whenever you want.

**Below freezing** nothing changes. −10 °C is 10 Celsius steps *below* ice. That's 10 × 1.8 = 18 Fahrenheit steps below ice, so 32 − 18 = **14 °F**.`,
      worked: { ask: 'What is 68 °F in Celsius?', steps: [
        'Steps above ice in Fahrenheit: 68 − 32 = 36.',
        'Each Celsius step is 1.8 of those: 36 ÷ 1.8 = 20.',
        'So it is **20 °C**. Check it by going back: 20 × 1.8 = 36, and 36 + 32 = 68.',
      ] },
      again: `Two rulers lie side by side. One is marked in big steps, the other in small ones, and the small one starts counting at 32 instead of 0. To change rulers, always walk back to **ice** first, because it's the one place where you know both numbers. Count how far you are from ice, change the size of the steps (× 1.8 for small ones, ÷ 1.8 for big ones), and then start from ice's number on the new ruler.`,
    },
    {
      id: 'difference', title: 'A temperature, or a change in temperature?', words: ['change in temperature'], problems: ['difference'],
      read: `
A pan warms from 20 °C to 30 °C. How much did it warm, in Fahrenheit?

It's tempting to convert 10 °C the way you just learned: 10 × 1.8 + 32 = 50. That's wrong, and it's worth seeing why. Convert both ends instead:

- 20 °C is 20 × 1.8 + 32 = 68 °F.
- 30 °C is 30 × 1.8 + 32 = 86 °F.
- The pan warmed by 86 − 68 = **18** Fahrenheit degrees.

18 is 10 × 1.8, *without* the 32. Where did the 32 go? It was added to both ends, so it disappeared when we subtracted. 

The 32 answers the question "where does counting start?". A **change in temperature** doesn't care where counting starts. It only asks how many steps there are between two points.

So there are two different questions:

| Question | From Celsius to Fahrenheit |
|---|---|
| What temperature is it? | × 1.8, then + 32 |
| How much did it change? | × 1.8 |

You'll need this distinction all the time. When something cools, what matters is the **difference** between it and the room.`,
      worked: { ask: 'A recipe says "raise the oven by 25 °C". Your oven shows Fahrenheit. By how much do you raise it?', steps: [
        'Is this a temperature or a change? "Raise *by*" is a change.',
        'So only the size of the steps matters: 25 × 1.8 = 45.',
        'Raise it by **45** Fahrenheit degrees. If you had added 32 you\'d have raised it by 77, far too much.',
      ] },
      again: `Two hikers measure the height of a mountain hut. One counts from sea level, the other from the village, which lies 32 metres above sea level. They disagree about how high the hut is. But ask how far they climbed from the hut to the top, and they agree exactly. Where you start counting matters for "how high?", and never for "how much further?".`,
    },
    {
      id: 'motion', title: 'What temperature really is', words: ['particle', 'average'], problems: ['motion'], figure: 'particles',
      read: `
So far we can measure temperature without knowing what it *is*. Here is what it is.

Everything is made of tiny pieces, far too small to see. We'll call them **particles**. They're never still. In a gas such as air they fly about and bounce off each other. In a solid such as a table they stay in their places and shake.

**Temperature tells you how energetic that motion is.** Hot means the particles move or shake hard. Cold means they move gently.

This explains settling. Where hot soup touches a cold spoon, fast particles hit slow ones. The fast ones lose a little speed and the slow ones gain some, over and over. When both sides move equally hard, the bumping goes on, but neither side gains any more. That is what "the same temperature" means.

It also explains why the liquid climbs in the tube: particles that move harder push each other a little further apart.

**Average, not total.** Particles don't all move equally. Some are fast, some slow, and it changes all the time. Temperature goes with the **average**: add up all of them and divide by how many there are.

So pour a cup of water out of a full bath. The cup has far fewer particles, but they move just as hard on average. The temperature is **the same**. The bath holds much more motion *in total*, and that's a different quantity. It has its own name, and lesson 2 is about it.`,
      worked: { ask: 'A litre of water is at 50 °C. You pour half of it away. What happens to the temperature of the rest at that moment?', steps: [
        'Half of the particles are gone, so the total motion is halved.',
        'But the ones that are left move as hard as before, so the average is the same.',
        'Temperature goes with the average: it is still **50 °C**.',
      ] },
      again: `Think of the average age of a crowd. If the average is 30 and half the people leave at random, there are fewer people and fewer years in total, but the average stays about 30. Temperature behaves like the average age. It says what the particles are *like*, not how many there are.`,
    },
    {
      id: 'zero', title: 'How cold can it get?', words: ['pressure', 'kPa', 'absolute zero'], problems: ['gas'], figure: 'gas',
      read: `
If temperature is motion, then cooling something means less motion. That should have an end: motion can shrink until there's hardly any left, and it can't become less than none. So is there a coldest possible temperature, and can we find it without going there?

We can, with a sealed metal bottle of air. The particles inside keep hitting the walls. All those hits together push on the walls, and how hard they push on each patch of wall is called **pressure**. It's measured in **kilopascals**, written **kPa**. The air around you has about 100 kPa.

Colder air has gentler particles, so they push less. Measure it:

| Bottle at | Pressure |
|---|---|
| 100 °C | 136.6 kPa |
| 0 °C | 100 kPa |

1. Cooling by 100 degrees took away 136.6 − 100 = 36.6 kPa.
2. So each degree takes away 36.6 ÷ 100 = **0.366 kPa**.
3. At −50 °C, 50 degrees colder than ice, that's 50 × 0.366 = 18.3 kPa less: 100 − 18.3 = **81.7 kPa**.

Now ask where the pressure would run out. We have 100 kPa left at 0 °C, and lose 0.366 for each degree: 100 ÷ 0.366 = 273 degrees. So at about **−273 °C** the push would be gone.

Try other gases, and other amounts of gas, and the lines all point at the same temperature. That's remarkable, and it means this isn't about one bottle. It's the bottom of temperature itself, called **absolute zero**. The exact value is −273.15 °C.

An honest note: a real gas turns liquid before it gets there, so nobody watches the pressure reach zero. We **continue the line** past the measurements. That's a powerful thing to do and a risky one. Here it's trusted because so many different gases agree. (Even at absolute zero a faint motion remains that can't be taken away. It is the least motion possible.)`,
      worked: { ask: 'Another bottle has 60 kPa at 0 °C and 82 kPa at 100 °C. What is its pressure at −100 °C?', steps: [
        'Change over 100 degrees: 82 − 60 = 22 kPa.',
        'For each degree: 22 ÷ 100 = 0.22 kPa.',
        '−100 °C is 100 degrees colder than 0 °C, so it loses 100 × 0.22 = 22 kPa.',
        '60 − 22 = **38 kPa**.',
      ] },
      again: `You have a candle that burns down evenly. It is 100 mm tall now, and an hour ago it was 136.6 mm. So it loses 36.6 mm an hour. You know how tall it will be in half an hour, and you know when it will be gone, without waiting for either. The bottle of air is the candle, degrees of cooling are the minutes, and pressure is the height that's left.`,
    },
    {
      id: 'kelvin', title: 'Counting from the real bottom', words: ['kelvin'], problems: ['toK', 'fromK'],
      read: `
Celsius starts counting at melting ice, which is handy for people. But nothing special happens to *motion* there. The real bottom is absolute zero. So scientists use a scale that starts there: the **kelvin** scale, written **K**.

They kept the steps the same size as Celsius degrees. Only the starting point moved. Absolute zero is 0 K, and ice melts 273.15 steps above it. We'll round that to **273**, as most people do in everyday work.

- **From °C to K:** you're counting from 273 steps further down, so **add 273**. 20 °C is 20 + 273 = **293 K**.
- **From K to °C:** take them away again, **subtract 273**. 310 K is 310 − 273 = **37 °C**.

**What if the answer goes below zero?** 250 K is 250 − 273. You have 250, and need to take away 273. Taking away 250 brings you to 0, and there are 23 still to go, so you end up 23 *below* zero: **−23 °C**.

And starting from below zero: −40 °C is −40 + 273. Climbing 273 steps from 40 below, the first 40 bring you up to zero, and 273 − 40 = 233 are left: **233 K**.

There are no kelvin temperatures below 0, because there's nothing colder. (We say "293 kelvin", without the word "degrees".)

Since the steps are the same size, a **change** of 10 °C is also a change of 10 K. That's the same idea as before: where you start counting doesn't matter for a change.`,
      worked: { ask: 'Dry ice is at −78 °C. What is that in kelvin?', steps: [
        'It is 78 steps below melting ice.',
        'Melting ice is 273 steps above absolute zero.',
        'So dry ice is 273 − 78 = 195 steps above absolute zero: **195 K**.',
      ] },
      again: `A lift shows 0 at street level, and the building goes 273 floors down. Somebody repaints the numbers so that the lowest floor is 0. Nothing moved, but street level is now 273. To turn an old number into a new one, add 273. To go back, subtract it. The bottom floor is the only one that can sensibly be called zero, because there is nothing under it.`,
    },
    {
      id: 'twice', title: 'Is 40 °C twice as hot as 20 °C?', words: ['twice as hot'], problems: ['ratio'],
      read: `
40 is twice 20. So is 40 °C twice as hot?

Say the same two temperatures in Fahrenheit: 68 °F and 104 °F. Now the second number is only about 1.5 times the first. It's the same water, so "twice" can't be a fact about the water. It was an accident of where Celsius starts counting.

"Twice as much" only means something when **zero means none**. Twice the money works, because 0 means no money. 0 °C doesn't mean "no temperature". It means "ice melts here".

The kelvin scale does start at the bottom. So convert first, then compare:

- 20 °C is 293 K, and 40 °C is 313 K.
- 313 ÷ 293 = 1.07.

So the second is only about 7% hotter. And here this number is a real fact: in a gas, the average energy of the flying particles goes up in step with the *kelvin* temperature. Double the kelvins and you double that energy.

**The rule:** for "how many times", convert to kelvin and divide. For "how much more", just subtract, on any scale.`,
      worked: { ask: 'Air is heated from 27 °C to 177 °C. How many times as large does the average energy of its particles become?', steps: [
        '"How many times" needs a scale whose zero means none, so convert to kelvin: 27 + 273 = 300 K.',
        '177 + 273 = 450 K.',
        'Divide the new one by the old one: 450 ÷ 300 = **1.5** times.',
        'The Celsius numbers would have said 177 ÷ 27 = 6.6 times, which means nothing.',
      ] },
      again: `Two trees stand in a flooded field. One sticks 2 metres out of the water, the other 4 metres. Is the second one twice as tall? You can't tell until you measure from the **ground**. If there are 10 metres under water, the trees are 12 and 14 metres tall. Celsius measures from the water line. Kelvin measures from the ground.`,
    },
    ...modelSteps,
  ],
  done: `You can now say what a thermometer does: it shows its *own* temperature, which settles to that of whatever it touches. The number comes from two marks that people agreed on. Behind the number is the average motion of particles, and that has a bottom, where the kelvin scale starts.

And you've built your first model: a Python program that draws measurements, works out the rule behind them, tests it on a reading it hadn't seen, and warns when it's asked about something nobody measured.

**The test for this lesson comes in lesson 2.** That's on purpose. Give yourself time to forget a little, because pulling something back from memory is what makes it stay. Until then, **Review** brings single questions back when they're due.

**Next, lesson 2:** a cup and a bath can have the same temperature, and yet the bath can warm a cold room and the cup can't. What does the bath have more of?`,
}
