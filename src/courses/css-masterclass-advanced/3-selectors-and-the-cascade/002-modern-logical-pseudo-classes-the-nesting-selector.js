export default {
  id: 'css-masterclass-advanced-002-modern-logical-pseudo-classes-the-nesting-selector',
  slug: 'modern-logical-pseudo-classes-the-nesting-selector',
  chapter: 3,
  order: 2,
  title: ':is(), :where(), :not(), :has() and nesting',
  subtitle: 'Selectors and The Cascade',
  tags: [':is', ':where', ':not', ':has', 'nesting'],
  hook: {
    question: 'How do you give a form a red border when one of its fields is wrong, with no JavaScript?',
    realWorldContext: 'For twenty-five years a selector could only look down and forward. `:has()` can look at what is inside an element, or after it, and decide about the element itself.',
    previewVisualizationId: 'JSNotebook',
  },
  intuition: {
    prose: [
      `### Four functions that take selectors

| You write | It matches |
|---|---|
| \`:is(h1, h2, h3) a\` | a link in any of the three |
| \`:where(h1, h2, h3) a\` | the same, but it adds nothing to the strength of the selector |
| \`li:not(.active)\` | every \`li\` without that class |
| \`form:has(:invalid)\` | a form that **contains** an invalid field |

\`:is()\` and \`:where()\` save you from writing \`h1 a, h2 a, h3 a\`. They differ only in specificity, the topic of the next lesson: \`:is()\` counts as its strongest argument, and \`:where()\` as zero. So \`:where()\` suits defaults that should be easy to override.`,
      `### \`:has()\` looks the other way

In \`form:has(:invalid)\`, the form gets the style. The part in the brackets is only a condition. It may begin with a combinator:

- \`h2:has(+ p)\`: a heading with a paragraph right after it.
- \`.card:has(> img)\`: a card with a picture as a direct child.
- \`body:has(dialog[open])\`: the whole page, while a dialog is open.

That is also how you reach **the element before**, which no combinator can.`,
      `### Nesting

A rule may stand inside another rule. \`&\` stands for the selector outside.

\`\`\`css
.card {
  padding: 16px;

  & h2 { margin: 0; }          /* .card h2 */
  &:hover { background: #eee; } /* .card:hover */
  .dark & { color: white; }     /* .dark .card */
}
\`\`\`

Mind the space. \`&:hover\` is the card under the mouse. \`& :hover\` is anything inside the card under the mouse.`,
    ],
    callouts: [
      {
        type: 'misconception',
        title: 'Nesting is not Sass',
        body: "In Sass, `&__title` inside `.card` makes `.card__title`. In plain CSS that doesn't work: `&` stands for an element, not for a piece of text.",
      },
    ],
    visualizations: [
      {
        id: 'JSNotebook',
        title: 'Try it: :is(), :where(), :not(), :has() and nesting',
        props: {
          lesson: {
            title: ':is(), :where(), :not(), :has() and nesting',
            subtitle: 'Decide what each page will show, then run it. Solve the challenge at the end.',
            cells: [
              {
                id: 1,
                type: 'js',
                plainPage: true,
                instruction: `### A parent that reacts

**Predict first:** run the cell and click the first box, then again. Which element changes, and which one did you click?`,
                explanation: 'You click the **input**, and the **label around it** changes. `.row:has(:checked)` matches a row that contains a ticked box. The browser keeps watching, so no script is needed.',
                html: `<label class="row">
  <input type="checkbox"> Send me the news
</label>
<label class="row">
  <input type="checkbox" checked> Keep me signed in
</label>`,
                css: `.row { display: block; width: 220px; padding: 10px; margin: 6px; border: 2px solid lightgray; }

.row:has(:checked) { border-color: seagreen; background: honeydew; }`,
                outputHeight: 130,
              },
              {
                id: 'challenge',
                type: 'challenge',
                plainPage: true,
                instruction: `### Cards that know what is in them

Write three rules.

1. A card **with a picture** has no padding. The others keep theirs.
2. Every card that is **not** \`.sold\` has a \`seagreen\` border.
3. A heading with a paragraph **right after** it has a margin of 4px below. Other headings keep theirs.`,
                html: `<div class="card" id="one"><img alt="" width="60" height="40"><h3>Lamp</h3></div>
<div class="card" id="two"><h3>Chair</h3><p>Made of oak.</p></div>
<div class="card sold" id="three"><h3>Table</h3></div>`,
                css: `.card { float: left; width: 110px; padding: 10px; margin: 6px; border: 2px solid lightgray; }
img { background: lightblue; display: block; }
h3 { margin: 0 0 20px; }
p { margin: 0; }
`,
                solutionCss: `.card { float: left; width: 110px; padding: 10px; margin: 6px; border: 2px solid lightgray; }
img { background: lightblue; display: block; }
h3 { margin: 0 0 20px; }
p { margin: 0; }

.card:has(img) { padding: 0; }
.card:not(.sold) { border-color: seagreen; }
h3:has(+ p) { margin-bottom: 4px; }`,
                outputHeight: 160,
                checks: [
                  {
                    label: 'Only the card with the picture has no padding',
                    test: ({ style }) => style('#one').paddingTop === '0px' && style('#two').paddingTop === '10px' && style('#three').paddingTop === '10px',
                  },
                  {
                    label: "The two cards that aren't sold have a green border",
                    test: ({ style }) => style('#one').borderTopColor === 'rgb(46, 139, 87)' && style('#two').borderTopColor === 'rgb(46, 139, 87)' && style('#three').borderTopColor === 'rgb(211, 211, 211)',
                  },
                  {
                    label: 'Only the heading with a paragraph after it has a margin of 4px',
                    test: ({ style }) => style('#two h3').marginBottom === '4px' && style('#one h3').marginBottom === '20px' && style('#three h3').marginBottom === '20px',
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
      `### One bad selector in a list

A selector that a browser can't read spoils the whole list: \`h1, h2:future { … }\` is skipped completely. \`:is()\` and \`:where()\` are **forgiving**: \`:is(h1, h2:future)\` drops only the unknown part. \`:not()\` and \`:has()\` are not forgiving.

### Why \`:has()\` took so long

A browser normally restyles downwards: a class changes on an element, and its descendants are checked. With \`:has()\`, a change deep in the page can affect an element far above it. Browsers had to learn to find those elements without checking everything. Since December 2023 all the large ones can.

Keep the part before \`:has()\` narrow all the same. \`.form:has(:invalid)\` gives the browser much less to watch than \`*:has(:invalid)\`.`,
    ],
    callouts: [],
    visualizations: [],
  },
  spiral: {
    futureLinks: [
      'Next: which rule wins when several match.',
    ],
  },
  quiz: [
    {
      id: 'css-masterclass-advanced-002-modern-logical-pseudo-classes-the-nesting-selector-quiz-1',
      type: 'choice',
      text: 'Which element gets the style in `ul:has(li.new)`?',
      options: [
        'The `ul`',
        'The `li.new`',
        'Both',
        'Every `li` in the list',
      ],
      answer: 'The `ul`',
      hints: [
        'Read it aloud: a `ul` that has …',
      ],
      explanation: 'What is inside `:has()` is only the condition.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-002-modern-logical-pseudo-classes-the-nesting-selector-quiz-2',
      type: 'choice',
      text: 'What is the difference between `:is()` and `:where()`?',
      options: [
        '`:where()` adds no specificity',
        '`:where()` matches fewer elements',
        '`:is()` takes only one selector',
        '`:where()` looks at parents',
      ],
      answer: '`:where()` adds no specificity',
      hints: [
        'They match the same. So what is left?',
      ],
      explanation: 'They match exactly the same elements. Only the strength differs.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-002-modern-logical-pseudo-classes-the-nesting-selector-quiz-3',
      type: 'choice',
      text: 'Inside `.card`, what does `& :hover` match?',
      options: [
        'Anything inside the card that is under the mouse',
        'The card under the mouse',
        'Nothing: it is an error',
        'Every card',
      ],
      answer: 'Anything inside the card that is under the mouse',
      hints: [
        'What does a space mean in a selector?',
      ],
      explanation: 'The space means "inside". For the card itself, write `&:hover`.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-002-modern-logical-pseudo-classes-the-nesting-selector-quiz-4',
      type: 'choice',
      text: 'How do you select the label directly **before** an input?',
      options: [
        '`label:has(+ input)`',
        '`input - label`',
        '`input + label`',
        '`label ~ input`',
      ],
      answer: '`label:has(+ input)`',
      hints: [
        'Which of the two should get the style? Start with that one.',
      ],
      explanation: 'No combinator looks back, so ask the label what comes after it.',
      reviewSection: 'intuition',
    },
  ],
  mentalModel: [
    'I can style an element by what is in it.',
    'I choose `:where()` for rules that should be easy to override.',
    'I can read and write nested rules.',
  ],
  checkpoints: [
    'read-intuition',
  ],
}
