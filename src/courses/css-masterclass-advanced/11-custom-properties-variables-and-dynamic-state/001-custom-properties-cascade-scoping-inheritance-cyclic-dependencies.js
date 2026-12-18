export default {
  id: 'css-masterclass-advanced-001-custom-properties-cascade-scoping-inheritance-cyclic-dependencies',
  slug: 'custom-properties-cascade-scoping-inheritance-cyclic-dependencies',
  chapter: 11,
  order: 1,
  title: 'Custom properties: scope, inheritance and fallbacks',
  subtitle: 'Custom Properties Variables and Dynamic State',
  tags: ['custom properties', 'var', 'inheritance', 'theming'],
  hook: {
    question: 'You change one line, `--accent: teal`, on one card, and every button in that card turns teal. How does the button know?',
    realWorldContext: 'A variable in Sass is replaced when the file is built. A custom property is alive in the page: it belongs to elements, it is inherited, and a script or a media query can change it at any moment.',
    previewVisualizationId: 'JSNotebook',
  },
  intuition: {
    prose: [
      `### Setting and using

\`\`\`css
:root   { --accent: steelblue; }
.button { background: var(--accent); }
\`\`\`

A name begins with two hyphens, and \`--Accent\` is not \`--accent\`. The browser looks up \`var(--accent)\` **on the element that uses it**.`,
      `### It is inherited, like \`color\`

Custom properties are inherited. The button has no \`--accent\` of its own, so it gets that of its parent, and so on up to \`:root\`. If a card in between sets another value, it holds for everything in that card.

So a component can read \`var(--accent)\` without knowing who sets it. The place where you set it decides how far it reaches.`,
      `### A fallback

\`var(--gap, 16px)\` uses 16px if \`--gap\` isn't set. It doesn't help when \`--gap\` is set to something useless, as the next point shows.`,
      `### When the value doesn't fit

\`\`\`css
p { color: red; color: var(--size); }   /* --size is 20px */
\`\`\`

While reading the file, the browser can't know what is in \`--size\`. So it keeps the second line and drops the red. Only later does it find that 20px isn't a colour. By then the red is gone, and the property acts as if you had written \`unset\`: the colour is inherited.

This is called **invalid at computed-value time**. It is the reason why a wrong variable gives you a strange default and not the line before.`,
      `### They are worked out where they are set

\`:root { --double: calc(2 * var(--size)); }\` is worked out on \`:root\`, with the \`--size\` of \`:root\`. If a card sets another \`--size\`, its \`--double\` doesn't change, because the card inherits the finished result. To work it out again, set \`--double\` on the card too.`,
    ],
    callouts: [
      {
        type: 'warning',
        title: 'Not in a media query',
        body: "`@media (min-width: var(--tablet))` doesn't work. A media query belongs to no element, so there is nowhere to look the variable up. The same goes for names of properties and for selectors.",
      },
    ],
    visualizations: [
      {
        id: 'JSNotebook',
        title: 'Try it: Custom properties: scope, inheritance and fallbacks',
        props: {
          lesson: {
            title: 'Custom properties: scope, inheritance and fallbacks',
            subtitle: 'Decide what each page will show, then run it. Solve the challenge at the end.',
            cells: [
              {
                id: 1,
                type: 'js',
                plainPage: true,
                instruction: `### The red that got lost

**Predict first:** the paragraph is told to be red, and then gets a variable that isn't a colour. What colour is it?`,
                explanation: "**Green**, `rgb(46, 139, 87)`. The browser kept the second line, because it couldn't check it yet. When it did, the value made no sense, so the property counts as `unset`. `color` is inherited, and the parent is green.",
                html: `<div class="parent">
  <p class="text">What colour am I?</p>
</div>`,
                css: `.parent { color: seagreen; --size: 20px; }

.text {
  color: red;
  color: var(--size);
}`,
                startCode: 'console.log(getComputedStyle(document.querySelector(".text")).color);',
                outputHeight: 70,
              },
              {
                id: 'challenge',
                type: 'challenge',
                plainPage: true,
                instruction: `### A button with settings

1. The button reads its colour from \`--accent\`, with \`steelblue\` if nobody has set it. Its padding comes from \`--space\`, with 8px as fallback.
2. In the \`.danger\` card, buttons are \`crimson\`. In the \`.roomy\` card, their padding is 20px.

Write **no** rule that has both the name of a card and \`.button\` in its selector.`,
                html: `<div class="card"><button class="button" id="a">Save</button></div>
<div class="card danger"><button class="button" id="b">Delete</button></div>
<div class="card roomy"><button class="button" id="c">Start</button></div>`,
                css: `.card { margin-bottom: 8px; }

.button { border: 0; color: white; background: gray; padding: 4px; }
`,
                solutionCss: `.card { margin-bottom: 8px; }

.button { border: 0; color: white; background: var(--accent, steelblue); padding: var(--space, 8px); }

.danger { --accent: crimson; }
.roomy { --space: 20px; }`,
                outputHeight: 160,
                checks: [
                  {
                    label: 'The first button is steelblue, with 8px of padding',
                    test: ({ style }) => style('#a').backgroundColor === 'rgb(70, 130, 180)' && style('#a').paddingTop === '8px',
                  },
                  {
                    label: 'The button in the danger card is crimson',
                    test: ({ style }) => style('#b').backgroundColor === 'rgb(220, 20, 60)',
                  },
                  {
                    label: 'The button in the roomy card has 20px of padding',
                    test: ({ style }) => style('#c').paddingTop === '20px',
                  },
                  {
                    label: 'It also works for a card that nobody has thought of',
                    test: ({ $, style }) => { $('#a').parentElement.style.setProperty('--accent', 'rgb(1, 2, 3)'); const ok = style('#a').backgroundColor === 'rgb(1, 2, 3)'; $('#a').parentElement.style.removeProperty('--accent'); return ok },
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
      `### Going round in circles

\`--a: var(--b); --b: var(--a);\` is a circle. The browser notices it and makes both invalid, as if they weren't set. \`--size: calc(var(--size) + 1px)\` is a circle too: a property can't be built from its own old value on the same element.

### A switch without a script

An empty value is a value: \`--shadow: ;\` is set, to nothing. Some stylesheets use that to turn parts of a list on and off. It works, and it is hard to read. A container style query says the same thing openly: \`@container style(--theme: dark) { … }\`.

### What it costs

Changing a custom property on \`:root\` makes the browser check every element that could inherit it. To move something along with the mouse, set the property on that element and not on \`:root\`.`,
    ],
    callouts: [],
    visualizations: [],
  },
  spiral: {
    futureLinks: [
      'Next: variables that have a type, and can be animated.',
    ],
  },
  quiz: [
    {
      id: 'css-masterclass-advanced-001-custom-properties-cascade-scoping-inheritance-cyclic-dependencies-quiz-1',
      type: 'choice',
      text: 'Where does the browser look for the value of `var(--x)` in `.button`?',
      options: [
        'On the button, and then up through its parents',
        'Only on `:root`',
        'At the top of the file',
        'In the rule before it',
      ],
      answer: 'On the button, and then up through its parents',
      hints: [
        'How does a property such as `color` reach a child?',
      ],
      explanation: 'Custom properties are inherited like `color`.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-001-custom-properties-cascade-scoping-inheritance-cyclic-dependencies-quiz-2',
      type: 'choice',
      text: 'When does the fallback in `var(--x, 10px)` count?',
      options: [
        "When `--x` isn't set",
        'When `--x` is larger than 10px',
        'When the value is wrong',
        'Always',
      ],
      answer: "When `--x` isn't set",
      hints: [
        'What exactly is checked: whether it is there, or whether it fits?',
      ],
      explanation: 'A value that is set but makes no sense is not replaced by the fallback.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-001-custom-properties-cascade-scoping-inheritance-cyclic-dependencies-quiz-3',
      type: 'choice',
      text: '`width: 100px; width: var(--w)` with `--w: red`. What is the width?',
      options: [
        '`auto`',
        '`100px`',
        '`0`',
        '`red`',
      ],
      answer: '`auto`',
      hints: [
        'Has the browser still got the first line by then?',
      ],
      explanation: "The second line wins and turns out to be useless, so the property is `unset`. `width` isn't inherited, so it gets its initial value.",
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-001-custom-properties-cascade-scoping-inheritance-cyclic-dependencies-quiz-4',
      type: 'choice',
      text: '`:root { --s: 10px; --d: calc(2 * var(--s)) }` and `.card { --s: 50px }`. What is `--d` in the card?',
      options: [
        '20px',
        '100px',
        '50px',
        'Not set',
      ],
      answer: '20px',
      hints: [
        'On which element was the sum done?',
      ],
      explanation: '`--d` was worked out on `:root`, and the card inherits the result.',
      reviewSection: 'intuition',
    },
  ],
  mentalModel: [
    'I can give a component settings with variables.',
    "I know what happens when a value doesn't fit.",
    'I know on which element a variable is worked out.',
  ],
  checkpoints: [
    'read-intuition',
  ],
}
