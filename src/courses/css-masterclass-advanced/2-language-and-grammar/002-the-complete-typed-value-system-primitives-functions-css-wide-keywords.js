export default {
  id: 'css-masterclass-advanced-002-the-complete-typed-value-system-primitives-functions-css-wide-keywords',
  slug: 'the-complete-typed-value-system-primitives-functions-css-wide-keywords',
  chapter: 2,
  order: 2,
  title: 'Values, units and the words every property accepts',
  subtitle: 'Language and Grammar',
  tags: ['values', 'calc', 'inherit', 'initial', 'unset', 'revert'],
  hook: {
    question: 'You write `color: unset` on a link, and `display: unset` on a `div`. What do you get?',
    realWorldContext: 'Five words work on every CSS property, and each answers the same question in another way: where should this value come from, if not from me?',
    previewVisualizationId: 'JSNotebook',
  },
  intuition: {
    prose: [
      `### Every value has a type

\`16px\` is a length, \`50%\` a percentage, \`0.3s\` a time, \`45deg\` an angle and \`1.5\` a number. A property accepts only the types in its syntax, and CSS doesn't convert them for you. \`width: 100\` is a number, so it is not a width.

The number 0 is the exception: as a length it may stand without a unit. Not as a time, though. \`transition: opacity 0\` is an error, and \`0s\` is right.`,
      `### \`calc()\` checks the types too

\`calc()\` works out a value, and may mix units: \`calc(100% - 40px)\`. The rules are those of units in school:

- Add and subtract only the same kind: a length and a length.
- Multiply by a plain number: \`calc(2 * 1rem)\`.
- Divide by a plain number. (The newest browsers also allow a length divided by a length.)

Put **spaces around + and −**. Without them, \`100% -40px\` reads as two values.`,
      `### The five words

| Word | Where the value comes from |
|---|---|
| \`inherit\` | the parent, even for a property that isn't inherited |
| \`initial\` | the table in the specification |
| \`unset\` | \`inherit\` if the property is inherited, \`initial\` if not |
| \`revert\` | the browser's own stylesheet |
| \`revert-layer\` | the rule you would get without this cascade layer |

\`initial\` is the one that people misread. It does not mean "as the browser normally shows it". The initial value of \`display\` is \`inline\`, for every element. It is the browser's own stylesheet that makes a \`div\` a block.`,
    ],
    callouts: [
      {
        type: 'strategy',
        title: 'Which word do I want?',
        body: `- Make a link or a button take the colour of the text around it: \`color: inherit\`.
- Undo my own rules and get back the normal look of the element: \`revert\`.
- Wipe an element clean before styling it: \`all: unset\`. Then put back what you removed, such as the outline for keyboard users.`,
      },
    ],
    visualizations: [
      {
        id: 'JSNotebook',
        title: 'Try it: Values, units and the words every property accepts',
        props: {
          lesson: {
            title: 'Values, units and the words every property accepts',
            subtitle: 'Decide what each page will show, then run it. Solve the challenge at the end.',
            cells: [
              {
                id: 1,
                type: 'js',
                plainPage: true,
                instruction: `### Three ways to take it back

**Predict first:** each \`div\` below gets another word for \`display\`. Which ones still start on a new line?`,
                explanation: "Only **revert**. The initial value of `display` is `inline`. `display` is not inherited, so `unset` means `initial` here, and gives `inline` too. `revert` goes back to the browser's own stylesheet, which says `div { display: block }`.",
                html: `<div class="box a">initial</div>
<div class="box b">unset</div>
<div class="box c">revert</div>`,
                css: `.box { background: lightblue; margin: 4px; padding: 4px; }

.a { display: initial; }
.b { display: unset; }
.c { display: revert; }`,
                startCode: `for (const box of document.querySelectorAll(".box")) {
  console.log(box.textContent, "gives", getComputedStyle(box).display);
}`,
                outputHeight: 180,
              },
              {
                id: 'challenge',
                type: 'challenge',
                plainPage: true,
                instruction: `### A button that fits in

Make the button inside the sentence look like the text around it: the same colour, the same font size, and no background of its own. Take colour and size **from the parent**, so that they follow when the parent changes. Then make the bar 40px narrower than its room with \`calc()\`.`,
                html: `<p class="text">Read it, or <button class="plain">skip it</button> for now.</p>
<div class="room"><div class="bar">bar</div></div>`,
                css: `.text { color: darkgreen; font-size: 22px; }
.room { width: 300px; outline: 1px dashed gray; }

.plain {
  border: 0;
  padding: 0;
}

.bar {
  background: lightblue;
  width: 100%;
}`,
                solutionCss: `.text { color: darkgreen; font-size: 22px; }
.room { width: 300px; outline: 1px dashed gray; }

.plain {
  border: 0;
  padding: 0;
  color: inherit;
  font-size: inherit;
  background: none;
}

.bar {
  background: lightblue;
  width: calc(100% - 40px);
}`,
                outputHeight: 140,
                checks: [
                  {
                    label: 'The button has the colour of the text, also when the text changes colour',
                    test: ({ $, style }) => { const before = style('.plain').color === style('.text').color; $('.text').style.color = 'red'; const after = style('.plain').color === 'rgb(255, 0, 0)'; $('.text').style.color = ''; return before && after },
                  },
                  {
                    label: 'It has the size of the text',
                    test: ({ style }) => style('.plain').fontSize === '22px',
                  },
                  {
                    label: 'It has no background',
                    test: ({ style }) => style('.plain').backgroundColor === 'rgba(0, 0, 0, 0)',
                  },
                  {
                    label: 'The bar is 260px wide',
                    test: ({ box }) => box('.bar').width === 260,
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
      `### Why some properties inherit

Inheritance was chosen by usefulness. If you set the text colour of an article, its paragraphs should have it too, so \`color\`, the font properties, \`line-height\` and \`list-style\` inherit. If you give the article a border, you don't want one around every paragraph, so \`border\`, \`margin\`, \`padding\`, \`width\` and \`background\` don't.

What is inherited is the **computed** value. With \`line-height: 1.5em\` on a parent of 16px, a heading of 32px inside it inherits 24px, and its lines overlap. With the plain number \`1.5\`, the heading inherits the number and works out 48px for itself. That is why line heights are written without a unit.

### \`all\`

\`all\` stands for every property except \`direction\`, \`unicode-bidi\` and the custom properties. It accepts only the five words.`,
    ],
    callouts: [],
    visualizations: [],
  },
  spiral: {
    futureLinks: [
      'Next: the rules that start with @, and the stylesheet you never wrote.',
    ],
  },
  quiz: [
    {
      id: 'css-masterclass-advanced-002-the-complete-typed-value-system-primitives-functions-css-wide-keywords-quiz-1',
      type: 'choice',
      text: 'What is `color: unset` on a link?',
      options: [
        'The colour of its parent',
        'Blue',
        'Black',
        'See-through',
      ],
      answer: 'The colour of its parent',
      hints: [
        'Is `color` an inherited property?',
      ],
      explanation: '`color` is inherited, so `unset` means `inherit`.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-002-the-complete-typed-value-system-primitives-functions-css-wide-keywords-quiz-2',
      type: 'choice',
      text: 'Which word gives an `<h1>` its normal large, bold look back?',
      options: [
        '`revert`',
        '`initial`',
        '`unset`',
        '`inherit`',
      ],
      answer: '`revert`',
      hints: [
        'Who says that headings are bold?',
      ],
      explanation: "The look of an `<h1>` comes from the browser's own stylesheet. `initial` knows nothing about elements.",
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-002-the-complete-typed-value-system-primitives-functions-css-wide-keywords-quiz-3',
      type: 'choice',
      text: 'Why does `width: calc(100% -20px)` do nothing?',
      options: [
        'A space is missing after the minus',
        "Units can't be mixed",
        "`width` doesn't accept `calc()`",
        'It needs a semicolon inside',
      ],
      answer: 'A space is missing after the minus',
      hints: [
        'Read it as the browser does: is that a minus, or a negative number?',
      ],
      explanation: "Without it the browser reads the value `-20px` right after `100%`, and can't use the line.",
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-002-the-complete-typed-value-system-primitives-functions-css-wide-keywords-quiz-4',
      type: 'choice',
      text: 'Why write `line-height: 1.5` and not `1.5em`?',
      options: [
        'Each child works out its own line height',
        'It loads faster',
        '`em` is not allowed there',
        'It is larger',
      ],
      answer: 'Each child works out its own line height',
      hints: [
        'What exactly does a larger heading inherit in each case?',
      ],
      explanation: 'The number is inherited as a number. The length is worked out once, on the parent, and inherited as pixels.',
      reviewSection: 'intuition',
    },
  ],
  mentalModel: [
    'I can say what `inherit`, `initial`, `unset` and `revert` do.',
    'I can mix units with `calc()`.',
    'I know why a line height has no unit.',
  ],
  checkpoints: [
    'read-intuition',
  ],
}
