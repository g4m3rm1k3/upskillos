export default {
  id: 'css-masterclass-advanced-003-specificity-vector-algebra-the-cascade-resolution-engine',
  slug: 'specificity-vector-algebra-the-cascade-resolution-engine',
  chapter: 3,
  order: 3,
  title: 'Which rule wins: the cascade and specificity',
  subtitle: 'Selectors and The Cascade',
  tags: ['cascade', 'specificity', '!important', '@layer', '@scope'],
  hook: {
    question: 'Your rule is correct and stands at the very end of the file, and the button still has the old colour. Why?',
    realWorldContext: 'When several rules set the same property on the same element, the browser picks one. There is a fixed list of questions, and the first question that separates the rules decides. "Which comes last?" is at the end of that list.',
    previewVisualizationId: 'JSNotebook',
  },
  intuition: {
    prose: [
      `### The questions, in order

For one property of one element, the browser compares the rules that match:

1. **Origin and importance**: your rules beat the browser's own. A declaration with \`!important\` beats one without.
2. **Inline**: a \`style="…"\` attribute beats rules in a stylesheet.
3. **Layer**: a later \`@layer\` beats an earlier one, and rules outside every layer beat them all.
4. **Specificity**: the stronger selector wins.
5. **Order**: if all else is equal, the last one wins.`,
      `### Specificity: three numbers

Count three things in the selector:

| | Counts | Example |
|---|---|---|
| **A** | ids | \`#menu\` |
| **B** | classes, attributes, pseudo-classes | \`.item\`, \`[href]\`, \`:hover\` |
| **C** | elements and pseudo-elements | \`li\`, \`::before\` |

Compare A first. Only if it is equal, compare B, and then C. So \`#menu\` (1,0,0) beats \`.a.b.c.d.e.f\` (0,6,0). It is not a decimal number: ten classes never add up to an id.

\`*\` and the combinators count nothing. \`:where(…)\` counts nothing either. \`:is(…)\`, \`:not(…)\` and \`:has(…)\` count as their strongest argument.`,
      `### Inheritance is not in the race

A value inherited from the parent has no specificity at all. Any rule that matches the element itself beats it, even \`* { color: gray }\`.`,
    ],
    callouts: [
      {
        type: 'strategy',
        title: 'Out of the arms race',
        body: 'When a rule loses, the quick fix is an id or `!important`. The next person then needs something stronger still. Keep to one class per rule, put the parts in layers, and let the order decide. Keep `!important` for a helper class that must always work, such as `.hidden`.',
      },
    ],
    visualizations: [
      {
        id: 'JSNotebook',
        title: 'Try it: Which rule wins: the cascade and specificity',
        props: {
          lesson: {
            title: 'Which rule wins: the cascade and specificity',
            subtitle: 'Decide what each page will show, then run it. Solve the challenge at the end.',
            cells: [
              {
                id: 1,
                type: 'js',
                plainPage: true,
                instruction: `### Five rules, one link

**Predict first:** write down (A, B, C) for each rule. Which colour does the link get?`,
                explanation: '**Green.** The rules count (0,0,4), (0,2,0), **(1,0,1)**, (0,3,2) and (0,1,0). One id is enough: A is compared first, and the other rules have none. The blue rule is last in the file, but order is only asked when the three numbers are equal.',
                html: `<nav id="menu">
  <ul class="list">
    <li><a class="link" href="#">A link</a></li>
  </ul>
</nav>`,
                css: `nav ul li a { color: gray; }
.list .link { color: orange; }
#menu a { color: seagreen; }
.list li a.link:any-link { color: crimson; }
.link { color: blue; }`,
                outputHeight: 180,
              },
              {
                id: 'challenge',
                type: 'challenge',
                plainPage: true,
                instruction: `### Win without shouting

The "Buy" button should be \`seagreen\` with white text, but an old rule with an id wins. Don't use \`!important\`, another id or a \`style\` attribute. Put the old rule in a layer of its own.`,
                html: `<div id="page">
  <button class="button buy">Buy</button>
  <button class="button">Cancel</button>
</div>`,
                css: `/* old rules */
#page .button { background: lightgray; color: black; border: 0; padding: 10px 20px; }

/* new rules */
.buy { background: seagreen; color: white; }`,
                solutionCss: `/* old rules */
@layer old {
  #page .button { background: lightgray; color: black; border: 0; padding: 10px 20px; }
}

/* new rules */
.buy { background: seagreen; color: white; }`,
                outputHeight: 90,
                checks: [
                  {
                    label: '"Buy" is green with white text',
                    test: ({ style }) => style('.buy').backgroundColor === 'rgb(46, 139, 87)' && style('.buy').color === 'rgb(255, 255, 255)',
                  },
                  {
                    label: '"Cancel" still has the old look',
                    test: ({ style }) => style('.button:not(.buy)').backgroundColor === 'rgb(211, 211, 211)',
                  },
                  {
                    label: 'There is no `!important`, no new id and no `style` attribute',
                    test: ({ $ }) => { const css = $('#cell-css').textContent; return css.includes('@layer') && !/!\s*important/.test(css) && css.match(/#page/g).length === 1 && !document.querySelector('[style]') },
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
      `### With \`!important\`, the layers turn round

Among ordinary declarations, the later layer wins. Among \`!important\` ones, the **earlier** layer wins. That sounds odd until you see the purpose: a reset in the first layer may say "this must hold whatever comes later", and later layers can't take it away.

In the same way, an \`!important\` in the browser's own stylesheet beats yours. And a reader who sets large text with \`!important\` in their own stylesheet beats the page, which is how it should be.

### Scope and proximity

\`@scope (.card) to (.slot) { p { … } }\` limits rules to the part of the page between two elements. When two scoped rules are equally strong, the one whose scope root is **closer** wins. That question comes after specificity and before order. Support is recent, so check it before you rely on it.`,
    ],
    callouts: [],
    visualizations: [],
  },
  spiral: {
    futureLinks: [
      'Next: boxes: what a width really measures.',
    ],
  },
  quiz: [
    {
      id: 'css-masterclass-advanced-003-specificity-vector-algebra-the-cascade-resolution-engine-quiz-1',
      type: 'choice',
      text: 'What is the specificity of `#nav .item a:hover`?',
      options: [
        '(1, 2, 1)',
        '(1, 1, 2)',
        '(0, 3, 1)',
        '(1, 3, 0)',
      ],
      answer: '(1, 2, 1)',
      hints: [
        'In which column does `:hover` count?',
      ],
      explanation: 'One id, then a class and a pseudo-class, then one element.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-003-specificity-vector-algebra-the-cascade-resolution-engine-quiz-2',
      type: 'choice',
      text: 'Which wins: `.a.b.c` or `#x`?',
      options: [
        '`#x`',
        '`.a.b.c`',
        'The one written last',
        'Neither: it is an error',
      ],
      answer: '`#x`',
      hints: [
        'Compare the first of the three numbers.',
      ],
      explanation: '(1,0,0) beats (0,3,0), because the first number is compared first.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-003-specificity-vector-algebra-the-cascade-resolution-engine-quiz-3',
      type: 'choice',
      text: '`* { color: gray }` is in the file, and the parent has `color: red`. What colour is a paragraph inside it?',
      options: [
        'Gray',
        'Red',
        'Black',
        'Between the two',
      ],
      answer: 'Gray',
      hints: [
        'Is the red set on the paragraph, or inherited?',
      ],
      explanation: 'The rule matches the paragraph itself. An inherited value only counts when no rule does.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-003-specificity-vector-algebra-the-cascade-resolution-engine-quiz-4',
      type: 'choice',
      text: 'When does the order in the file decide?',
      options: [
        'When origin, layer and specificity are equal',
        'Always',
        'Only inside `@media`',
        'Never',
      ],
      answer: 'When origin, layer and specificity are equal',
      hints: [
        'Where does it stand in the list of questions?',
      ],
      explanation: 'It is the last question on the list.',
      reviewSection: 'intuition',
    },
  ],
  mentalModel: [
    'I can name the questions of the cascade in order.',
    'I can work out the specificity of a selector.',
    'I can make a rule win without `!important`.',
  ],
  checkpoints: [
    'read-intuition',
  ],
}
