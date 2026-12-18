export default {
  id: 'css-masterclass-advanced-001-flexbox-main-cross-axis-geometry-flex-shifting-algebra-alignment',
  slug: 'flexbox-main-cross-axis-geometry-flex-shifting-algebra-alignment',
  chapter: 6,
  order: 1,
  title: 'Flexbox: how the space is shared out',
  subtitle: 'Macro Layout Engines Flexbox and Grid',
  tags: ['flexbox', 'flex-grow', 'flex-shrink', 'flex-basis', 'align-items'],
  hook: {
    question: "One item has `flex-grow: 2` and the other has `flex-grow: 1`. Why isn't the first one twice as wide?",
    realWorldContext: 'Flexbox lays out items in one direction and then deals with what is left over, or missing. Once you can do that sum by hand, no flex layout is a mystery.',
    previewVisualizationId: 'JSNotebook',
  },
  intuition: {
    prose: [
      `### Two axes

\`display: flex\` puts the direct children in a row. The direction they follow is the **main axis**; the one across it is the **cross axis**. With \`flex-direction: column\` the two change places.

- \`justify-content\` places the items along the **main** axis.
- \`align-items\` places them along the **cross** axis. Its initial value is \`stretch\`, so items in a row get the same height.
- \`gap\` puts space between the items.`,
      `### The sum

Each item has three numbers: \`flex: grow shrink basis\`.

1. Give every item its **basis**, the size it starts from. \`auto\` means: take \`width\`, or else the size of the content.
2. Add them up, with the gaps, and subtract that from the container.
3. **Something left?** Share it out in the proportions of \`flex-grow\`.
4. **Something missing?** Take it away in the proportions of \`flex-shrink\` × basis. A large item gives up more than a small one.

Only the **rest** is shared out, not the whole width. Take a container of 400px and two items with a basis of 100px. The rest is 200px. With grow 2 and 1 they get 133 and 67 more, so they are 233px and 167px wide. Not twice as wide.`,
      `### The short forms

| You write | It means | Good for |
|---|---|---|
| \`flex: 1\` | \`1 1 0\` | equal shares, whatever is inside |
| \`flex: auto\` | \`1 1 auto\` | shares the rest; more content, more width |
| \`flex: none\` | \`0 0 auto\` | keeps its size: an icon, a button |
| nothing | \`0 1 auto\` | may shrink, doesn't grow |

With \`flex: 1\` the basis is 0, so the whole width is "the rest". Now \`flex: 2\` beside \`flex: 1\` really is twice as wide.`,
      `### An auto margin takes the rest

\`margin-left: auto\` on an item takes all the free space on its left. In a menu that pushes the last item to the right, with no extra wrapper. Free space goes to auto margins before \`justify-content\` gets any.`,
    ],
    callouts: [
      {
        type: 'warning',
        title: 'The order on the screen is not the order of the Tab key',
        body: '`order` and `row-reverse` change only what you see. The Tab key and a screen reader follow the HTML. If the order matters, change the HTML.',
      },
    ],
    visualizations: [
      {
        id: 'JSNotebook',
        title: 'Try it: Flexbox: how the space is shared out',
        props: {
          lesson: {
            title: 'Flexbox: how the space is shared out',
            subtitle: 'Decide what each page will show, then run it. Solve the challenge at the end.',
            cells: [
              {
                id: 1,
                type: 'js',
                plainPage: true,
                instruction: `### Do the sum first

**Predict first:** the container is 400px wide, and each item starts at 100px. How wide are the two items in each row?`,
                explanation: `Row a: **233 and 167**. The rest is 400 − 200 = 200px, shared 2 to 1.

Row b: **267 and 133**. The items start from 0, so all 400px are shared 2 to 1.`,
                html: `<div class="row a"><div class="two">2</div><div class="one">1</div></div>
<div class="row b"><div class="two">2</div><div class="one">1</div></div>`,
                css: `.row { display: flex; width: 400px; margin-bottom: 10px; }
.row div { background: lightblue; outline: 1px solid white; }

/* a: from 100px, share the rest 2 to 1 */
.a .two { flex: 2 1 100px; }
.a .one { flex: 1 1 100px; }

/* b: from 0 */
.b .two { flex: 2; }
.b .one { flex: 1; }`,
                startCode: `for (const row of document.querySelectorAll(".row")) {
  console.log([...row.children].map((item) => Math.round(item.getBoundingClientRect().width)).join(" and "));
}`,
                outputHeight: 90,
              },
              {
                id: 'challenge',
                type: 'challenge',
                plainPage: true,
                instruction: `### A toolbar

Build this bar, 500px wide and 50px high.

1. Everything stands in the **middle** of its height.
2. The search field takes **all the room** that is left.
3. The logo keeps its 80px, also when the bar gets narrow.
4. There are 10px between the parts.`,
                html: `<div class="bar">
  <div class="logo">Logo</div>
  <input class="search" placeholder="Search" aria-label="Search">
  <button class="login">Sign in</button>
</div>`,
                css: `.bar { width: 500px; height: 50px; background: whitesmoke; }
.logo { width: 80px; height: 30px; background: gold; }
.search { box-sizing: border-box; height: 30px; }
.login { width: 70px; height: 30px; }`,
                solutionCss: `.bar { width: 500px; height: 50px; background: whitesmoke; display: flex; align-items: center; gap: 10px; }
.logo { width: 80px; height: 30px; background: gold; flex: none; }
.search { box-sizing: border-box; height: 30px; flex: 1; min-width: 0; }
.login { width: 70px; height: 30px; }`,
                outputHeight: 90,
                checks: [
                  {
                    label: 'Every part stands 10px from the top of the bar',
                    test: ({ box }) => ['.logo', '.search', '.login'].every((part) => Math.abs(box(part).top - box('.bar').top - 10) < 1),
                  },
                  {
                    label: 'The search field is 330px wide: 500 − 80 − 70 − 2·10',
                    test: ({ box }) => Math.round(box('.search').width) === 330,
                  },
                  {
                    label: 'In a bar of 200px the logo is still 80px wide',
                    test: ({ $, box }) => { $('.bar').style.width = '200px'; const width = box('.logo').width; $('.bar').style.width = ''; return width === 80 },
                  },
                  {
                    label: 'The button ends at the right edge',
                    test: ({ box }) => Math.abs(box('.login').right - box('.bar').right) < 1,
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
      `### When an item reaches its limit

If an item would become narrower than its \`min-width\` or wider than its \`max-width\`, it is fixed at that limit. The browser then does the sum again with the other items. That may happen several times in one layout.

The \`min-width\` of a flex item is \`auto\`, which is its \`min-content\` size. It explains why \`flex: 1\` doesn't always give equal columns: one long word holds its column open. \`min-width: 0\` lets it go.

### Shrinking, worked out

A container of 300px holds items with a basis of 300px and 100px, and both may shrink. 100px are missing. The weights are 1 × 300 and 1 × 100, so the first gives up 75px and the second 25px. They end at 225px and 75px, still 3 to 1.

### Lines

With \`flex-wrap: wrap\`, items that don't fit go to a new line, and **each line does its own sum**. That is why the last line of wrapped cards with \`flex: 1\` gets wider cards than the others. If the columns should line up, use grid.`,
    ],
    callouts: [],
    visualizations: [],
  },
  spiral: {
    futureLinks: [
      'Next: grid: rows and columns at once.',
    ],
  },
  quiz: [
    {
      id: 'css-masterclass-advanced-001-flexbox-main-cross-axis-geometry-flex-shifting-algebra-alignment-quiz-1',
      type: 'choice',
      text: 'What is shared out in the proportions of `flex-grow`?',
      options: [
        'The space left over after the basis',
        'The full width of the container',
        'The gaps',
        'The width of the content',
      ],
      answer: 'The space left over after the basis',
      hints: [
        'What has each item been given before?',
      ],
      explanation: 'First every item gets its basis. Only the rest is shared out.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-001-flexbox-main-cross-axis-geometry-flex-shifting-algebra-alignment-quiz-2',
      type: 'choice',
      text: 'Which value makes three columns of equal width, whatever is in them (except for very long words)?',
      options: [
        '`flex: 1`',
        '`flex: auto`',
        '`flex: none`',
        '`flex-grow: 1` with `flex-basis: auto`',
      ],
      answer: '`flex: 1`',
      hints: [
        'From which size should every item start?',
      ],
      explanation: 'The basis is 0, so all the width is shared out evenly.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-001-flexbox-main-cross-axis-geometry-flex-shifting-algebra-alignment-quiz-3',
      type: 'choice',
      text: '`flex-direction: column` is set. What does `justify-content: center` do?',
      options: [
        'It centres the items up and down',
        'It centres the items left and right',
        'Nothing',
        'It centres the text',
      ],
      answer: 'It centres the items up and down',
      hints: [
        'Which way does the main axis run now?',
      ],
      explanation: '`justify-content` follows the main axis, which now runs from top to bottom.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-001-flexbox-main-cross-axis-geometry-flex-shifting-algebra-alignment-quiz-4',
      type: 'choice',
      text: 'How do you push only the last item of a menu to the right?',
      options: [
        '`margin-left: auto` on that item',
        '`float: right` on that item',
        '`justify-content: right` on that item',
        '`order: 99` on that item',
      ],
      answer: '`margin-left: auto` on that item',
      hints: [
        'What can take up all the free space before the item?',
      ],
      explanation: 'An auto margin takes all the free space on that side. `float` does nothing on a flex item.',
      reviewSection: 'intuition',
    },
  ],
  mentalModel: [
    'I can work out the width of flex items by hand.',
    'I know when to write `flex: 1`, `auto` or `none`.',
    'I know which property works along which axis.',
  ],
  checkpoints: [
    'read-intuition',
  ],
}
