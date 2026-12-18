export default {
  id: 'css-masterclass-advanced-002-display-type-taxonomy-bfc-creation-inline-flow',
  slug: 'display-type-taxonomy-bfc-creation-inline-flow',
  chapter: 4,
  order: 2,
  title: 'display: outside, inside, and formatting contexts',
  subtitle: 'Box Model and Formatting Contexts',
  tags: ['display', 'block formatting context', 'inline', 'float'],
  hook: {
    question: "A picture floats to the left, and the card around it ends halfway down the picture. Why doesn't the card see its own picture?",
    realWorldContext: '`display` answers two questions at once: how does this box behave among its neighbours, and how are its children laid out? Once you see both, the list of values stops being a list to learn by heart.',
    previewVisualizationId: 'JSNotebook',
  },
  intuition: {
    prose: [
      `### Two words in one

Every value of \`display\` has an **outer** and an **inner** part. You can even write both:

| You write | Outside | Inside |
|---|---|---|
| \`block\` | on a line of its own | ordinary flow |
| \`inline\` | in the line of text | ordinary flow |
| \`inline-block\` | in the line of text | a world of its own |
| \`flow-root\` | on a line of its own | a world of its own |
| \`flex\` (= \`block flex\`) | on a line of its own | flex |
| \`inline-flex\` (= \`inline flex\`) | in the line of text | flex |

So \`flex\` says nothing about how the children of the children behave. It is about the box and its direct children only.`,
      `### An inline box has no size of its own

\`width\`, \`height\` and the top and bottom margins have no effect on an ordinary inline element such as \`<span>\` or \`<a>\`. Its size comes from its text, and it may be broken over several lines. Padding is painted above and below it, but the lines of text don't make room.

For a link that should look like a button, use \`inline-block\` or \`inline-flex\`.`,
      `### A world of its own

A **block formatting context** (BFC) is a region with its own layout. Three things are true of it:

1. Its children's margins don't collapse with its own.
2. It grows to hold the floats inside it.
3. It stands beside a float outside it, rather than under it.

\`display: flow-root\` makes one and does nothing else. \`overflow: hidden\`, \`float\`, \`position: absolute\` and the items of a flex or grid container are BFCs too, each with effects of its own.`,
    ],
    callouts: [
      {
        type: 'warning',
        title: '`overflow: hidden` as a trick',
        body: 'You will see `overflow: hidden` used to hold floats or margins in. It works, because it makes a BFC. It also cuts off shadows, menus and focus outlines that reach over the edge. `flow-root` does the same job without that.',
      },
    ],
    visualizations: [
      {
        id: 'JSNotebook',
        title: 'Try it: display: outside, inside, and formatting contexts',
        props: {
          lesson: {
            title: 'display: outside, inside, and formatting contexts',
            subtitle: 'Decide what each page will show, then run it. Solve the challenge at the end.',
            cells: [
              {
                id: 1,
                type: 'js',
                plainPage: true,
                instruction: `### A card that loses its picture

**Predict first:** both cards hold a floating box of 60px. How high is each card?`,
                explanation: "The first is **24px** high: one line of 20px and two borders. A float is taken out of the ordinary flow, so it doesn't count for the height. The second is **64px**: a formatting context has to hold its floats.",
                html: `<div class="card" id="a"><div class="pic"></div>block</div>
<div class="card root" id="b"><div class="pic"></div>flow-root</div>`,
                css: `.card { border: 2px solid steelblue; margin-bottom: 60px; line-height: 20px; }
.pic { float: left; width: 60px; height: 60px; margin-right: 8px; background: gold; }

.root { display: flow-root; }`,
                startCode: `for (const id of ["a", "b"]) {
  const card = document.getElementById(id);
  console.log(card.textContent, "is", card.offsetHeight, "px high");
}`,
                outputHeight: 200,
              },
              {
                id: 'challenge',
                type: 'challenge',
                plainPage: true,
                instruction: `### A link you can hit

The link should be a button of 140px by 44px, large enough for a finger, and stay **in the sentence**. The note beside the picture should keep to its own column: its second line must not run under the picture. Change only \`display\`, once for each.`,
                html: `<p>Read the rules, then <a class="button" href="#">Start</a> when ready.</p>
<div class="pic"></div>
<div class="note">This note is long enough to need several lines, so you can see where the lines begin after the picture has ended.</div>`,
                css: `body { margin: 0; width: 300px; }

.button {
  width: 140px;
  height: 44px;
  line-height: 44px;
  text-align: center;
  background: gold;
}

.pic { float: left; width: 80px; height: 30px; background: lightblue; }
.note { background: whitesmoke; }`,
                solutionCss: `body { margin: 0; width: 300px; }

.button {
  display: inline-block;
  width: 140px;
  height: 44px;
  line-height: 44px;
  text-align: center;
  background: gold;
}

.pic { float: left; width: 80px; height: 30px; background: lightblue; }
.note { display: flow-root; background: whitesmoke; }`,
                outputHeight: 240,
                checks: [
                  {
                    label: 'The button is 140px by 44px',
                    test: ({ box }) => box('.button').width === 140 && box('.button').height === 44,
                  },
                  {
                    label: 'It is still in the line of text',
                    test: ({ style }) => style('.button').display.startsWith('inline'),
                  },
                  {
                    label: 'The note begins to the right of the picture, on every line',
                    test: ({ box }) => box('.note').left === 80,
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
      `### The gap between inline blocks

Two \`inline-block\` elements on separate lines of the HTML have a small gap between them. It is a space character: the line break in the source counts as one, as it does between two words. In a flex container the gap is gone, because white space between the items is dropped.

### \`display: contents\`

The box itself disappears, and its children take its place in the parent's layout. It helps when a wrapper stands between a grid and the items you want in the grid. Background, border and padding of the wrapper are gone too. Don't use it on a button or a table: some browsers then forget what the element is for people who use a screen reader.`,
    ],
    callouts: [],
    visualizations: [],
  },
  spiral: {
    futureLinks: [
      'Next: what a position is measured from.',
    ],
  },
  quiz: [
    {
      id: 'css-masterclass-advanced-002-display-type-taxonomy-bfc-creation-inline-flow-quiz-1',
      type: 'choice',
      text: 'You give a `<span>` a width of 200px and nothing happens. Why?',
      options: [
        'An inline box takes its size from its text',
        '200px is too large',
        "`<span>` can't be styled",
        'The width needs `!important`',
      ],
      answer: 'An inline box takes its size from its text',
      hints: [
        'What is the `display` of a `<span>`?',
      ],
      explanation: "`width` and `height` don't apply to ordinary inline boxes. With `inline-block` they do.",
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-002-display-type-taxonomy-bfc-creation-inline-flow-quiz-2',
      type: 'choice',
      text: 'What does `inline-flex` mean?',
      options: [
        'In the line of text outside, flex inside',
        'Flex items on one line',
        'Flex outside, inline inside',
        'The same as `flex`',
      ],
      answer: 'In the line of text outside, flex inside',
      hints: [
        'Split it into an outer and an inner part.',
      ],
      explanation: 'The first word is about the neighbours and the second about the children.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-002-display-type-taxonomy-bfc-creation-inline-flow-quiz-3',
      type: 'choice',
      text: 'Why is a card lower than the floating picture inside it?',
      options: [
        "A float doesn't count for the height of a block",
        'The picture has a margin',
        'The card has `height: 0`',
        'Floats are always placed outside their parent',
      ],
      answer: "A float doesn't count for the height of a block",
      hints: [
        'What does the card measure to find its height?',
      ],
      explanation: 'The float is out of the ordinary flow. A formatting context does count it.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-002-display-type-taxonomy-bfc-creation-inline-flow-quiz-4',
      type: 'choice',
      text: 'Which value makes a formatting context and does nothing else?',
      options: [
        '`flow-root`',
        '`block`',
        '`contents`',
        '`inline`',
      ],
      answer: '`flow-root`',
      hints: [
        'Which name says that it is the root of a flow?',
      ],
      explanation: '`overflow: hidden` makes one too, but it also cuts off what reaches over the edge.',
      reviewSection: 'intuition',
    },
  ],
  mentalModel: [
    'I can split a `display` value into its outer and inner part.',
    'I can make a link as large as a button.',
    'I can say what a block formatting context does.',
  ],
  checkpoints: [
    'read-intuition',
  ],
}
