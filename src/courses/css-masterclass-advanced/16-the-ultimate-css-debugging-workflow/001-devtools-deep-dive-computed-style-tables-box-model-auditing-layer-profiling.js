export default {
  id: 'css-masterclass-advanced-001-devtools-deep-dive-computed-style-tables-box-model-auditing-layer-profiling',
  slug: 'devtools-deep-dive-computed-style-tables-box-model-auditing-layer-profiling',
  chapter: 16,
  order: 1,
  title: 'Debugging CSS with DevTools',
  subtitle: 'The Ultimate Css Debugging Workflow',
  tags: ['devtools', 'debugging', 'computed styles', 'overflow'],
  hook: {
    question: "The page scrolls sideways, and you can't see anything that sticks out. How do you find the culprit without guessing?",
    realWorldContext: 'Most people debug CSS by changing things until it looks right. It takes longer than asking the browser, which knows exactly which rule won and how large every box is.',
    previewVisualizationId: 'JSNotebook',
  },
  intuition: {
    prose: [
      `### First one question: which kind of problem is it?

1. **The rule doesn't match**: it isn't in the list in the Styles panel at all. Look at the selector, and at whether the file has loaded.
2. **The rule matches and loses**: it is there, crossed out. Another one above it won.
3. **The value is invalid**: crossed out, with a warning sign.
4. **The rule wins and does nothing**: it is there, not crossed out. Then the property has no effect *here*: \`width\` on a \`span\`, \`z-index\` without a \`position\`, \`top: 50%\` without a height. The browser often says so with a small "i" or a greyed-out line.

Each kind has another cure. So look first and change afterwards.`,
      `### Where you see it

Right-click on the element, then *Inspect*.

- **Styles**: all the rules that match, with the strongest at the top.
- **Computed**: the final value of each property. The arrow beside it leads to the rule it comes from.
- **The box model drawing** below it: content, padding, border and margin in pixels.
- **Layout**: draws the lines of grids and flex containers onto the page.
- The **:hov** button keeps a state such as \`:hover\` or \`:focus\` switched on while you look at it.`,
      `### What is sticking out?

Let the browser tell you. Type into the console:

\`\`\`js
const edge = document.documentElement.clientWidth
for (const el of document.querySelectorAll('*')) {
  if (el.getBoundingClientRect().right > edge) console.log(el)
}
\`\`\`

The **first** element it finds is not always the guilty one: a parent can be too wide because of a child. Go down the list to the innermost one.`,
      `### Cut it in half

If nothing helps, take away half of the page: \`display: none\` on one half. Is the problem still there? Then it is in the other half. Ten steps are enough to search a thousand elements.`,
    ],
    callouts: [
      {
        type: 'strategy',
        title: 'See all the boxes',
        body: "`* { outline: 1px solid red }` shows every box at once. Use `outline` and not `border`: an outline takes no room, so it doesn't change what you are looking at.",
      },
    ],
    visualizations: [
      {
        id: 'JSNotebook',
        title: 'Try it: Debugging CSS with DevTools',
        props: {
          lesson: {
            title: 'Debugging CSS with DevTools',
            subtitle: 'Decide what each page will show, then run it. Solve the challenge at the end.',
            cells: [
              {
                id: 1,
                type: 'js',
                plainPage: true,
                instruction: `### Which kind of problem?

**Predict first:** three rules don't do what their author wanted. For each, which of the four kinds is it?`,
                explanation: `- **note**: matches and **loses**. \`p.note\` (0,1,1) is stronger than \`.note\` (0,1,0).
- **tag**: wins and **does nothing**. It is an \`inline\` box, and those have no width of their own.
- **box**: an **invalid value**. 20 has no unit.`,
                html: `<p class="note">I should be red.</p>
<p><span class="tag">I should be 200px wide.</span></p>
<p class="box">I should have 20px of padding.</p>`,
                css: `p.note { color: steelblue; }
.note { color: red; }

.tag { width: 200px; background: gold; }

.box { padding: 20; background: lightblue; }`,
                startCode: `const read = (selector, name) => getComputedStyle(document.querySelector(selector))[name];
console.log("note:", read(".note", "color"));
console.log("tag: ", read(".tag", "display"), read(".tag", "width"));
console.log("box: ", read(".box", "padding"));`,
                outputHeight: 160,
              },
              {
                id: 'challenge',
                type: 'challenge',
                plainPage: true,
                instruction: `### Find the three culprits

The page is 320px wide, and something makes it scroll sideways. Run the cell: the script prints what sticks out. Three elements have a mistake of their own, and others only go along with them. Repair the three **with as small a change as possible**, until the script prints nothing.`,
                html: `<div class="page">
  <header class="bar">Title</header>
  <div class="row"><span class="word">Donaudampfschifffahrtsgesellschaftskapitaen</span><button>Go</button></div>
  <div class="cards"><div class="card">A</div><div class="card">B</div></div>
</div>`,
                css: `body { margin: 0; }
.page { width: 320px; outline: 1px dashed gray; }

.bar { width: 100%; padding: 10px 20px; background: gold; }

.row { display: flex; gap: 8px; margin: 10px 0; }
.word { flex: 1; background: lightblue; }

.cards { display: grid; grid-template-columns: 200px 200px; gap: 8px; }
.card { background: lightgreen; }`,
                startCode: `const edge = document.querySelector(".page").getBoundingClientRect().right;
for (const el of document.querySelectorAll(".page *")) {
  const right = el.getBoundingClientRect().right;
  if (right > edge + 0.5) console.log(el.className || el.tagName, "sticks out by", Math.round(right - edge), "px");
}`,
                solutionCss: `body { margin: 0; }
.page { width: 320px; outline: 1px dashed gray; }

.bar { box-sizing: border-box; width: 100%; padding: 10px 20px; background: gold; }

.row { display: flex; gap: 8px; margin: 10px 0; }
.word { flex: 1; min-width: 0; overflow-wrap: anywhere; background: lightblue; }

.cards { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.card { background: lightgreen; }`,
                outputHeight: 150,
                checks: [
                  {
                    label: 'Nothing sticks out of the page',
                    test: ({ box }) => [...document.querySelectorAll('.page *')].every((el) => el.getBoundingClientRect().right <= box('.page').right + 0.5),
                  },
                  {
                    label: 'The bar is 320px wide and has its padding',
                    test: ({ box, style }) => box('.bar').width === 320 && style('.bar').paddingLeft === '20px',
                  },
                  {
                    label: 'The whole word can be read',
                    test: ({ $, style }) => $('.word').scrollWidth <= $('.word').clientWidth + 1 && style('.word').overflowX === 'visible',
                  },
                  {
                    label: 'The two cards still stand side by side',
                    test: () => { const [a, b] = [...document.querySelectorAll('.card')].map((card) => card.getBoundingClientRect()); return a.top === b.top && b.left > a.left },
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
      `### Things that are easy to miss

- **The cache.** You change the file and nothing happens, because the old one is still being used. In the Network panel, tick *Disable cache* while DevTools is open.
- **The zoom.** At 110%, a line of 1px may look blurred or be missing. Ctrl + 0 resets it.
- **A window that isn't as wide as you think.** The device toolbar (Ctrl + Shift + M) shows the exact width.

### Put it back into the code

Changes in DevTools are gone when you reload. *Changes* (in the list under *More tools*) shows all that you have tried, so that you can copy it.

### Make it small

If you can't find it, build the smallest page that still shows the problem. In half of all cases you find the mistake on the way. In the other half you have something that somebody else can look at.`,
    ],
    callouts: [],
    visualizations: [],
  },
  spiral: {
    futureLinks: [
      'Next: pages that stutter, and how to measure why.',
    ],
  },
  quiz: [
    {
      id: 'css-masterclass-advanced-001-devtools-deep-dive-computed-style-tables-box-model-auditing-layer-profiling-quiz-1',
      type: 'choice',
      text: 'A declaration is crossed out, with no warning sign. What does that mean?',
      options: [
        'A stronger rule has won',
        'The value is invalid',
        "The file hasn't loaded",
        "The selector doesn't match",
      ],
      answer: 'A stronger rule has won',
      hints: [
        "Would it be in the list if it didn't match?",
      ],
      explanation: "The rule matches, or it wouldn't be in the list.",
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-001-devtools-deep-dive-computed-style-tables-box-model-auditing-layer-profiling-quiz-2',
      type: 'choice',
      text: "A rule counts, isn't crossed out, and has no effect. What do you check?",
      options: [
        'Whether the property works on this kind of element',
        'The specificity',
        'The spelling',
        'The order of the files',
      ],
      answer: 'Whether the property works on this kind of element',
      hints: [
        'It has won. So what is left?',
      ],
      explanation: '`width` on an inline element and `z-index` without a `position` are the classic cases.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-001-devtools-deep-dive-computed-style-tables-box-model-auditing-layer-profiling-quiz-3',
      type: 'choice',
      text: 'Why `outline` and not `border` to make boxes visible?',
      options: [
        'It takes no room',
        'It has more colours',
        'It loads faster',
        'It is inherited',
      ],
      answer: 'It takes no room',
      hints: [
        'What must a measuring tool never do?',
      ],
      explanation: 'A border would make every box larger, and the problem might change or disappear.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-001-devtools-deep-dive-computed-style-tables-box-model-auditing-layer-profiling-quiz-4',
      type: 'choice',
      text: '1,000 elements, and one of them makes the page too wide. How many halvings do you need to find it?',
      options: [
        'About 10',
        'About 500',
        'About 100',
        '2',
      ],
      answer: 'About 10',
      hints: [
        'How often can you halve 1,000?',
      ],
      explanation: '2 to the power of 10 is 1,024.',
      reviewSection: 'intuition',
    },
  ],
  mentalModel: [
    'I can tell the four kinds of CSS problems apart.',
    'I can find out what makes a page too wide.',
    'I look first and change afterwards.',
  ],
  checkpoints: [
    'read-intuition',
  ],
}
