export default {
  id: 'css-masterclass-advanced-003-advanced-grid-geometry-overlapping-compositing-subgrid-architecture',
  slug: 'advanced-grid-geometry-overlapping-compositing-subgrid-architecture',
  chapter: 6,
  order: 3,
  title: 'Overlapping items and subgrid',
  subtitle: 'Macro Layout Engines Flexbox and Grid',
  tags: ['grid', 'subgrid', 'overlap', 'alignment'],
  hook: {
    question: 'Three cards stand side by side, with titles of different length. How do you make the texts below them start at the same height?',
    realWorldContext: "A grid can do two things that flexbox can't: put two items in the same cell, and let the children of its items use its lines.",
    previewVisualizationId: 'JSNotebook',
  },
  intuition: {
    prose: [
      `### Two items in one cell

Nothing stops you from giving two items the same place. They lie on top of each other, the later one in front:

\`\`\`css
.hero { display: grid; }
.hero > * { grid-area: 1 / 1; }
\`\`\`

\`grid-area: 1 / 1\` means: row 1, column 1. Now a text lies over a picture, **and the cell grows with the larger of the two**. With \`position: absolute\` the text would take no room, and a long text would stick out.

\`z-index\` works on grid items without a \`position\`.`,
      `### Where in its cell?

\`justify-self\` places an item from left to right, \`align-self\` from top to bottom, and \`place-self: end center\` does both: first up and down, then left and right. On the container, \`place-items: center\` does it for all items. That is the shortest way to centre something.`,
      `### Subgrid: the children join in

A card is an item of the grid, but its title and text are not: the grid knows only its direct children. With **subgrid**, the card takes over the lines of the outer grid for its own children.

\`\`\`css
.cards { display: grid; grid-template-columns: repeat(3, 1fr); }
.card  { display: grid; grid-row: span 2; grid-template-rows: subgrid; }
\`\`\`

Each card now runs over two rows of the outer grid: one for the title and one for the text. The titles of all three cards share a row, and the highest title decides for all of them.`,
    ],
    callouts: [
      {
        type: 'warning',
        title: 'Span as many rows as there are children',
        body: 'A card with three children needs `grid-row: span 3`. Without it, the card has a single row of the outer grid, and all its children land in that one, on top of each other.',
      },
    ],
    visualizations: [
      {
        id: 'JSNotebook',
        title: 'Try it: Overlapping items and subgrid',
        props: {
          lesson: {
            title: 'Overlapping items and subgrid',
            subtitle: 'Decide what each page will show, then run it. Solve the challenge at the end.',
            cells: [
              {
                id: 1,
                type: 'js',
                plainPage: true,
                instruction: `### One cell, two items

**Predict first:** the text has three lines, and the picture is 40px high. Will the text stick out of the frame?`,
                explanation: 'No. Both items are in the cell, and the cell is as high as the larger one, the text with its margins. The picture has `align-self: stretch` by default, so it grows along and still fills the frame.',
                html: `<div class="frame">
  <div class="picture"></div>
  <p class="text">First line<br>Second line<br>Third line</p>
</div>`,
                css: `.frame { display: grid; width: 200px; border: 3px solid steelblue; }
.frame > * { grid-area: 1 / 1; }

.picture { min-height: 40px; background: lightblue; }
.text { margin: 10px; }`,
                outputHeight: 130,
              },
              {
                id: 'challenge',
                type: 'challenge',
                plainPage: true,
                instruction: `### Cards that line up

1. The texts of the three cards should start at the **same height**, whatever the length of the titles. Use \`subgrid\`.
2. The word "New" should lie **on** the first picture, in its bottom right corner, without \`position\`.`,
                html: `<div class="cards">
  <article class="card"><h4>Short</h4><p>Text</p></article>
  <article class="card"><h4>A title that needs more than one line</h4><p>Text</p></article>
  <article class="card"><h4>Middle size</h4><p>Text</p></article>
</div>
<div class="photo"><div class="image"></div><span class="new">New</span></div>`,
                css: `.cards { display: grid; grid-template-columns: repeat(3, 110px); column-gap: 10px; }
.card { background: whitesmoke; }
h4, p { margin: 0; }
h4 { background: lightblue; }

.photo { width: 160px; margin-top: 16px; }
.image { height: 60px; background: lightgreen; }
.new { background: gold; }`,
                solutionCss: `.cards { display: grid; grid-template-columns: repeat(3, 110px); column-gap: 10px; }
.card { background: whitesmoke; display: grid; grid-row: span 2; grid-template-rows: subgrid; }
h4, p { margin: 0; }
h4 { background: lightblue; }

.photo { width: 160px; margin-top: 16px; display: grid; }
.photo > * { grid-area: 1 / 1; }
.image { height: 60px; background: lightgreen; }
.new { background: gold; place-self: end; }`,
                outputHeight: 210,
                checks: [
                  {
                    label: 'The three texts start at the same height',
                    test: () => new Set([...document.querySelectorAll('.card p')].map((p) => Math.round(p.getBoundingClientRect().top))).size === 1,
                  },
                  {
                    label: 'Every text is below its title',
                    test: () => [...document.querySelectorAll('.card')].every((card) => card.children[1].getBoundingClientRect().top >= card.children[0].getBoundingClientRect().bottom - 1),
                  },
                  {
                    label: '"New" lies in the bottom right corner of the picture',
                    test: ({ box }) => Math.abs(box('.new').right - box('.image').right) < 1 && Math.abs(box('.new').bottom - box('.image').bottom) < 1,
                  },
                  {
                    label: 'Nothing has a `position`',
                    test: ({ style }) => style('.new').position === 'static',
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
      `### What a subgrid takes over

It takes over the **tracks**, the **names of the lines** and the **gap** of the outer grid. You can give it a gap of its own. Line numbers start again at 1 inside.

\`subgrid\` can be used for the columns, for the rows or for both. In a form, \`grid-template-columns: subgrid\` on each row lines up the labels of all rows, and the widest label decides.

A subgrid can't make new rows. Children that are too many are all put in the last one.

### The whole width, now and then

A page often has text in a narrow column and pictures across the full width. With named lines that is one grid:

\`\`\`css
.page {
  display: grid;
  grid-template-columns:
    [full-start] 1fr [text-start] min(65ch, 100% - 2rem) [text-end] 1fr [full-end];
}
.page > *    { grid-column: text; }
.page > .wide { grid-column: full; }
\`\`\`

Lines named \`text-start\` and \`text-end\` also make an area with the name \`text\`.`,
    ],
    callouts: [],
    visualizations: [],
  },
  spiral: {
    futureLinks: [
      'Next: moving a box away from its normal place.',
    ],
  },
  quiz: [
    {
      id: 'css-masterclass-advanced-003-advanced-grid-geometry-overlapping-compositing-subgrid-architecture-quiz-1',
      type: 'choice',
      text: 'Two items have `grid-area: 1 / 1`. How high is the row?',
      options: [
        'As high as the higher of the two',
        'As high as the first',
        'As high as both together',
        '0px',
      ],
      answer: 'As high as the higher of the two',
      hints: [
        'Which of them does the track have to hold?',
      ],
      explanation: 'Both are ordinary items and count for the size of the track.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-003-advanced-grid-geometry-overlapping-compositing-subgrid-architecture-quiz-2',
      type: 'choice',
      text: 'Why does the card in the subgrid example have `grid-row: span 2`?',
      options: [
        'It needs a row for its title and one for its text',
        'There are two cards',
        'It makes the card twice as wide',
        'Subgrid always needs the number 2',
      ],
      answer: 'It needs a row for its title and one for its text',
      hints: [
        'How many children does the card have?',
      ],
      explanation: 'A subgrid uses the rows that its element covers.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-003-advanced-grid-geometry-overlapping-compositing-subgrid-architecture-quiz-3',
      type: 'choice',
      text: 'What does an ordinary nested grid not know?',
      options: [
        'The lines of the grid around it',
        'Its own gap',
        'Its own columns',
        'Its children',
      ],
      answer: 'The lines of the grid around it',
      hints: [
        'What would you need so that two cards line up?',
      ],
      explanation: 'Each grid is independent, unless it says `subgrid`.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-003-advanced-grid-geometry-overlapping-compositing-subgrid-architecture-quiz-4',
      type: 'choice',
      text: 'What is the shortest way to centre a single child in both directions?',
      options: [
        '`display: grid; place-items: center`',
        '`text-align: center`',
        '`position: absolute`',
        '`float: center`',
      ],
      answer: '`display: grid; place-items: center`',
      hints: [
        'Which property sets both directions at once?',
      ],
      explanation: '`place-items` is short for `align-items` and `justify-items`.',
      reviewSection: 'intuition',
    },
  ],
  mentalModel: [
    'I can lay a text over a picture without `position`.',
    'I can line up the insides of several cards.',
    'I can place an item within its cell.',
  ],
  checkpoints: [
    'read-intuition',
  ],
}
