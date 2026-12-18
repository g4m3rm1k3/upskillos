export default {
  id: 'css-masterclass-advanced-001-box-geometry-sizing-models-margin-collapsing-mechanics',
  slug: 'box-geometry-sizing-models-margin-collapsing-mechanics',
  chapter: 4,
  order: 1,
  title: 'What a width measures, and how margins collapse',
  subtitle: 'Box Model and Formatting Contexts',
  tags: ['box model', 'box-sizing', 'margin collapsing', 'flow-root'],
  hook: {
    question: 'A heading has a margin of 40px below it and the paragraph has 30px above. Why is the gap 40px and not 70px?',
    realWorldContext: "Two rules about boxes surprise nearly everyone: a width that isn't the width you see, and margins that don't add up. Both are there for a reason, and both can be switched off.",
    previewVisualizationId: 'JSNotebook',
  },
  intuition: {
    prose: [
      `### Four boxes, one inside another

Every box has four edges. From the inside out: **content**, **padding**, **border**, **margin**. The background reaches to the border. The margin is always see-through.

\`width\` sets only one of them, and \`box-sizing\` says which:

- \`content-box\`, the initial value: the width of the **content**. Padding and border come on top.
- \`border-box\`: the width up to and including the **border**. The content gets what is left.

Take \`width: 300px; padding: 20px; border: 5px solid\`. With \`content-box\` you see 300 + 2·20 + 2·5 = **350px**. With \`border-box\` you see **300px**, and the content gets 250px.`,
      `### Margins that touch become one

When the top or bottom margins of two blocks touch, they **collapse** into one:

- Both positive: the larger one counts. 40 and 30 give 40.
- Both negative: the one furthest from 0 counts. −10 and −30 give −30.
- One of each: add them. 40 and −15 give 25.

It was made for text. A paragraph with 1em above and below should have 1em to the next paragraph, not 2em.`,
      `### A parent doesn't stop it

If a parent has no border and no padding at the top, the top margin of its first child touches the parent's own. They collapse, and the margin appears **above the parent**, not inside it. The background of the parent then starts lower than you expect.

What stops collapsing:

- anything between the margins: a border, some padding, a line of text;
- \`display: flow-root\` on the parent, which makes it a world of its own;
- a flex or grid container, whose items never collapse their margins;
- sideways: left and right margins never collapse.`,
    ],
    callouts: [
      {
        type: 'strategy',
        title: 'Space without surprises',
        body: 'In a flex or grid container, use `gap` for the space between the items. It comes only *between* them, never at the edges, and nothing collapses. Most projects also begin with `*, *::before, *::after { box-sizing: border-box; }`.',
      },
    ],
    visualizations: [
      {
        id: 'JSNotebook',
        title: 'Try it: What a width measures, and how margins collapse',
        props: {
          lesson: {
            title: 'What a width measures, and how margins collapse',
            subtitle: 'Decide what each page will show, then run it. Solve the challenge at the end.',
            cells: [
              {
                id: 1,
                type: 'js',
                plainPage: true,
                instruction: `### Two sums

**Predict first:** how wide is the dark box, from border to border? And how large is the gap between the green and the blue box?`,
                explanation: 'The box is 200 + 2·30 + 2·10 = **280px** wide. The gap is 60 − 25 = **35px**: one margin is positive and the other is negative, so they are added.',
                html: `<div class="wide" id="wide">How wide?</div>
<div class="green" id="green">60px below me</div>
<div class="blue" id="blue">-25px above me</div>`,
                css: `.wide {
  box-sizing: content-box;
  width: 200px;
  padding: 30px;
  border: 10px solid steelblue;
  background: lightblue;
  margin-bottom: 20px;
}
.green { background: lightgreen; margin-bottom: 60px; }
.blue { background: lightblue; margin-top: -25px; }`,
                startCode: `const box = (id) => document.getElementById(id).getBoundingClientRect();
console.log("width:", box("wide").width);
console.log("gap:", box("blue").top - box("green").bottom);`,
                outputHeight: 240,
              },
              {
                id: 'challenge',
                type: 'challenge',
                plainPage: true,
                instruction: `### Keep the margin inside

The title has a margin of 30px, but the yellow card doesn't grow: the margin has slipped out above it. And the card is wider than its room. Fix both. Leave the title's margin alone, and give the card no padding at the top.`,
                html: `<div class="room">
  <div class="card">
    <h3 class="title">A title</h3>
  </div>
</div>`,
                css: `.room { width: 300px; outline: 1px dashed gray; }

.card {
  width: 100%;
  padding: 0 20px;
  background: gold;
}

.title { margin: 30px 0; height: 20px; }`,
                solutionCss: `.room { width: 300px; outline: 1px dashed gray; }

.card {
  box-sizing: border-box;
  display: flow-root;
  width: 100%;
  padding: 0 20px;
  background: gold;
}

.title { margin: 30px 0; height: 20px; }`,
                outputHeight: 140,
                checks: [
                  {
                    label: 'The card is exactly as wide as its room, 300px',
                    test: ({ box }) => box('.card').width === 300,
                  },
                  {
                    label: 'The title starts 30px below the top of the card',
                    test: ({ box }) => box('.title').top - box('.card').top === 30,
                  },
                  {
                    label: 'The margin under the title is inside the card too',
                    test: ({ box }) => box('.card').bottom - box('.title').bottom === 30,
                  },
                  {
                    label: 'The title still has its margin, and the card has no padding at the top',
                    test: ({ style }) => style('.title').marginTop === '30px' && style('.card').paddingTop === '0px',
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
      `### Percentages in margins and padding

A percentage in \`margin\` or \`padding\` refers to the **width** of the containing block, also for top and bottom. If it meant the height, there would be a circle: the height of the parent depends on its content, and the content would depend on the height.

### An empty block collapses with itself

A block with no height, border, padding or content has its own top and bottom margin touching. They collapse to one, which then collapses with the neighbours'. That is why an empty \`<p>\` can disappear without a trace.

### Not allowed

\`padding\`, \`border-width\` and \`width\` can't be negative; such a declaration is skipped. A margin can, and it pulls the box and everything after it towards its neighbour.`,
    ],
    callouts: [],
    visualizations: [],
  },
  spiral: {
    futureLinks: [
      'Next: what `display` really decides, and what a formatting context is.',
    ],
  },
  quiz: [
    {
      id: 'css-masterclass-advanced-001-box-geometry-sizing-models-margin-collapsing-mechanics-quiz-1',
      type: 'choice',
      text: '`width: 200px; padding: 10px; border: 5px solid` with `border-box`. How wide is the content?',
      options: [
        '170px',
        '200px',
        '230px',
        '185px',
      ],
      answer: '170px',
      hints: [
        'What do the 200px include?',
      ],
      explanation: 'The 200px include padding and border: 200 − 2·10 − 2·5 = 170.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-001-box-geometry-sizing-models-margin-collapsing-mechanics-quiz-2',
      type: 'choice',
      text: 'One block has 20px below it and the next has 50px above. How large is the gap?',
      options: [
        '50px',
        '70px',
        '20px',
        '35px',
      ],
      answer: '50px',
      hints: [
        'Do margins that touch add up?',
      ],
      explanation: 'Two positive margins collapse, and the larger one counts.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-001-box-geometry-sizing-models-margin-collapsing-mechanics-quiz-3',
      type: 'choice',
      text: 'The same two blocks become items of a flex column. How large is the gap now?',
      options: [
        '70px',
        '50px',
        '20px',
        '0px',
      ],
      answer: '70px',
      hints: [
        'Is this still the ordinary flow of blocks?',
      ],
      explanation: "The margins of flex items don't collapse, so they add up.",
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-001-box-geometry-sizing-models-margin-collapsing-mechanics-quiz-4',
      type: 'choice',
      text: 'The margin of a first child shows up above its parent. Which line keeps it inside?',
      options: [
        '`display: flow-root` on the parent',
        '`margin: 0` on the parent',
        '`display: block` on the child',
        '`width: 100%` on the parent',
      ],
      answer: '`display: flow-root` on the parent',
      hints: [
        'Which of them puts a wall between the two margins?',
      ],
      explanation: "The parent becomes a formatting context of its own, and margins don't cross its edge.",
      reviewSection: 'intuition',
    },
  ],
  mentalModel: [
    'I can work out how wide a box really is.',
    'I can work out the gap between two blocks.',
    "I can keep a child's margin inside its parent.",
  ],
  checkpoints: [
    'read-intuition',
  ],
}
