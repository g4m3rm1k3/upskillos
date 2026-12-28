# Modelling the Real World: the plan

The lab [Modelling the Real World](../../src/labs/modelling-lab/) takes a learner from zero to building, testing and
trusting models of real things. It teaches the maths, physics, chemistry, materials, statistics and machine learning
on the way, each when it is needed. It ends with a model of a whole machine tool, because that needs all of them.

**The list of lessons is [coursePlan.js](../../src/labs/modelling-lab/coursePlan.js).** The lab shows it as its Course
map, with "Coming soon" on what isn't written. Don't copy the list here: this page holds only what the list can't say.

## Writing the next lesson

1. Take the first lesson in `coursePlan.js` that isn't in
   [lessons/index.js](../../src/labs/modelling-lab/lessons/index.js). Keep its `id`.
2. Read `needs`, and use what those lessons taught. If the new one needs an idea that nobody has taught, add a lesson
   for it to the plan. Never explain it in passing.
3. Write it in the shape of lesson 3 (`materials.js` and the files beside it), and add it to `LESSONS` and to `ICONS`.
4. `npx vitest run src/labs/modelling-lab --project unit`, then do the whole program in a browser.

## What every lesson keeps to

- **Teach first.** Start from nothing, one step at a time. No word and no Python before it has been explained. State
  when a claim is true.
- **Learn, then Model it, then the problem set.** The test on a lesson is inside the next one.
- **Modelling is Python that the learner writes**, in small tasks with real choices. Never a widget to drag.
- **By hand first, then the real tool.** Build a small version, then use the library, and compare the two.
- **Every model is tested on something it hasn't seen**, and says where it stops.
- **Numbers before letters.** A formula comes after the calculation it stands for.
- **Old lessons come back** in new ones: the cooling cup returns as heat treatment and as a machine that warms up.

## Tools, and where they come in

| Tool | First used in |
|---|---|
| matplotlib | unit 1, from the first lesson |
| NumPy and SciPy | unit 1, The best fit |
| `random` and simulation | unit 2 |
| SymPy | unit 3 |
| pandas | unit 5, and in depth in unit 8 |
| statsmodels | unit 8 |
| scikit-learn | unit 9 |
| PyTorch | unit 9. It doesn't run in the browser, so that lesson needs Python on the learner's own computer |

## Promised to learners

| Promise | Kept in |
|---|---|
| Why melting ice takes heat and stays at 0 °C (lessons 1, 2 and 3) | `melting` |
| Fitting done properly (lesson 3) | `fitting`, lesson 8 |
| Why a spoon cools so fast, and why a lid helps (lesson 3) | `flow`, lesson 4 |
| Why a gram of steam takes as much as 2300 J (lesson 4) | `melting` |
| Where the answers settle when the steps shrink to nothing (lesson 5) | `smallsteps`, lesson 6 |
| The test on a lesson comes in the next one | every lesson |

## Still to do in the lab itself

- Progress is kept only in the browser. It should be saved with the learner's account before many weeks of reviews
  build up.
