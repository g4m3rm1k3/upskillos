export default {
  id: 'css-masterclass-advanced-001-generated-content-pseudo-elements-counters-attr-binding',
  slug: 'generated-content-pseudo-elements-counters-attr-binding',
  chapter: 10,
  order: 1,
  title: 'Pseudo-elements, counters and attr()',
  subtitle: 'Generated Content Replaced Elements and Visual Effects',
  tags: ['::before', '::after', 'content', 'counters', 'attr'],
  hook: {
    question: 'How do you number the chapters and sections of a long page as 1.1, 1.2, 2.1, so that the numbers stay right when someone moves a section?',
    realWorldContext: 'Some things on a page are decoration or can be worked out: a quotation mark, a number, a small arrow. CSS can make them, and the HTML stays clean.',
    previewVisualizationId: 'JSNotebook',
  },
  intuition: {
    prose: [
      `### Two extra children

\`::before\` and \`::after\` make a box that isn't in the HTML: the first and the last child of the element. It appears only if it has a \`content\`, even an empty one:

\`\`\`css
.new::after { content: " new"; color: tomato; }
.line::before { content: ""; display: block; height: 4px; background: gold; }
\`\`\`

It is an inline box at first, so for a width and a height it needs another \`display\` or a \`position\`.

Elements without content of their own, such as \`<img>\`, \`<input>\` and \`<br>\`, have none.`,
      `### What \`content\` accepts

- text in quotation marks;
- \`attr(data-unit)\`: the value of an attribute of the element, as text;
- \`counter(name)\`: a number;
- \`url(…)\`: a picture;
- several of them in a row: \`content: "Chapter " counter(chapter) ": "\`.`,
      `### Counters

A counter takes three steps:

\`\`\`css
body    { counter-reset: chapter; }              /* start at 0 */
h2      { counter-increment: chapter; }          /* one more */
h2::before { content: counter(chapter) ". "; }   /* show it */
\`\`\`

For the sections, reset the second counter **at every chapter**: \`h2 { counter-reset: section }\`.

For nested lists there is \`counters(item, ".")\`, with an s. It joins the counters of all levels: 2.1.3.`,
    ],
    callouts: [
      {
        type: 'warning',
        title: 'Only for what can be missing',
        body: 'Text from `content` can\'t be selected or found with *Find in page*, and translation tools often skip it. Screen readers do read it, so an arrow may be announced as "black right-pointing triangle". Give decoration an empty alternative: `content: "▶" / ""`. And never put anything there that a reader needs.',
      },
    ],
    visualizations: [
      {
        id: 'JSNotebook',
        title: 'Try it: Pseudo-elements, counters and attr()',
        props: {
          lesson: {
            title: 'Pseudo-elements, counters and attr()',
            subtitle: 'Decide what each page will show, then run it. Solve the challenge at the end.',
            cells: [
              {
                id: 1,
                type: 'js',
                plainPage: true,
                instruction: `### Where is the counter reset?

**Predict first:** which numbers appear in front of the five headings?`,
                explanation: '**1** Birds, **1.1** Robin, **1.2** Wren, **2** Fish, **2.1** Trout. Every `h3` sets the counter `section` back to 0. Without that line, Trout would be 2.3.',
                html: `<h3>Birds</h3>
<h4>Robin</h4>
<h4>Wren</h4>
<h3>Fish</h3>
<h4>Trout</h4>`,
                css: `body { counter-reset: chapter; }
h3 { counter-increment: chapter; counter-reset: section; }
h4 { counter-increment: section; }

h3::before { content: counter(chapter) " "; }
h4::before { content: counter(chapter) "." counter(section) " "; }
h3, h4 { margin: 4px 0; }`,
                outputHeight: 180,
              },
              {
                id: 'challenge',
                type: 'challenge',
                plainPage: true,
                instruction: `### Numbers and a tooltip

1. Put "Step 1: ", "Step 2: " and so on in front of the steps, with a counter.
2. The tag shows the value of its \`data-count\` **after** the text, such as "Inbox 12", using \`attr()\`.
3. Give the tag a small \`gold\` square of 10px by 10px in front of it, made with \`::before\`.`,
                html: `<div class="steps">
  <p class="step">Open the box</p>
  <p class="step">Read the sheet</p>
  <p class="step">Switch it on</p>
</div>
<span class="tag" data-count="12">Inbox</span>`,
                css: `.step { margin: 4px 0; }
.tag { background: lightblue; padding: 6px; }
`,
                solutionCss: `.step { margin: 4px 0; }
.tag { background: lightblue; padding: 6px; }

.steps { counter-reset: step; }
.step { counter-increment: step; }
.step::before { content: "Step " counter(step) ": "; }

.tag::before { content: ""; display: inline-block; width: 10px; height: 10px; background: gold; }
.tag::after { content: " " attr(data-count); }`,
                outputHeight: 150,
                checks: [
                  {
                    label: 'Every step shows a counter, with the word "Step"',
                    test: ({ style }) => /Step/.test(style('.step', '::before').content) && /counter\(/.test(style('.step', '::before').content),
                  },
                  {
                    label: 'The counter goes up by one at each step',
                    test: ({ style }) => style('.step').counterIncrement !== 'none' || style('.step', '::before').counterIncrement !== 'none',
                  },
                  {
                    label: 'The tag shows the number from its attribute',
                    test: ({ $, style }) => { const read = () => style('.tag', '::after').content; const before = read(); $('.tag').dataset.count = '99'; const after = read(); $('.tag').dataset.count = '12'; return /12|attr\(/.test(before) && (after !== before || /attr\(/.test(before)) },
                  },
                  {
                    label: 'There is a gold square of 10px in front of it',
                    test: ({ style }) => { const square = style('.tag', '::before'); return square.width === '10px' && square.height === '10px' && square.backgroundColor === 'rgb(255, 215, 0)' },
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
      `### Other pseudo-elements

- \`::marker\`: the bullet or number of a list item. You can change its colour, font and \`content\`, but not its place.
- \`::placeholder\`: the hint in an empty field.
- \`::selection\`: text that is selected. Only a few properties work, such as the colours.
- \`::first-letter\` and \`::first-line\`: for the look of a printed book.
- \`::backdrop\`: the area behind an open dialog.

### One colon or two?

\`:hover\`, with one colon, is a **pseudo-class**: the element in a certain state. \`::before\`, with two, is a **pseudo-element**: a part of it. The old \`:before\` with one colon still works, but there is no reason to write it.

### A larger area to click

A \`::after\` belongs to its element, so a click on it counts as a click on the element. \`.icon::after { content: ""; position: absolute; inset: -10px }\` makes a small button 10px larger on every side for the finger, while the picture stays as it was.`,
    ],
    callouts: [],
    visualizations: [],
  },
  spiral: {
    futureLinks: [
      'Next: pictures and videos, whose size comes from outside.',
    ],
  },
  quiz: [
    {
      id: 'css-masterclass-advanced-001-generated-content-pseudo-elements-counters-attr-binding-quiz-1',
      type: 'choice',
      text: '`.a::before { width: 20px; background: red }` shows nothing. What is missing?',
      options: [
        '`content`',
        '`z-index`',
        '`display: none`',
        'An extra element in the HTML',
      ],
      answer: '`content`',
      hints: [
        'What does every `::before` need in order to exist?',
      ],
      explanation: "Without `content` the pseudo-element isn't made at all. An empty one is enough.",
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-001-generated-content-pseudo-elements-counters-attr-binding-quiz-2',
      type: 'choice',
      text: "Which element can't have a `::after`?",
      options: [
        '`<img>`',
        '`<p>`',
        '`<button>`',
        '`<a>`',
      ],
      answer: '`<img>`',
      hints: [
        'Which of these has no inside?',
      ],
      explanation: 'It has no content of its own in which a child could stand.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-001-generated-content-pseudo-elements-counters-attr-binding-quiz-3',
      type: 'choice',
      text: 'Where do you reset the counter for the sections?',
      options: [
        'On each chapter heading',
        'On `body` only',
        'On each section heading',
        'Nowhere: it resets itself',
      ],
      answer: 'On each chapter heading',
      hints: [
        'When should the numbers begin again?',
      ],
      explanation: 'In every chapter the sections should begin at 1 again.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-001-generated-content-pseudo-elements-counters-attr-binding-quiz-4',
      type: 'choice',
      text: 'Why does an important warning not belong in `content`?',
      options: [
        'Not everyone and not every tool gets to it',
        'It can only be 10 characters long',
        "It can't have a colour",
        'It slows down the page',
      ],
      answer: 'Not everyone and not every tool gets to it',
      hints: [
        "What if the stylesheet doesn't load?",
      ],
      explanation: "It can't be copied or searched for, and it is gone when the CSS doesn't load.",
      reviewSection: 'intuition',
    },
  ],
  mentalModel: [
    'I can add decoration without touching the HTML.',
    'I can number things with counters.',
    "I know what doesn't belong in `content`.",
  ],
  checkpoints: [
    'read-intuition',
  ],
}
