export default {
  id: 'css-masterclass-advanced-001-architectural-methodologies-bem-itcss-cube-css-utility-first-paradigms',
  slug: 'architectural-methodologies-bem-itcss-cube-css-utility-first-paradigms',
  chapter: 15,
  order: 1,
  title: 'Keeping CSS in order: BEM, layers, CUBE and utilities',
  subtitle: 'Css Architecture and Design Systems',
  tags: ['architecture', 'bem', 'itcss', 'cube css', 'utility-first'],
  hook: {
    question: 'You want to change the heading of one card. Which of the 40 files is the rule in, and what else on the site will change with it?',
    realWorldContext: 'CSS has one large space of names for the whole site. With 50 lines nobody minds. With 5,000 lines and six people, you need an agreement.',
    previewVisualizationId: 'JSNotebook',
  },
  intuition: {
    prose: [
      `### What an agreement has to answer

1. **Where** is the rule for this thing?
2. **What else** will change if I change it?
3. **Who wins** when two rules meet?

Every method below answers these three. They differ in where they put the effort.`,
      `### BEM: the name says it all

*Block, Element, Modifier*: \`.card\`, \`.card__title\`, \`.card--wide\`.

Each rule has exactly one class, so all of them are equally strong and the order decides. The name tells you where the rule belongs. The price: long names, and many classes in the HTML.`,
      `### ITCSS: the order says it all

Sort the rules from *general* to *particular*: settings, reset, elements, layout, components, helpers. A later group may override an earlier one, never the other way round.

That used to depend on the order of the files. \`@layer reset, elements, layout, components, helpers;\` now has the browser enforce it.`,
      `### Utilities: the HTML says it all

\`<div class="flex gap-4 p-4">\`: each class does one thing. Tailwind is the best-known set. You see the look right where you are, you never have to invent a name, and the stylesheet stops growing.

The price: long lists of classes, and the same list in many places. So it needs components (in React, for example) that write each list once.`,
      `### CUBE: let the cascade do its work

*Composition, Utility, Block, Exception*. General layouts (\`.stack\`, \`.cluster\`) and the rules for plain elements do most of the work. Blocks add only what is special to them. Exceptions stand in an attribute: \`data-state="open"\`.`,
    ],
    callouts: [
      {
        type: 'strategy',
        title: 'Which one?',
        body: 'The one your project already uses. For a new one: with components and a build tool, utilities or CSS Modules; for a site made of plain HTML, BEM names in layers. Two methods side by side are worse than either of them.',
      },
    ],
    visualizations: [
      {
        id: 'JSNotebook',
        title: 'Try it: Keeping CSS in order: BEM, layers, CUBE and utilities',
        props: {
          lesson: {
            title: 'Keeping CSS in order: BEM, layers, CUBE and utilities',
            subtitle: 'Decide what each page will show, then run it. Solve the challenge at the end.',
            cells: [
              {
                id: 1,
                type: 'js',
                plainPage: true,
                instruction: `### What else changes?

**Predict first:** someone wanted larger card titles and wrote the first rule. Which headings get larger?`,
                explanation: 'Only the card\'s title, **by luck**. Both rules match "Comments", with the same strength, and the second comes later. Swap the two rules, run it again, and "Comments" has 28px as well. With `.card__title { … }`, the order of the files wouldn\'t matter: the rule could never reach into the comments.',
                html: `<article class="card">
  <h3 class="card__title">A card</h3>
  <div class="comments">
    <h3>Comments</h3>
  </div>
</article>`,
                css: `.card h3 { font-size: 28px; }

.comments h3 { font-size: 14px; }`,
                startCode: `for (const h of document.querySelectorAll("h3")) {
  console.log(h.textContent, getComputedStyle(h).fontSize);
}`,
                outputHeight: 130,
              },
              {
                id: 'challenge',
                type: 'challenge',
                plainPage: true,
                instruction: `### Tidy up

This stylesheet works by accident. Put it in order, and change only the CSS.

1. Declare the layers \`base\`, \`components\`, \`helpers\`, in this order, and put each rule in its layer.
2. Every selector in \`components\` is **one class** and nothing else.
3. \`.hidden\` works without \`!important\`.`,
                html: `<article class="card">
  <h3 class="card__title">Title</h3>
  <button class="card__button">Buy</button>
  <button class="card__button hidden">Sold out</button>
</article>`,
                css: `.hidden { display: none !important; }

article.card h3.card__title { color: seagreen; }
article.card button { display: block; background: gold; }

h3 { margin: 0; color: gray; }
button { border: 0; padding: 8px; }`,
                solutionCss: `@layer base, components, helpers;

@layer base {
  h3 { margin: 0; color: gray; }
  button { border: 0; padding: 8px; }
}

@layer components {
  .card__title { color: seagreen; }
  .card__button { display: block; background: gold; }
}

@layer helpers {
  .hidden { display: none; }
}`,
                outputHeight: 110,
                checks: [
                  {
                    label: 'The page looks the same: green title, gold button, the second button hidden',
                    test: ({ style }) => style('.card__title').color === 'rgb(46, 139, 87)' && style('.card__button').backgroundColor === 'rgb(255, 215, 0)' && style('.hidden').display === 'none' && style('.card__title').marginTop === '0px',
                  },
                  {
                    label: 'The three layers are declared in the right order',
                    test: () => { const names = [...document.querySelector('#cell-css').sheet.cssRules].flatMap((rule) => rule.nameList ? [...rule.nameList] : rule.name ? [rule.name] : []); return [...new Set(names)].join() === 'base,components,helpers' },
                  },
                  {
                    label: 'Every selector in `components` is one class',
                    test: () => { const layers = [...document.querySelector('#cell-css').sheet.cssRules].filter((rule) => rule.name === 'components' && rule.cssRules); const selectors = layers.flatMap((layer) => [...layer.cssRules].map((rule) => rule.selectorText)); return selectors.length >= 2 && selectors.every((s) => /^\.[\w-]+$/.test(s)) },
                  },
                  {
                    label: 'There is no `!important`',
                    test: ({ $ }) => !$('#cell-css').textContent.includes('!important'),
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
      `### What tools do for you

**CSS Modules** give every class in a file a name that exists only once: \`.title\` becomes \`.card_title__x7f3\`. Then two files may both have a \`.title\`, with no agreement needed. **Scoped styles** in Vue and Svelte do something similar.

In plain CSS, \`@scope (.card) to (.comments) { h3 { … } }\` says: from the card down, but not into the comments.

### Signs that the order is slipping

- an \`!important\` that fights another one;
- a class that nobody dares to delete;
- a name that describes the look, such as \`.red-text\`, and is now blue;
- a selector that repeats how the HTML is built: \`.page > div > div:nth-child(2) a\`.`,
    ],
    callouts: [],
    visualizations: [],
  },
  spiral: {
    futureLinks: [
      'Next: design tokens: colours and sizes with a meaning.',
    ],
  },
  quiz: [
    {
      id: 'css-masterclass-advanced-001-architectural-methodologies-bem-itcss-cube-css-utility-first-paradigms-quiz-1',
      type: 'choice',
      text: 'What does `.menu__item--active` say in BEM?',
      options: [
        'An item of the menu, in its active form',
        'Three classes in one',
        'A menu inside an active item',
        'An id for a menu item',
      ],
      answer: 'An item of the menu, in its active form',
      hints: [
        'Two underscores for the part, two hyphens for the form.',
      ],
      explanation: 'Block `menu`, element `item`, modifier `active`.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-001-architectural-methodologies-bem-itcss-cube-css-utility-first-paradigms-quiz-2',
      type: 'choice',
      text: 'Why does BEM use one class for each rule?',
      options: [
        'All rules are then equally strong',
        'One class loads faster',
        'The HTML gets shorter',
        'Browsers allow only one',
      ],
      answer: 'All rules are then equally strong',
      hints: [
        'What does the cascade compare before the order?',
      ],
      explanation: 'What overrides what then depends on the order alone, which you can see.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-001-architectural-methodologies-bem-itcss-cube-css-utility-first-paradigms-quiz-3',
      type: 'choice',
      text: 'What is the price of utility classes?',
      options: [
        'Long lists of classes in the HTML',
        'A stylesheet that keeps growing',
        'Names that clash',
        'Rules that are too strong',
      ],
      answer: 'Long lists of classes in the HTML',
      hints: [
        'Where does the look move to?',
      ],
      explanation: 'That is why they go well with components, which write the list only once.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-001-architectural-methodologies-bem-itcss-cube-css-utility-first-paradigms-quiz-4',
      type: 'choice',
      text: 'What replaces the order of the files in ITCSS today?',
      options: [
        '`@layer`',
        '`@import`',
        '`z-index`',
        '`!important`',
      ],
      answer: '`@layer`',
      hints: [
        'Which rule gives groups an order?',
      ],
      explanation: 'A list of layers fixes the order in one line, whatever order the files load in.',
      reviewSection: 'intuition',
    },
  ],
  mentalModel: [
    'I can name the three questions a method has to answer.',
    'I can sort a stylesheet into layers.',
    'I can see what else a rule would reach.',
  ],
  checkpoints: [
    'read-intuition',
  ],
}
