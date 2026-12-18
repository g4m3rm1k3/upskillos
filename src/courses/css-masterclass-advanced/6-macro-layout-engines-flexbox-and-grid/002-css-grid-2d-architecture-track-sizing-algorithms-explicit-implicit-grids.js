export default {
  id: 'css-masterclass-advanced-002-css-grid-2d-architecture-track-sizing-algorithms-explicit-implicit-grids',
  slug: 'css-grid-2d-architecture-track-sizing-algorithms-explicit-implicit-grids',
  chapter: 6,
  order: 2,
  title: 'Grid: rows, columns and tracks',
  subtitle: 'Macro Layout Engines Flexbox and Grid',
  tags: ['grid', 'fr', 'minmax', 'auto-fit', 'grid-template-areas'],
  hook: {
    question: 'How do you get as many columns as fit, each at least 200px wide, with one line of CSS and no media query?',
    realWorldContext: 'In flexbox the items decide the layout. In grid the container does: you draw the lines first and put the items in afterwards.',
    previewVisualizationId: 'JSNotebook',
  },
  intuition: {
    prose: [
      `### Drawing the lines

\`\`\`css
.page {
  display: grid;
  grid-template-columns: 200px 1fr 1fr;
  gap: 16px;
}
\`\`\`

A column or row is called a **track**. Three columns have four **lines**, numbered from 1. Counted from the end, the last line is −1.

\`fr\` is a share of the space that is left when the fixed tracks and the gaps have had theirs. With 632px: 632 − 200 − 2·16 = 400, so each \`fr\` is 200px.`,
      `### Putting items in

Items fill the cells one by one, row after row. To place one yourself, name the lines it goes between:

\`\`\`css
.wide   { grid-column: 1 / -1; }   /* from the first line to the last */
.double { grid-column: span 2; }   /* two columns, wherever it lands */
\`\`\`

Or draw the page with names:

\`\`\`css
grid-template-areas:
  "head head"
  "side main";
\`\`\`

and then \`grid-area: side\` on the item.`,
      `### As many columns as fit

\`\`\`css
grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
\`\`\`

Read it from the inside: each column is at least 200px wide and otherwise one share, and there are as many as fit. When the window gets narrower, a column drops away by itself.

\`auto-fit\` is the same, except that empty columns are closed up. With two cards in a wide container, \`auto-fit\` makes them fill the row, and \`auto-fill\` keeps the empty places.`,
      `### Tracks you didn't ask for

If there are more items than cells, the grid makes new rows: **implicit** tracks. Their height comes from \`grid-auto-rows\`, which is \`auto\` at first. So you seldom have to write \`grid-template-rows\` at all.`,
    ],
    callouts: [
      {
        type: 'strategy',
        title: 'Flex or grid?',
        body: `- **Flex** when the items should decide: a row of buttons, a menu, tags that wrap.
- **Grid** when things should line up in two directions: a page, a gallery, a form.

They go together: a grid for the page, and flex inside its parts.`,
      },
    ],
    visualizations: [
      {
        id: 'JSNotebook',
        title: 'Try it: Grid: rows, columns and tracks',
        props: {
          lesson: {
            title: 'Grid: rows, columns and tracks',
            subtitle: 'Decide what each page will show, then run it. Solve the challenge at the end.',
            cells: [
              {
                id: 1,
                type: 'js',
                plainPage: true,
                instruction: `### What is one fr?

**Predict first:** the grid is 500px wide. How wide is each column?`,
                explanation: '500 − 120 − 2·10 = 360px are left for 3 shares, so one `fr` is 120px. The columns are **120px, 120px and 240px**. The browser gives you the worked-out sizes when you ask for the computed value.',
                html: '<div class="grid"><b>1</b><b>2</b><b>3</b></div>',
                css: `.grid { display: grid; width: 500px; gap: 10px; grid-template-columns: 120px 1fr 2fr; }
b { background: lightblue; height: 40px; }`,
                startCode: `const columns = getComputedStyle(document.querySelector(".grid")).gridTemplateColumns;
console.log(columns);`,
                outputHeight: 70,
              },
              {
                id: 'challenge',
                type: 'challenge',
                plainPage: true,
                instruction: `### A page and a gallery

1. The head runs over both columns. Below it, the side is **120px** wide and the main part takes the rest.
2. The gallery in the main part gets **as many columns as fit**, each at least 100px wide, with gaps of 10px. Don't write down a number of columns.`,
                html: `<div class="page">
  <header>Head</header>
  <nav>Side</nav>
  <main class="gallery"><b>1</b><b>2</b><b>3</b><b>4</b><b>5</b></main>
</div>`,
                css: `.page { width: 480px; }
header { background: gold; }
nav { background: lightgreen; }
b { background: lightblue; height: 50px; }

.page {

}

.gallery {

}`,
                solutionCss: `.page { width: 480px; }
header { background: gold; }
nav { background: lightgreen; }
b { background: lightblue; height: 50px; }

.page {
  display: grid;
  grid-template-columns: 120px 1fr;
  gap: 10px;
}

header { grid-column: 1 / -1; }

.gallery {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(100px, 1fr));
  gap: 10px;
}`,
                outputHeight: 180,
                checks: [
                  {
                    label: 'The head is as wide as the page',
                    test: ({ box }) => box('header').width === 480,
                  },
                  {
                    label: 'The side is 120px wide, with the main part beside it',
                    test: ({ box }) => box('nav').width === 120 && box('main').left >= box('nav').right && box('main').top === box('nav').top,
                  },
                  {
                    label: 'The gallery has three columns here',
                    test: () => new Set([...document.querySelectorAll('b')].map((b) => b.offsetLeft)).size === 3,
                  },
                  {
                    label: 'On a page of 360px the gallery has two columns',
                    test: ({ $ }) => { $('.page').style.width = '360px'; const n = new Set([...document.querySelectorAll('b')].map((b) => b.offsetLeft)).size; $('.page').style.width = ''; return n === 2 },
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
      `### How the tracks get their sizes

1. Fixed tracks get their size.
2. \`auto\` and \`min-content\` tracks get at least what their content needs.
3. What is left goes to the \`fr\` tracks.
4. If there are no \`fr\` tracks, \`auto\` tracks stretch to fill the rest.

\`1fr\` means \`minmax(auto, 1fr)\`, so a column is never narrower than its longest word. \`minmax(0, 1fr)\` lifts that limit.

### A minimum that doesn't overflow

On a window narrower than 200px, \`minmax(200px, 1fr)\` sticks out. \`minmax(min(200px, 100%), 1fr)\` is at least 200px, but never more than the container.

### \`dense\`

\`grid-auto-flow: dense\` goes back and fills holes with later items. The order on the screen then differs from the order in the HTML, so keep it for pictures whose order doesn't matter.`,
    ],
    callouts: [],
    visualizations: [],
  },
  spiral: {
    futureLinks: [
      'Next: items that overlap, and grids inside grids.',
    ],
  },
  quiz: [
    {
      id: 'css-masterclass-advanced-002-css-grid-2d-architecture-track-sizing-algorithms-explicit-implicit-grids-quiz-1',
      type: 'choice',
      text: 'A grid is 420px wide, with `100px 1fr 1fr` and gaps of 10px. How wide is one `fr`?',
      options: [
        '150px',
        '160px',
        '140px',
        '210px',
      ],
      answer: '150px',
      hints: [
        'Take away the fixed column and the gaps first.',
      ],
      explanation: '420 − 100 − 2·10 = 300, for two shares.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-002-css-grid-2d-architecture-track-sizing-algorithms-explicit-implicit-grids-quiz-2',
      type: 'choice',
      text: 'What does `grid-column: 1 / -1` do?',
      options: [
        'The item runs over all the columns',
        'It leaves out the first column',
        'It puts the item in the last column',
        'It removes the item',
      ],
      answer: 'The item runs over all the columns',
      hints: [
        'Do the numbers count columns or lines?',
      ],
      explanation: 'The numbers are lines: from the first to the last.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-002-css-grid-2d-architecture-track-sizing-algorithms-explicit-implicit-grids-quiz-3',
      type: 'choice',
      text: 'Two cards stand in a wide `auto-fit` grid with `minmax(200px, 1fr)`. What do they do?',
      options: [
        'They share the whole row',
        'They stay 200px wide',
        'They stand one under the other',
        'They leave the empty columns open',
      ],
      answer: 'They share the whole row',
      hints: [
        'What happens to the empty columns?',
      ],
      explanation: '`auto-fit` closes up the empty columns, so the `1fr` of the two cards grows. `auto-fill` would keep them.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-002-css-grid-2d-architecture-track-sizing-algorithms-explicit-implicit-grids-quiz-4',
      type: 'choice',
      text: 'There are seven items in a grid with `grid-template-rows: 100px` and three columns. How high is the second row?',
      options: [
        'As high as its content',
        '100px',
        '0px',
        "It isn't made",
      ],
      answer: 'As high as its content',
      hints: [
        'For how many rows did you give a height?',
      ],
      explanation: 'Only the first row was asked for. The others are implicit, and `grid-auto-rows` is `auto`.',
      reviewSection: 'intuition',
    },
  ],
  mentalModel: [
    'I can work out what one `fr` is.',
    'I can place an item by its lines.',
    'I can build a gallery that needs no media query.',
  ],
  checkpoints: [
    'read-intuition',
  ],
}
