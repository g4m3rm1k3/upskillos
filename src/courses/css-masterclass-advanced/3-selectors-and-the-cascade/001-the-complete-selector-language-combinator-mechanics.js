export default {
  id: 'css-masterclass-advanced-001-the-complete-selector-language-combinator-mechanics',
  slug: 'the-complete-selector-language-combinator-mechanics',
  chapter: 3,
  order: 1,
  title: 'Selectors and combinators',
  subtitle: 'Selectors and The Cascade',
  tags: ['selectors', 'combinators', 'attribute selectors', 'nth-child'],
  hook: {
    question: 'You want a line between the items of a menu, but not before the first one. How do you say "every item that comes after another" without adding a class?',
    realWorldContext: 'A selector is a question you put to every element: is this you? The more exactly you can ask, the fewer classes you need in the HTML.',
    previewVisualizationId: 'JSNotebook',
  },
  intuition: {
    prose: [
      `### Simple selectors

| You write | It matches |
|---|---|
| \`p\` | every \`<p>\` |
| \`.card\` | every element with the class \`card\` |
| \`#top\` | the element with the id \`top\` |
| \`[disabled]\` | every element that has this attribute |
| \`[href^="https"]\` | the value **starts** with \`https\` |
| \`[href$=".pdf"]\` | the value **ends** with \`.pdf\` |
| \`[class*="col-"]\` | the value **contains** \`col-\` |

Written without a space, they must all be true of the same element: \`a.button[disabled]\`.`,
      `### Combinators: how two elements stand to each other

| You write | It means |
|---|---|
| \`.card p\` | a \`p\` anywhere inside a \`.card\` |
| \`.card > p\` | a \`p\` that is a direct child of a \`.card\` |
| \`h2 + p\` | the \`p\` right after an \`h2\`, with the same parent |
| \`h2 ~ p\` | every \`p\` after an \`h2\`, with the same parent |

The last part is always the one that gets the style. And \`+\` and \`~\` only look **forward**: there is no combinator for "the element before".`,
      `### Counting with \`:nth-child()\`

\`:nth-child(2n + 1)\` takes the children 1, 3, 5 …: put 0, 1, 2 … in the place of *n*. Useful ones:

- \`:nth-child(odd)\` and \`:nth-child(even)\`: every other row.
- \`:nth-child(n + 4)\`: from the fourth on.
- \`:nth-child(-n + 3)\`: the first three.

\`p:nth-child(2)\` doesn't mean "the second p". It means "the second child, if that is a p". For the second p, write \`p:nth-of-type(2)\`.`,
    ],
    callouts: [
      {
        type: 'strategy',
        title: 'A line between, not around',
        body: '`.item + .item { border-top: 1px solid }` draws a line above every item that has an item before it. The first one has none, so it gets no line, and it keeps working when items come and go.',
      },
    ],
    visualizations: [
      {
        id: 'JSNotebook',
        title: 'Try it: Selectors and combinators',
        props: {
          lesson: {
            title: 'Selectors and combinators',
            subtitle: 'Decide what each page will show, then run it. Solve the challenge at the end.',
            cells: [
              {
                id: 1,
                type: 'js',
                plainPage: true,
                instruction: `### The second child or the second p?

**Predict first:** which text turns red, and which gets a yellow background?`,
                explanation: 'The **first paragraph is red**: the heading is child number 1, so this paragraph is child number 2. The **second paragraph is yellow**: `nth-of-type` counts only the elements with the same name.',
                html: `<article>
  <h3>Heading</h3>
  <p>First paragraph</p>
  <p>Second paragraph</p>
</article>`,
                css: `p:nth-child(2) { color: red; }
p:nth-of-type(2) { background: yellow; }`,
                outputHeight: 180,
              },
              {
                id: 'challenge',
                type: 'challenge',
                plainPage: true,
                instruction: `### No new classes

Style this list with selectors alone. The HTML has to stay as it is.

1. A grey line of 1px above each item **except the first**.
2. A \`lightyellow\` background for the first **two** items.
3. The colour \`crimson\` for links to a **PDF**.`,
                html: `<ul class="files">
  <li><a href="notes.html">Notes</a></li>
  <li><a href="plan.pdf">Plan</a></li>
  <li><a href="pdf-help.html">Help with PDFs</a></li>
  <li><a href="report.pdf">Report</a></li>
</ul>`,
                css: `.files { list-style: none; padding: 0; width: 200px; }
.files li { padding: 6px; }
`,
                solutionCss: `.files { list-style: none; padding: 0; width: 200px; }
.files li { padding: 6px; }

.files li + li { border-top: 1px solid gray; }
.files li:nth-child(-n + 2) { background: lightyellow; }
.files a[href$=".pdf"] { color: crimson; }`,
                outputHeight: 190,
                checks: [
                  {
                    label: 'Items 2, 3 and 4 have a line above, and item 1 has none',
                    test: () => [...document.querySelectorAll('.files li')].map((li) => getComputedStyle(li).borderTopWidth).join() === '0px,1px,1px,1px',
                  },
                  {
                    label: 'Only the first two items are yellow',
                    test: () => [...document.querySelectorAll('.files li')].map((li) => getComputedStyle(li).backgroundColor === 'rgb(255, 255, 224)').join() === 'true,true,false,false',
                  },
                  {
                    label: 'Only the two PDF links are crimson',
                    test: () => [...document.querySelectorAll('.files a')].map((a) => getComputedStyle(a).color === 'rgb(220, 20, 60)').join() === 'false,true,false,true',
                  },
                  {
                    label: 'The items have no classes or styles of their own',
                    test: () => document.querySelectorAll('.files [class], .files [style]').length === 0,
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
      `### Read from right to left

To decide whether \`.card p\` matches an element, the browser starts at the right: is this a \`p\`? Only then does it go up through the parents and look for a \`.card\`. Most elements fail the first question, which costs almost nothing.

That is why \`.card *\` is more work than \`.card p\`: the first question lets everything through. On an ordinary page you won't notice. Choose selectors for how well they read.

### Counting among some

\`:nth-child(2 of .active)\` is newer. It counts only the children that match \`.active\`, and takes the second. Use it for striped tables in which some rows are hidden.`,
    ],
    callouts: [],
    visualizations: [],
  },
  spiral: {
    futureLinks: [
      'Next: selectors that ask about other selectors.',
    ],
  },
  quiz: [
    {
      id: 'css-masterclass-advanced-001-the-complete-selector-language-combinator-mechanics-quiz-1',
      type: 'choice',
      text: 'Which selector takes only the direct children?',
      options: [
        '`.menu > li`',
        '`.menu li`',
        '`.menu + li`',
        '`.menu ~ li`',
      ],
      answer: '`.menu > li`',
      hints: [
        'Which sign points to the next level only?',
      ],
      explanation: 'With a space, the `li` may be at any depth, so the items of a submenu match too.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-001-the-complete-selector-language-combinator-mechanics-quiz-2',
      type: 'choice',
      text: 'Which items does `:nth-child(n + 3)` take?',
      options: [
        'The third and every one after it',
        'Only the third',
        'The first three',
        'Every third one',
      ],
      answer: 'The third and every one after it',
      hints: [
        'Put 0, 1 and 2 in the place of n.',
      ],
      explanation: 'For n = 0, 1, 2 … you get 3, 4, 5 …',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-001-the-complete-selector-language-combinator-mechanics-quiz-3',
      type: 'choice',
      text: 'What does `h2 + p` match?',
      options: [
        'The `p` directly after an `h2`',
        'Every `p` after an `h2`',
        'A `p` inside an `h2`',
        'The `h2` and the `p`',
      ],
      answer: 'The `p` directly after an `h2`',
      hints: [
        'Which of the two elements gets the style?',
      ],
      explanation: 'The style goes to the last part. `~` would take every later one.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-001-the-complete-selector-language-combinator-mechanics-quiz-4',
      type: 'choice',
      text: 'Which selector finds links that start with https?',
      options: [
        '`a[href^="https"]`',
        '`a[href$="https"]`',
        '`a.https`',
        '`a:https`',
      ],
      answer: '`a[href^="https"]`',
      hints: [
        'Which sign stands for the start?',
      ],
      explanation: '`^` means "starts with", and `$` means "ends with".',
      reviewSection: 'intuition',
    },
  ],
  mentalModel: [
    'I can use the four combinators.',
    'I can pick items with `:nth-child()`.',
    'I can select by an attribute instead of adding a class.',
  ],
  checkpoints: [
    'read-intuition',
  ],
}
