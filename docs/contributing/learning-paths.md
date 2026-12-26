# Add or change a learning path

A learning path is an order through lessons and labs that already exist, for somebody who wants to be able to do one particular thing. The home page and `#/paths` list them all.

A path is one file in `src/paths/catalog/`. The file name is its address: `src/paths/catalog/make-a-game.js` is `#/paths/make-a-game`. Adding the file is enough; nothing has to be registered.

```js
export default {
  title: 'Start coding from zero',
  icon: '🌱',
  order: 1,                                        // its place in the list
  startsFrom: 'You have never written a program.', // what the learner can already do
  goal: 'Write a Python program of your own, test it, and keep its history in Git.',
  stages: [
    {
      title: 'What a program does',
      why: 'Everything later is built from values, names for them, and the order in which lines run.',
      steps: [
        'python::py-0-1',       // a lesson: <course folder>::<the lesson's id>
        'lab:project-studio',   // a lab: lab:<its folder in src/labs>
        'series:clean-code',    // a Lesson Engine series: series:<its id in src/labs/lesson-engine/series.ts>
        'project:cpp-graphics', // a Project Studio project: project:<its folder in src/labs/project-studio/tracks>
      ],
      checkpoint: 'Write a program that turns minutes into hours and minutes.', // optional: made from memory before the next stage
    },
    // optional: true on a stage means it doesn't count towards finishing the path
  ],
}
```

## What makes a good path

- **The goal is something the learner can do**, not a list of topics.
- **It starts where it says it starts.** Nothing in a lesson should need something that comes later in the path.
- **`why` gives the reason for the order**: what this stage makes possible, or why it has to come first.
- **It goes from zero to mastery.** Start with somebody who knows nothing of the subject, and end where they can do the work alone. Learners who know the beginning tick it off once, for every path.
- **It has nothing extra.** Put anything the goal doesn't need in an optional last stage.
- **Each stage ends with a `checkpoint`**: something to make or explain without looking back.
- **It ends with making something.**

## Progress

A lesson counts when it is complete, or when the learner ticks "I know this". That is saved for the lesson and not for the path, so it counts in every path with that lesson, and you can change a path without anybody losing progress. A Lesson Engine series counts when all its levels are complete.

## Check it

```bash
npx vitest run src/paths
```

The test fails if a step doesn't exist or is in the path twice. Then open your path in the app and press Start.
