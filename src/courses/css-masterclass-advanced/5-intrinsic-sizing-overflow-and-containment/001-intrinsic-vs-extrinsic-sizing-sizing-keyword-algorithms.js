export default {
  id: 'css-masterclass-advanced-001-intrinsic-vs-extrinsic-sizing-sizing-keyword-algorithms',
  slug: 'intrinsic-vs-extrinsic-sizing-sizing-keyword-algorithms',
  chapter: 5,
  order: 1,
  title: 'Sizes from the content: min-content, max-content, fit-content',
  subtitle: 'Intrinsic Sizing Overflow and Containment',
  tags: ['intrinsic sizing', 'min-content', 'max-content', 'fit-content'],
  hook: {
    question: 'How do you make a box exactly as wide as its text, but never wider than the screen?',
    realWorldContext: 'Some sizes come from outside: the parent has 600px to give. Others come from inside: this word needs 84px. Most layout bugs are a quarrel between the two.',
    previewVisualizationId: 'JSNotebook',
  },
  intuition: {
    prose: [
      `### Two kinds of size

- An **extrinsic** size comes from outside the box: \`300px\`, \`50%\`, or the room in the parent.
- An **intrinsic** size comes from what is in it: a long word, a picture, a line of text.

\`width: auto\` on a block is extrinsic: it fills the parent. \`height: auto\` is intrinsic: it is as high as the content.`,
      `### The three words

| Value | How wide |
|---|---|
| \`min-content\` | as narrow as possible without anything sticking out: the longest word |
| \`max-content\` | all the text on one line, however long that is |
| \`fit-content\` | \`max-content\`, but no wider than the room there is |

Written as a sum, \`fit-content\` is: the room, but at most \`max-content\` and at least \`min-content\`.`,
      `### Where you already use them

- A float, an \`inline-block\` and an absolutely positioned box take \`fit-content\` by themselves. That is called *shrink to fit*.
- A flex item doesn't get narrower than its \`min-content\`, because its \`min-width\` is \`auto\`.
- In a grid, \`1fr\` is short for \`minmax(auto, 1fr)\`, so a column doesn't get narrower than its longest word either.

The last two explain the classic bug: one long web address makes a whole layout too wide. The cure is \`min-width: 0\` on the flex item, or \`minmax(0, 1fr)\` for the column, with \`overflow-wrap: anywhere\` for the text.`,
    ],
    callouts: [
      {
        type: 'strategy',
        title: 'Centre a box as wide as its text',
        body: '`width: fit-content; margin-inline: auto;` centres a title or a label without a wrapper around it.',
      },
    ],
    visualizations: [
      {
        id: 'JSNotebook',
        title: 'Try it: Sizes from the content: min-content, max-content, fit-content',
        props: {
          lesson: {
            title: 'Sizes from the content: min-content, max-content, fit-content',
            subtitle: 'Decide what each page will show, then run it. Solve the challenge at the end.',
            cells: [
              {
                id: 1,
                type: 'js',
                plainPage: true,
                instruction: `### Three widths of one text

**Predict first:** where do the lines break in each box?`,
                explanation: `- **min-content** breaks after every word it can: it is as wide as "extraordinary".
- **max-content** never breaks, and sticks out of the dashed room.
- **fit-content** wants to be as wide as \`max-content\`, but the room ends at 220px, so it breaks there.`,
                html: `<div class="room">
  <p class="a">A rather extraordinary sentence about boxes</p>
  <p class="b">A rather extraordinary sentence about boxes</p>
  <p class="c">A rather extraordinary sentence about boxes</p>
</div>`,
                css: `.room { width: 220px; outline: 1px dashed gray; }
p { background: lightblue; margin: 8px 0; }

.a { width: min-content; }
.b { width: max-content; }
.c { width: fit-content; }`,
                outputHeight: 250,
              },
              {
                id: 'challenge',
                type: 'challenge',
                plainPage: true,
                instruction: `### A long address

1. The title should be as wide as its text and stand in the **middle** of the room.
2. The long address pushes the row out of the room. Make the row fit again, with the button still inside. The address may break.`,
                html: `<div class="room">
  <h3 class="title">Files</h3>
  <div class="row">
    <span class="address">https://example.com/a/very/long/address/without/any/space/report.pdf</span>
    <button class="button">Open</button>
  </div>
</div>`,
                css: `.room { width: 260px; outline: 1px dashed gray; }

.title { background: gold; margin: 0; }

.row { display: flex; gap: 8px; margin-top: 8px; }
.address { background: lightblue; }
.button { width: 60px; flex: none; }`,
                solutionCss: `.room { width: 260px; outline: 1px dashed gray; }

.title { background: gold; margin: 0; width: fit-content; margin-inline: auto; }

.row { display: flex; gap: 8px; margin-top: 8px; }
.address { background: lightblue; min-width: 0; overflow-wrap: anywhere; }
.button { width: 60px; flex: none; }`,
                outputHeight: 150,
                checks: [
                  {
                    label: 'The title is narrower than half the room',
                    test: ({ box }) => box('.title').width < 130,
                  },
                  {
                    label: 'It stands in the middle',
                    test: ({ box }) => Math.abs((box('.title').left - box('.room').left) - (box('.room').right - box('.title').right)) < 1,
                  },
                  {
                    label: 'The button is inside the room',
                    test: ({ box }) => box('.button').right <= box('.room').right + 0.5,
                  },
                  {
                    label: 'The whole address can be read',
                    test: ({ $ }) => $('.address').scrollWidth <= $('.address').clientWidth + 1 || getComputedStyle($('.address')).display === 'inline',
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
      `### Why a percentage height does nothing

\`height: 50%\` needs the height of the parent. If the parent has \`height: auto\`, its height depends on its content, which includes this box. The browser breaks the circle by treating the percentage as \`auto\`. Give the parent a real height, or use flex or grid, where the stretched height counts as known.

### \`fit-content(20rem)\`

In \`grid-template-columns\` there is also a function. \`fit-content(20rem)\` makes the column as wide as its content, but at most 20rem. It suits a sidebar.`,
    ],
    callouts: [],
    visualizations: [],
  },
  spiral: {
    futureLinks: [
      "Next: what happens to content that doesn't fit.",
    ],
  },
  quiz: [
    {
      id: 'css-masterclass-advanced-001-intrinsic-vs-extrinsic-sizing-sizing-keyword-algorithms-quiz-1',
      type: 'choice',
      text: 'What decides the width of `min-content` for a text?',
      options: [
        'The longest word',
        'The shortest word',
        'The first line',
        'The width of the parent',
      ],
      answer: 'The longest word',
      hints: [
        'Where may a text break?',
      ],
      explanation: 'The text may break between any two words, but not inside one.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-001-intrinsic-vs-extrinsic-sizing-sizing-keyword-algorithms-quiz-2',
      type: 'choice',
      text: 'A box with `fit-content` has little text in a wide parent. How wide is it?',
      options: [
        'As wide as its text',
        'As wide as the parent',
        'Half the parent',
        'As wide as its longest word',
      ],
      answer: 'As wide as its text',
      hints: [
        'Which of the two is smaller here: the text or the room?',
      ],
      explanation: 'It wants `max-content`, and there is room for it.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-001-intrinsic-vs-extrinsic-sizing-sizing-keyword-algorithms-quiz-3',
      type: 'choice',
      text: 'Why can one long word make a flex item too wide?',
      options: [
        'Its `min-width` is `auto`, so it keeps room for the word',
        'Flex items ignore `width`',
        "Words can't break in flex",
        'The container has no `gap`',
      ],
      answer: 'Its `min-width` is `auto`, so it keeps room for the word',
      hints: [
        'How narrow may a flex item become?',
      ],
      explanation: 'With `min-width: 0` the item may become narrower than its content.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-001-intrinsic-vs-extrinsic-sizing-sizing-keyword-algorithms-quiz-4',
      type: 'choice',
      text: 'Why does `height: 50%` often do nothing?',
      options: [
        'The parent has no definite height',
        "Percentages aren't allowed for heights",
        'The box is empty',
        '50% is too small',
      ],
      answer: 'The parent has no definite height',
      hints: [
        '50% of what?',
      ],
      explanation: "The parent's height would depend on the child, and the child's on the parent.",
      reviewSection: 'intuition',
    },
  ],
  mentalModel: [
    'I can say whether a size comes from outside or from inside.',
    'I can choose between the three words.',
    'I can keep a long word from breaking a layout.',
  ],
  checkpoints: [
    'read-intuition',
  ],
}
