export default {
  id: 'css-masterclass-advanced-002-rendering-diagnostics-layout-thrashing-memory-leaks-paint-flashing-force-reflow-prevention',
  slug: 'rendering-diagnostics-layout-thrashing-memory-leaks-paint-flashing-force-reflow-prevention',
  chapter: 16,
  order: 2,
  title: 'Finding out why a page stutters',
  subtitle: 'The Ultimate Css Debugging Workflow',
  tags: ['performance', 'layout thrashing', 'requestanimationframe', 'paint flashing'],
  hook: {
    question: 'You scroll, and the page hangs for a moment. Is it the CSS, the script or the pictures? How do you find out?',
    realWorldContext: "You can't repair slowness by feel. A recording shows, in milliseconds, what the browser did while you were waiting.",
    previewVisualizationId: 'JSNotebook',
  },
  intuition: {
    prose: [
      `### The budget

At 60 pictures a second there are **16.7 ms** for each, and the browser needs some of that itself. If your part takes longer than about 10 ms, pictures are dropped. People notice one dropped picture hardly at all, and ten in a row very clearly.`,
      `### The recording

In DevTools, *Performance*: press record, do what stutters, stop. Set the *CPU* to "4x slowdown" first: your computer is faster than your visitors' phones.

The colours tell you who is to blame:

| Colour | Work |
|---|---|
| yellow | JavaScript |
| purple | style and layout |
| green | paint and composite |

A task of more than 50 ms gets a red corner and is called a **long task**. While it runs, the page reacts to nothing.`,
      `### The most common cause: read, write, read, write

A script that changes a style and then asks for a size forces a layout at once. In a loop that becomes one layout for each element. DevTools marks it "Forced reflow".

Some of the questions that force a layout: \`offsetWidth\`, \`offsetTop\`, \`clientHeight\`, \`scrollTop\`, \`getBoundingClientRect()\`, and \`getComputedStyle()\` with a size.

**The cure:** first read everything, and then write everything. Put the writing into \`requestAnimationFrame\`, so that it happens right before the next picture is drawn.`,
      `### Don't listen when you can be told

A \`scroll\` event fires at every picture. Whoever asks for the place of 100 elements in it has their stutter. An \`IntersectionObserver\` tells you when an element comes into view, and a \`ResizeObserver\` when its size changes. Neither forces a layout.`,
    ],
    callouts: [
      {
        type: 'warning',
        title: 'Memory that never comes back',
        body: 'If a page gets slower the longer it is open, look for things that are set up and never taken down: a timer, a listener on `window`, an observer. Whatever you start when a part of the page appears, stop when it disappears. In the Memory panel, compare two snapshots and look for "Detached" elements.',
      },
    ],
    visualizations: [
      {
        id: 'JSNotebook',
        title: 'Try it: Finding out why a page stutters',
        props: {
          lesson: {
            title: 'Finding out why a page stutters',
            subtitle: 'Decide what each page will show, then run it. Solve the challenge at the end.',
            cells: [
              {
                id: 1,
                type: 'js',
                plainPage: true,
                instruction: `### Forced or not?

**Predict first:** both loops give 400 boxes the same width. The first reads in every round and the second reads once. How many times faster is the second?`,
                explanation: 'The second is usually **ten times faster or more**. The exact numbers depend on your computer, and the first run of any code is a little slower. The first loop makes the browser work out the layout up to 400 times, because each question comes right after a change. The second loop needs it once.',
                html: '<div id="room"></div>',
                css: `.bar { height: 2px; background: lightblue; margin-bottom: 1px; }
#room { width: 300px; height: 60px; overflow: hidden; }`,
                startCode: `const room = document.getElementById("room");
room.innerHTML = "<div class=bar></div>".repeat(400);
const bars = [...room.children];

function time(name, work) {
  const start = performance.now();
  work();
  room.offsetHeight; // finish the layout, so both are measured in full
  console.log(name, (performance.now() - start).toFixed(1), "ms");
}

time("read, write, read, write:", () => {
  for (const bar of bars) bar.style.width = room.offsetWidth - bar.offsetTop % 50 + "px";
});

time("read all, then write all:", () => {
  const widths = bars.map((bar) => room.offsetWidth - bar.offsetTop % 50);
  bars.forEach((bar, i) => { bar.style.width = widths[i] - 1 + "px"; });
});`,
                outputHeight: 80,
              },
              {
                id: 'challenge',
                type: 'challenge',
                plainPage: true,
                instruction: `### Read first, write afterwards

Every box should be as high as its neighbour **before** it was, plus 4px. The script works, but reads and writes by turns. Rewrite the part between the lines so that **all the reading** is done before the first writing. The result must stay the same.

The page counts: each time you read \`offsetHeight\` right after a change, that is one forced layout.`,
                html: `<div class="boxes">
  <div class="box" style="height: 20px"></div>
  <div class="box" style="height: 30px"></div>
  <div class="box" style="height: 10px"></div>
  <div class="box" style="height: 40px"></div>
</div>
<p>Forced layouts: <output id="count">0</output></p>`,
                css: `.boxes { display: flex; gap: 8px; align-items: end; height: 60px; }
.box { width: 40px; background: lightblue; }
p { margin: 8px 0 0; }`,
                startCode: `// The counter. Leave this part as it is.
const boxes = [...document.querySelectorAll(".box")];
let changed = false, forced = 0;
const height = (box) => { if (changed) { forced++; changed = false; } return box.offsetHeight; };
const setHeight = (box, px) => { box.style.height = px + "px"; changed = true; };

// ---- your part ----
let before = height(boxes[0]);
for (let i = 1; i < boxes.length; i++) {
  const own = height(boxes[i]);
  setHeight(boxes[i], before + 4);
  before = own;
}
// -------------------

document.getElementById("count").textContent = forced;`,
                solutionCode: `// The counter. Leave this part as it is.
const boxes = [...document.querySelectorAll(".box")];
let changed = false, forced = 0;
const height = (box) => { if (changed) { forced++; changed = false; } return box.offsetHeight; };
const setHeight = (box, px) => { box.style.height = px + "px"; changed = true; };

// ---- your part ----
const heights = boxes.map(height);
for (let i = 1; i < boxes.length; i++) {
  setHeight(boxes[i], heights[i - 1] + 4);
}
// -------------------

document.getElementById("count").textContent = forced;`,
                outputHeight: 120,
                checks: [
                  {
                    label: 'The heights are 20, 24, 34 and 14',
                    test: () => [...document.querySelectorAll('.box')].map((box) => box.offsetHeight).join() === '20,24,34,14',
                  },
                  {
                    label: 'There was no forced layout',
                    test: ({ $ }) => $('#count').textContent === '0',
                  },
                ],
              },
            ],
          },
        },
      },
    ],
  },
  rigor: {
    prose: [
      `### What is measured in the field

Your computer is one case. What visitors get is summed up in three numbers, the **Core Web Vitals**:

- **LCP** (*Largest Contentful Paint*): until the largest thing is there. Good: under 2.5 s.
- **INP** (*Interaction to Next Paint*): from a tap to the next picture. Good: under 200 ms.
- **CLS** (*Cumulative Layout Shift*): how much the page jumps. Good: under 0.1.

Each must be good for at least 75% of the visits.

### Give the browser a break

A long calculation blocks everything. Split it up, and let the browser go first in between: \`await new Promise((r) => setTimeout(r))\`, or \`scheduler.yield()\` where it exists. Really heavy work belongs in a **worker**, which runs beside the page.

### Measure before and after

Change one thing at a time, and record again. If the number doesn't change, take the change back. Code that was meant to be faster and isn't, is only harder to read.`,
    ],
    callouts: [],
    visualizations: [],
  },
  spiral: {
    futureLinks: [
      'Next: turning, scaling and a little trigonometry.',
    ],
  },
  quiz: [
    {
      id: 'css-masterclass-advanced-002-rendering-diagnostics-layout-thrashing-memory-leaks-paint-flashing-force-reflow-prevention-quiz-1',
      type: 'choice',
      text: 'How much time is there for one picture at 60 a second?',
      options: [
        'About 17 ms',
        '60 ms',
        '100 ms',
        '1 ms',
      ],
      answer: 'About 17 ms',
      hints: [
        'A second has 1000 ms.',
      ],
      explanation: '1000 ÷ 60 = 16.7, and the browser needs some of that itself.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-002-rendering-diagnostics-layout-thrashing-memory-leaks-paint-flashing-force-reflow-prevention-quiz-2',
      type: 'choice',
      text: 'In the recording, nearly everything is purple. Where do you look?',
      options: [
        'At styles and layout',
        'At the script',
        'At the pictures',
        'At the server',
      ],
      answer: 'At styles and layout',
      hints: [
        'Which colour stands for which work?',
      ],
      explanation: 'Yellow would be JavaScript, and green painting.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-002-rendering-diagnostics-layout-thrashing-memory-leaks-paint-flashing-force-reflow-prevention-quiz-3',
      type: 'choice',
      text: 'Which of these forces a layout right after a change?',
      options: [
        '`element.offsetHeight`',
        '`element.classList.add("a")`',
        '`element.id`',
        '`element.textContent = "a"`',
      ],
      answer: '`element.offsetHeight`',
      hints: [
        'Which of them asks for a size?',
      ],
      explanation: "To answer, the browser must know the sizes. The others only write, or read something that isn't a size.",
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-002-rendering-diagnostics-layout-thrashing-memory-leaks-paint-flashing-force-reflow-prevention-quiz-4',
      type: 'choice',
      text: 'An element should fade in when it scrolls into view. What do you use?',
      options: [
        'An `IntersectionObserver`',
        'A `scroll` event with `getBoundingClientRect()`',
        'A timer that looks every 10 ms',
        '`alert()`',
      ],
      answer: 'An `IntersectionObserver`',
      hints: [
        'Should you keep asking, or be told?',
      ],
      explanation: 'The browser tells you, and you force no layout.',
      reviewSection: 'intuition',
    },
  ],
  mentalModel: [
    'I can record what a page does and read the colours.',
    'I read all sizes before I write.',
    'I measure before and after.',
  ],
  checkpoints: [
    'read-intuition',
  ],
}
