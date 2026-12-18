export default {
  id: 'css-masterclass-advanced-002-internationalization-writing-modes-logical-properties-bidi-text',
  slug: 'internationalization-writing-modes-logical-properties-bidi-text',
  chapter: 9,
  order: 2,
  title: 'Writing modes, logical properties and text in two directions',
  subtitle: 'Typography Writing Modes and Internationalization',
  tags: ['internationalization', 'logical properties', 'rtl', 'writing-mode', 'bidi'],
  hook: {
    question: 'Your page gets an Arabic version, which reads from right to left. Do you need a second stylesheet?',
    realWorldContext: 'English runs from left to right, Arabic and Hebrew from right to left, and Japanese can run from top to bottom. If your CSS says "start" instead of "left", one stylesheet works for all of them.',
    previewVisualizationId: 'JSNotebook',
  },
  intuition: {
    prose: [
      `### Two directions with names of their own

- The **inline** direction is the one in which a line of text runs.
- The **block** direction is the one in which the lines follow each other.

In English, inline is from left to right and block from top to bottom. Each has a **start** and an **end**.`,
      `### Physical and logical

| Physical | Logical |
|---|---|
| \`margin-left\` | \`margin-inline-start\` |
| \`padding-top\` and \`padding-bottom\` | \`padding-block\` |
| \`width\` | \`inline-size\` |
| \`height\` | \`block-size\` |
| \`left: 0\` | \`inset-inline-start: 0\` |
| \`text-align: left\` | \`text-align: start\` |
| \`border-top-left-radius\` | \`border-start-start-radius\` |

Flex and grid are logical already: \`justify-content: start\` is the side where the text begins.`,
      `### Turning it round

The direction is part of the content, so it goes into the HTML: \`<html lang="ar" dir="rtl">\`. The browser then aligns the text, puts list markers and scroll bars on the other side, and lays out flex and grid from right to left.

\`writing-mode: vertical-rl\` makes lines run from top to bottom and follow each other from right to left. Now \`inline-size\` is a height.`,
      `### A name in another direction

If an Arabic user name stands in an English sentence, the characters after it can end up in the wrong place: \`(3 reviews)\` may appear in front. The browser sorts characters by their direction, and numbers and brackets go along with their neighbours.

\`<bdi>\` isolates the name: what is in it has no influence on the text around it. Use it wherever you print text that someone else has written.`,
    ],
    callouts: [
      {
        type: 'strategy',
        title: 'What should not be turned round',
        body: 'Arrows for "back" and "next" should. A play button, a logo, a phone number and the picture of a clock should not. When you do need to flip an icon: `[dir="rtl"] .arrow { scale: -1 1 }`.',
      },
    ],
    visualizations: [
      {
        id: 'JSNotebook',
        title: 'Try it: Writing modes, logical properties and text in two directions',
        props: {
          lesson: {
            title: 'Writing modes, logical properties and text in two directions',
            subtitle: 'Decide what each page will show, then run it. Solve the challenge at the end.',
            cells: [
              {
                id: 1,
                type: 'js',
                plainPage: true,
                instruction: `### The same CSS, twice

**Predict first:** both notes get the same rules, and only \`dir\` differs. On which side does each rule land in the second one?`,
                explanation: `In the first, \`left\` and \`inline-start\` are the same side, so the later rule wins: one **blue** line on the left.

In the second, the line starts on the right: **blue** on the right, and the **red** one stays on the left, because \`left\` is always left. That forgotten red line is what a page looks like when part of its CSS is physical.`,
                html: `<p class="note" dir="ltr"><b>Note</b> Physical or logical?</p>
<p class="note" dir="rtl"><b>Note</b> Physical or logical?</p>`,
                css: `.note {
  width: 260px;
  padding: 8px;
  background: whitesmoke;
  border-left: 6px solid tomato;
  border-inline-start: 6px solid steelblue;
}
b { margin-inline-end: 20px; }`,
                outputHeight: 130,
              },
              {
                id: 'challenge',
                type: 'challenge',
                plainPage: true,
                instruction: `### One stylesheet for both

Replace the physical properties with logical ones, so that the second card is the mirror image of the first. Keep all the sizes.`,
                html: `<div class="card" id="en" dir="ltr"><span class="dot"></span><p class="text">Message</p></div>
<div class="card" id="ar" dir="rtl"><span class="dot"></span><p class="text">رسالة</p></div>`,
                css: `.card {
  position: relative;
  width: 220px;
  margin-bottom: 12px;
  padding-left: 40px;
  border-left: 4px solid steelblue;
  background: whitesmoke;
}

.dot {
  position: absolute;
  top: 10px;
  left: 10px;
  width: 16px;
  height: 16px;
  background: gold;
}

.text { margin: 0; padding: 8px 0; text-align: left; }`,
                solutionCss: `.card {
  position: relative;
  width: 220px;
  margin-bottom: 12px;
  padding-inline-start: 40px;
  border-inline-start: 4px solid steelblue;
  background: whitesmoke;
}

.dot {
  position: absolute;
  top: 10px;
  inset-inline-start: 10px;
  width: 16px;
  height: 16px;
  background: gold;
}

.text { margin: 0; padding: 8px 0; text-align: start; }`,
                outputHeight: 130,
                checks: [
                  {
                    label: 'The English card looks as before',
                    test: ({ style }) => style('#en').paddingLeft === '40px' && style('#en').borderLeftWidth === '4px' && style('#en .dot').left === '10px',
                  },
                  {
                    label: 'In the Arabic card, the line and the room are on the right',
                    test: ({ style }) => style('#ar').paddingRight === '40px' && style('#ar').paddingLeft === '0px' && style('#ar').borderRightWidth === '4px' && style('#ar').borderLeftWidth === '0px',
                  },
                  {
                    label: 'The dot is 10px from the line, on the right',
                    test: ({ box }) => box('#ar').right - box('#ar .dot').right === 14,
                  },
                  {
                    label: 'The text begins on the side where its language begins',
                    test: ({ style }) => ['start', 'right'].includes(style('#ar .text').textAlign) && ['start', 'left'].includes(style('#en .text').textAlign),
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
      `### Not everything has a logical name yet

\`transform\`, \`background-position\`, \`box-shadow\` and the directions of gradients are physical. If one of them should turn round, write a rule for \`:dir(rtl)\`. This selector knows the direction that is in force, even when it comes from an ancestor or from \`dir="auto"\`.

### The language matters too

\`lang\` isn't there for search engines only. It chooses the hyphenation rules (\`hyphens: auto\` does nothing without it), the quotation marks of \`<q>\`, the voice of a screen reader, and the shapes of characters that differ between Chinese and Japanese. Mark a quotation in another language with a \`lang\` of its own.

### Room for longer words

German and Finnish texts are often a third longer than English ones. A button with a fixed width that fits "Save" won't fit "Speichern". Let the content decide the width, and use \`padding-inline\`.`,
    ],
    callouts: [],
    visualizations: [],
  },
  spiral: {
    futureLinks: [
      "Next: content that isn't in the HTML.",
    ],
  },
  quiz: [
    {
      id: 'css-masterclass-advanced-002-internationalization-writing-modes-logical-properties-bidi-text-quiz-1',
      type: 'choice',
      text: 'What is `margin-inline-start` on an Arabic page (`dir="rtl"`)?',
      options: [
        'The margin on the right',
        'The margin on the left',
        'The margin at the top',
        'Both side margins',
      ],
      answer: 'The margin on the right',
      hints: [
        'On which side does a line begin there?',
      ],
      explanation: 'A line in Arabic begins on the right.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-002-internationalization-writing-modes-logical-properties-bidi-text-quiz-2',
      type: 'choice',
      text: 'Where do you set the direction of a page?',
      options: [
        'With `dir` in the HTML',
        'With `direction` on every element',
        'In a second stylesheet',
        'With `float: right`',
      ],
      answer: 'With `dir` in the HTML',
      hints: [
        'Is it a matter of style or of content?',
      ],
      explanation: "It belongs to the content. So it also holds where the CSS doesn't load.",
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-002-internationalization-writing-modes-logical-properties-bidi-text-quiz-3',
      type: 'choice',
      text: 'What is `inline-size` in a vertical writing mode?',
      options: [
        'The height',
        'The width',
        'The font size',
        'The number of lines',
      ],
      answer: 'The height',
      hints: [
        'Which way does a line run there?',
      ],
      explanation: 'The text runs from top to bottom, so that is the inline direction.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-002-internationalization-writing-modes-logical-properties-bidi-text-quiz-4',
      type: 'choice',
      text: 'When do you need `<bdi>`?',
      options: [
        'Around names and texts written by users',
        'Around every paragraph',
        'Around pictures',
        'Only on Arabic pages',
      ],
      answer: 'Around names and texts written by users',
      hints: [
        'Whose text can have any direction?',
      ],
      explanation: "You don't know their direction, and they must not disturb the order around them.",
      reviewSection: 'intuition',
    },
  ],
  mentalModel: [
    'I can say what inline and block mean.',
    'I write logical properties for spacing and sides.',
    "I can keep a user's name from mixing up a sentence.",
  ],
  checkpoints: [
    'read-intuition',
  ],
}
