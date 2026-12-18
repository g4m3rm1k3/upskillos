export default {
  id: 'css-masterclass-advanced-001-typographic-geometry-font-metrics-line-boxes-vertical-alignment',
  slug: 'typographic-geometry-font-metrics-line-boxes-vertical-alignment',
  chapter: 9,
  order: 1,
  title: 'Font metrics, line boxes and vertical alignment',
  subtitle: 'Typography Writing Modes and Internationalization',
  tags: ['typography', 'line-height', 'vertical-align', 'baseline'],
  hook: {
    question: 'Why is there always a small gap below a picture in a card, although every margin is 0?',
    realWorldContext: "Text is laid out on lines, and everything in a line has to agree about where it stands. The gap under the picture, the icon that hangs too low and the button whose text isn't quite in the middle all come from here.",
    previewVisualizationId: 'JSNotebook',
  },
  intuition: {
    prose: [
      `### What \`font-size\` measures

\`font-size: 16px\` is not the height of a letter. It is the size of the **em square**, the frame in which the designer drew the letters. How much of it a letter fills is up to the font, so two fonts of 16px can look quite different in size.

A few lines in the frame have names:

- the **baseline**: what the letters stand on;
- the **x-height**: the height of an x;
- the **cap height**: the height of an H;
- the **descent**: how far the tail of a g reaches below the baseline.`,
      `### The line box

Each line of text is a box of its own. Its height comes from \`line-height\`. With \`font-size: 16px; line-height: 1.5\` it is 24px. The letters need less, about 18px in many fonts, so the rest is shared: half above, half below. That is called **half-leading**.`,
      `### \`vertical-align\` works in a line

It says how an inline element stands in its line. It has nothing to do with centring things in a box.

| Value | It lines up |
|---|---|
| \`baseline\` (initial) | its baseline with the baseline of the line |
| \`middle\` | its middle with the baseline plus half an x-height |
| \`top\`, \`bottom\` | its edge with the edge of the line box |
| a length, such as \`-2px\` | moved from the baseline by that much |

\`middle\` is the middle of the *small* letters, so an icon beside capitals seems to hang too low.`,
      `### Now the gap under the picture

A picture is inline. Its bottom edge stands on the baseline, like a letter. Below the baseline, the line keeps room for the tails of letters such as g, even if there are no letters. That room is the gap.

Two cures: \`display: block\` on the picture, so that it isn't in a line any more, or \`vertical-align: bottom\`.`,
    ],
    callouts: [
      {
        type: 'strategy',
        title: 'An icon beside text',
        body: 'Make the pair a flex container: `display: inline-flex; align-items: center; gap: 0.4em`. Then the middle of the icon is at the middle of the line. Give the icon `width: 1em; height: 1em`, and it grows along with the text.',
      },
    ],
    visualizations: [
      {
        id: 'JSNotebook',
        title: 'Try it: Font metrics, line boxes and vertical alignment',
        props: {
          lesson: {
            title: 'Font metrics, line boxes and vertical alignment',
            subtitle: 'Decide what each page will show, then run it. Solve the challenge at the end.',
            cells: [
              {
                id: 1,
                type: 'js',
                plainPage: true,
                instruction: `### Where does the gap come from?

**Predict first:** the first and the second card hold the same box of 50px, which stands in a line like a picture. Which card is higher, and by what?`,
                explanation: "The **first** one: you see a yellow strip under the blue box. The box stands on the baseline, and the line keeps room below it for the tails of letters. As a block, it isn't in a line, and the card is exactly **50px** high. How thick the strip is depends on the font and on `line-height`.",
                html: `<div class="card"><span class="pic"></span></div>
<div class="card"><span class="pic block"></span></div>`,
                css: `.card { background: gold; width: 120px; margin-bottom: 10px; font-size: 20px; line-height: 1.5; }
.pic { display: inline-block; width: 100%; height: 50px; background: steelblue; }

.block { display: block; }`,
                startCode: `document.querySelectorAll(".card").forEach((card, i) => {
  console.log("card", i + 1, "is", card.getBoundingClientRect().height.toFixed(1), "px high");
});`,
                outputHeight: 150,
              },
              {
                id: 'challenge',
                type: 'challenge',
                plainPage: true,
                instruction: `### Line things up

1. Remove the strip under the picture, so that the card is exactly 60px high.
2. In the button, the middle of the icon should be at the middle of the button, with the text beside it and a gap of 8px.
3. The large word and the small word in the last line should stand on the **same baseline**.`,
                html: `<div class="card"><span class="pic"></span></div>
<button class="button"><span class="icon"></span><span class="label">Save</span></button>
<div class="price"><span class="big">49</span><span class="small">per month</span></div>`,
                css: `.card { width: 120px; background: gold; margin-bottom: 12px; }
.pic { display: inline-block; width: 100%; height: 60px; background: steelblue; }

.button { width: 120px; height: 44px; padding: 0; font-size: 16px; }
.icon { display: inline-block; width: 24px; height: 24px; background: tomato; }

.price { display: flex; gap: 6px; margin-top: 12px; align-items: center; }
.big { font-size: 40px; }
.small { font-size: 14px; }`,
                solutionCss: `.card { width: 120px; background: gold; margin-bottom: 12px; }
.pic { display: block; width: 100%; height: 60px; background: steelblue; }

.button { width: 120px; height: 44px; padding: 0; font-size: 16px; display: flex; align-items: center; justify-content: center; gap: 8px; }
.icon { display: inline-block; width: 24px; height: 24px; background: tomato; }

.price { display: flex; gap: 6px; margin-top: 12px; align-items: baseline; }
.big { font-size: 40px; }
.small { font-size: 14px; }`,
                outputHeight: 210,
                checks: [
                  {
                    label: 'The card is 60px high',
                    test: ({ box }) => box('.card').height === 60,
                  },
                  {
                    label: 'The icon is in the middle of the height of the button',
                    test: ({ box }) => Math.abs((box('.icon').top + box('.icon').bottom) - (box('.button').top + box('.button').bottom)) < 1.5,
                  },
                  {
                    label: 'There are 8px between the icon and the text',
                    test: ({ box }) => Math.abs(box('.label').left - box('.icon').right - 8) < 0.5,
                  },
                  {
                    label: 'Both words stand on the same baseline',
                    test: ({ style }) => /baseline/.test(style('.price').alignItems),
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
      `### Text in the middle that isn't

The browser centres the line box, and the letters aren't centred in it: fonts keep room for accents above and tails below. A word in capitals on a button therefore often looks 1px or 2px too high.

\`text-box: trim-both cap alphabetic\` cuts the line box down to the capitals and the baseline, so the padding is exactly what you wrote. Chrome and Safari have it. Elsewhere nothing happens, and that is fine.

### Why line heights have no unit

\`line-height: 1.5\` is inherited as a number, and every element works out its own height. \`1.5em\` or \`150%\` is worked out once, and a large heading inherits the small result.

### While a font is loading

\`font-display: swap\` shows a fallback font first and changes it later, so the text may jump. \`size-adjust\` and \`ascent-override\` in \`@font-face\` make the fallback the same size as the real font, and the jump disappears.`,
    ],
    callouts: [],
    visualizations: [],
  },
  spiral: {
    futureLinks: [
      'Next: pages that also work from right to left.',
    ],
  },
  quiz: [
    {
      id: 'css-masterclass-advanced-001-typographic-geometry-font-metrics-line-boxes-vertical-alignment-quiz-1',
      type: 'choice',
      text: 'What does `font-size: 16px` set?',
      options: [
        'The frame in which the letters are drawn',
        'The height of a capital',
        'The height of the line',
        'The width of an m',
      ],
      answer: 'The frame in which the letters are drawn',
      hints: [
        'Do two fonts of 16px always look equally large?',
      ],
      explanation: 'How much of the frame a letter fills depends on the font.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-001-typographic-geometry-font-metrics-line-boxes-vertical-alignment-quiz-2',
      type: 'choice',
      text: '`font-size: 20px; line-height: 1.5`. How high is one line?',
      options: [
        '30px',
        '20px',
        '21.5px',
        '35px',
      ],
      answer: '30px',
      hints: [
        'The number multiplies the font size.',
      ],
      explanation: "20 × 1.5 = 30. What the letters don't need is shared above and below.",
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-001-typographic-geometry-font-metrics-line-boxes-vertical-alignment-quiz-3',
      type: 'choice',
      text: 'Why is there a gap under an inline picture?',
      options: [
        'The line keeps room for the tails of letters',
        'Pictures have a margin',
        'The picture is too small',
        'The card has padding',
      ],
      answer: 'The line keeps room for the tails of letters',
      hints: [
        'On what does the picture stand?',
      ],
      explanation: 'The picture stands on the baseline, and there is always some room below that.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-001-typographic-geometry-font-metrics-line-boxes-vertical-alignment-quiz-4',
      type: 'choice',
      text: 'Does `vertical-align: middle` centre a paragraph in a high `<div>`?',
      options: [
        'No: it works within a line of text',
        'Yes, always',
        'Yes, if the `div` has a height',
        'Only together with `text-align`',
      ],
      answer: 'No: it works within a line of text',
      hints: [
        'Is the paragraph an inline element?',
      ],
      explanation: 'For a box, use flex or grid.',
      reviewSection: 'intuition',
    },
  ],
  mentalModel: [
    'I know what a baseline and a line box are.',
    'I can remove the gap under a picture.',
    'I can line up an icon with its text.',
  ],
  checkpoints: [
    'read-intuition',
  ],
}
