export default {
  id: 'css-masterclass-advanced-003-at-rule-processing-architectures-browser-default-normalization',
  slug: 'at-rule-processing-architectures-browser-default-normalization',
  chapter: 2,
  order: 3,
  title: "At-rules, and the browser's own stylesheet",
  subtitle: 'Language and Grammar',
  tags: ['at-rules', '@supports', '@media', '@layer', 'reset'],
  hook: {
    question: 'You write a page with no CSS at all. Why does it already have margins, blue links and large headings?',
    realWorldContext: 'Every browser brings a stylesheet of its own, and yours is added on top. At-rules are how you say when, and in which order, your rules count.',
    previewVisualizationId: 'JSNotebook',
  },
  intuition: {
    prose: [
      `### The stylesheet you never wrote

The browser's own stylesheet is called the **user-agent stylesheet**. It says, for example:

\`\`\`css
body { margin: 8px; }
h1 { font-size: 2em; margin: 0.67em 0; font-weight: bold; }
ul { padding-left: 40px; list-style: disc; }
\`\`\`

The browsers agree on most of it but not on all. So most projects start with a small **reset**: rules that bring every browser to the same starting point.`,
      `### At-rules

A rule that begins with \`@\` is an instruction to the browser rather than a style. There are three kinds:

| Kind | Examples | What it does |
|---|---|---|
| Must come first | \`@import\` | loads another stylesheet |
| Holds rules under a condition | \`@media\`, \`@supports\`, \`@container\` | its rules count only when the condition is true |
| Defines something | \`@font-face\`, \`@keyframes\`, \`@property\` | gives a font, an animation or a variable a name |

\`@layer\` is special: it doesn't ask whether rules count, but **in which order**.`,
      `### Asking what the browser can do

\`\`\`css
.gallery { display: flex; }

@supports (display: grid) {
  .gallery { display: grid; }
}
\`\`\`

Often you don't need it. A browser skips a declaration that it can't read, so two lines do the same job:

\`\`\`css
height: 100vh;   /* every browser */
height: 100dvh;  /* the newer ones use this instead */
\`\`\`

Use \`@supports\` when a whole group of rules makes sense only together.`,
      `### A reset in a layer

\`@layer reset, base, components;\` names three layers in order. A rule in a later layer beats every rule in an earlier one, **whatever their selectors**. Rules outside all layers beat them all. So a reset in the first layer can never get in the way.`,
    ],
    callouts: [
      {
        type: 'warning',
        title: '`@import` is slow',
        body: 'The browser finds an `@import` only when it has read the stylesheet that contains it, so the files load one after another. Use several `<link>` elements, or let your build tool join the files. And an `@import` that stands below other rules is skipped without a word.',
      },
    ],
    visualizations: [
      {
        id: 'JSNotebook',
        title: "Try it: At-rules, and the browser's own stylesheet",
        props: {
          lesson: {
            title: "At-rules, and the browser's own stylesheet",
            subtitle: 'Decide what each page will show, then run it. Solve the challenge at the end.',
            cells: [
              {
                id: 1,
                type: 'js',
                plainPage: true,
                instruction: `### Who wins, without a fight?

**Predict first:** the reset uses an id, which is a very strong selector. The component uses a class. What colour is the title?`,
                explanation: "**Green.** The first line fixes the order: `components` comes after `reset`, so it wins, and the browser never compares the selectors. The order in which the two blocks are written doesn't matter either.",
                html: '<h2 class="title" id="top">Title</h2>',
                css: `@layer reset, components;

@layer components {
  .title { color: seagreen; }
}

@layer reset {
  #top { color: crimson; margin: 0; }
}`,
                outputHeight: 180,
              },
              {
                id: 'challenge',
                type: 'challenge',
                plainPage: true,
                instruction: `### A small reset

The browser's own stylesheet gives this page a margin, bullets and a wide indent. Write the two missing rules **inside the \`reset\` layer**. Leave the last rule alone: it must still win for the menu.`,
                html: `<ul class="menu">
  <li>Home</li>
  <li>About</li>
</ul>
<ul class="plain">
  <li>An ordinary list</li>
</ul>`,
                css: `@layer reset {
  /* body: no margin */

  /* ul: no margin, no padding, no bullets */

}

.menu { padding: 12px; background: lightblue; }`,
                solutionCss: `@layer reset {
  /* body: no margin */
  body { margin: 0; }

  /* ul: no margin, no padding, no bullets */
  ul { margin: 0; padding: 0; list-style: none; }
}

.menu { padding: 12px; background: lightblue; }`,
                outputHeight: 140,
                checks: [
                  {
                    label: 'The page has no margin',
                    test: ({ style }) => style('body').marginTop === '0px',
                  },
                  {
                    label: 'The ordinary list has no indent and no bullets',
                    test: ({ style }) => style('.plain').paddingLeft === '0px' && style('.plain').listStyleType === 'none',
                  },
                  {
                    label: 'The menu keeps its own 12px of padding',
                    test: ({ style }) => style('.menu').paddingTop === '12px',
                  },
                  {
                    label: 'Both rules are in the layer',
                    test: () => { const layer = [...document.querySelector('#cell-css').sheet.cssRules].find((rule) => rule.name === 'reset'); const selectors = [...(layer?.cssRules ?? [])].map((rule) => rule.selectorText); return selectors.length > 1 && selectors.some((s) => s.includes('body')) && selectors.some((s) => s.includes('ul')) },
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
      `### What a careful reset contains

\`\`\`css
@layer reset {
  *, *::before, *::after { box-sizing: border-box; }
  body { margin: 0; line-height: 1.5; }
  img, svg, video { display: block; max-width: 100%; }
  button, input, select, textarea { font: inherit; }
}
\`\`\`

Each line has a reason. \`border-box\` makes widths add up. Images are inline by default, so a gap for the tails of letters such as *g* appears under them. Form controls don't inherit the font of the page.

Don't remove \`outline\` in a reset. It is how someone who uses the keyboard sees where they are.

### A list without bullets

Safari doesn't announce a list with \`list-style: none\` as a list to people who use a screen reader, unless it is inside \`<nav>\`. Where it matters that it is a list, add \`role="list"\` in the HTML.`,
    ],
    callouts: [],
    visualizations: [],
  },
  spiral: {
    futureLinks: [
      'Next: choosing exactly the elements you mean.',
    ],
  },
  quiz: [
    {
      id: 'css-masterclass-advanced-003-at-rule-processing-architectures-browser-default-normalization-quiz-1',
      type: 'choice',
      text: 'A rule is inside `@supports (display: grid)`. When does it count?',
      options: [
        'When the browser can use `display: grid`',
        'When the page has a grid on it',
        'Always, after the other rules',
        'When the screen is wide enough',
      ],
      answer: 'When the browser can use `display: grid`',
      hints: [
        'Compare it with `@media`.',
      ],
      explanation: '`@supports` asks about the browser, not about the page.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-003-at-rule-processing-architectures-browser-default-normalization-quiz-2',
      type: 'choice',
      text: '`@layer a, b;` comes first. Rule `#x` is in `a` and rule `p` is in `b`. Both match. Which wins?',
      options: [
        'The one in `b`',
        'The one in `a`',
        'The one written last',
        'The id, in every case',
      ],
      answer: 'The one in `b`',
      hints: [
        'Which is compared first: layers or selectors?',
      ],
      explanation: 'Layers are compared before selectors, and the later layer wins.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-003-at-rule-processing-architectures-browser-default-normalization-quiz-3',
      type: 'choice',
      text: 'Where must `@import` stand?',
      options: [
        'Above all other rules',
        'At the end of the file',
        'Inside a layer',
        'Anywhere',
      ],
      answer: 'Above all other rules',
      hints: [
        'What would it mean if it stood in the middle?',
      ],
      explanation: 'Only `@charset` and `@layer` statements may come before it. Further down it is skipped.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-003-at-rule-processing-architectures-browser-default-normalization-quiz-4',
      type: 'choice',
      text: 'Why do images often get `display: block` in a reset?',
      options: [
        'To remove the gap under them',
        'To make them load faster',
        'Because they have a margin',
        'To centre them',
      ],
      answer: 'To remove the gap under them',
      hints: [
        'On what does an inline image stand?',
      ],
      explanation: 'An inline image stands on the line of text, and the line keeps room below for letters such as g.',
      reviewSection: 'intuition',
    },
  ],
  mentalModel: [
    'I know where the default margins come from.',
    'I can write a small reset in a layer.',
    'I can choose between `@supports` and simply writing two lines.',
  ],
  checkpoints: [
    'read-intuition',
  ],
}
