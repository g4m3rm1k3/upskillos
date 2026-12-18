export default {
  id: 'css-masterclass-advanced-002-the-houdini-property-api-typed-custom-properties-javascript-runtime-state',
  slug: 'the-houdini-property-api-typed-custom-properties-javascript-runtime-state',
  chapter: 11,
  order: 2,
  title: '@property, and variables that JavaScript can set',
  subtitle: 'Custom Properties Variables and Dynamic State',
  tags: ['@property', 'custom properties', 'javascript', 'animation'],
  hook: {
    question: 'You animate `--angle` from 0deg to 360deg, and the gradient jumps at the halfway point instead of turning. Why?',
    realWorldContext: 'To the browser, an ordinary custom property is only a piece of text. Tell it that the text is an angle, and it can count from one to the other.',
    previewVisualizationId: 'JSNotebook',
  },
  intuition: {
    prose: [
      `### Text can't be counted

To animate, the browser works out values in between. Between \`10px\` and \`30px\`, 20px is halfway. But what is halfway between two pieces of text? For all it knows, \`--angle\` could be a name. So it takes the first value for the first half and the other for the second: a jump.`,
      `### Giving it a type

\`\`\`css
@property --angle {
  syntax: "<angle>";
  inherits: false;
  initial-value: 0deg;
}
\`\`\`

- \`syntax\`: the kind of value: \`"<length>"\`, \`"<color>"\`, \`"<number>"\`, \`"<percentage>"\` …
- \`inherits\`: whether children get it.
- \`initial-value\`: what it is when nobody has set it. It must not depend on anything else, so \`16px\` is allowed and \`1rem\` is not.

All three belong in it. If one is missing, the whole block is skipped. (Only \`initial-value\` may be left out, when the syntax is \`"*"\`.)`,
      `### What you get

1. It can be animated, and so can everything that uses it: gradients, shadows, filters.
2. A wrong value is caught. The property then takes its initial value.
3. You decide whether it is inherited.`,
      `### From JavaScript

\`\`\`js
element.style.setProperty('--x', '40px')
getComputedStyle(element).getPropertyValue('--x')
\`\`\`

That makes a clean border between the two. The script says **what is the case** (the progress is 70%), and the CSS says **how that looks**. The script doesn't have to know that there is a bar.`,
    ],
    callouts: [
      {
        type: 'strategy',
        title: 'One number, many uses',
        body: "Let the script set one plain number, such as `--progress: 0.7`, and work out the rest in CSS: `width: calc(var(--progress) * 100%)`, `hue-rotate(calc(var(--progress) * 90deg))`. A number times a unit gives a value with that unit. The other way round doesn't work as simply.",
      },
    ],
    visualizations: [
      {
        id: 'JSNotebook',
        title: 'Try it: @property, and variables that JavaScript can set',
        props: {
          lesson: {
            title: '@property, and variables that JavaScript can set',
            subtitle: 'Decide what each page will show, then run it. Solve the challenge at the end.',
            cells: [
              {
                id: 1,
                type: 'js',
                plainPage: true,
                instruction: `### A jump and a turn

**Predict first:** both circles have the same animation. Only one of the two variables has a type. Which circle turns?`,
                explanation: 'The **blue** one fills up evenly. The red one jumps from empty to full halfway through: for the browser, `--plain` is only text, and there is nothing between two texts.',
                html: `<div class="pie plain"></div>
<div class="pie typed"></div>`,
                css: `@property --typed { syntax: "<angle>"; inherits: false; initial-value: 0deg; }

.pie { float: left; width: 90px; height: 90px; margin: 8px; border-radius: 50%; }

.plain { background: conic-gradient(tomato var(--plain), lightgray 0); animation: plain 3s linear infinite; }
.typed { background: conic-gradient(steelblue var(--typed), lightgray 0); animation: typed 3s linear infinite; }

@keyframes plain { from { --plain: 0deg; } to { --plain: 360deg; } }
@keyframes typed { from { --typed: 0deg; } to { --typed: 360deg; } }`,
                outputHeight: 120,
              },
              {
                id: 'challenge',
                type: 'challenge',
                plainPage: true,
                instruction: `### A progress bar that the script only tells a number

The script sets \`--progress\` to a number from 0 to 1, and you don't change the script.

1. Give \`--progress\` a type with \`@property\`: a number, 0 at first, and inherited.
2. \`.fill\` is as wide as that share of the bar.
3. Changes run smoothly: \`--progress\` on \`.bar\` gets a transition of 0.5s.`,
                html: '<div class="bar"><div class="fill"></div></div>',
                css: `.bar { width: 300px; height: 24px; background: lightgray; }
.fill { height: 100%; width: 0; background: seagreen; }
`,
                startCode: 'document.querySelector(".bar").style.setProperty("--progress", "0.7");',
                solutionCss: `@property --progress {
  syntax: "<number>";
  inherits: true;
  initial-value: 0;
}

.bar { width: 300px; height: 24px; background: lightgray; transition: --progress 0.5s; }
.fill { height: 100%; width: calc(var(--progress) * 100%); background: seagreen; }`,
                outputHeight: 60,
                checks: [
                  {
                    label: '`--progress` is a number that starts at 0',
                    test: ({ $, style }) => { const bar = $('.bar'); const set = bar.style.getPropertyValue('--progress'); bar.style.transition = 'none'; bar.style.setProperty('--progress', 'red'); const ok = style('.bar').getPropertyValue('--progress').trim() === '0'; bar.style.setProperty('--progress', set); bar.style.transition = ''; return ok },
                  },
                  {
                    label: 'At 0.7 the green part is 210px wide',
                    test: ({ $, box }) => { const bar = $('.bar'); bar.style.transition = 'none'; bar.style.setProperty('--progress', '0.7'); const width = box('.fill').width; bar.style.transition = ''; return Math.abs(width - 210) < 1 },
                  },
                  {
                    label: 'At 0.25 it is 75px wide',
                    test: ({ $, box }) => { const bar = $('.bar'); bar.style.transition = 'none'; bar.style.setProperty('--progress', '0.25'); const width = box('.fill').width; bar.style.setProperty('--progress', '0.7'); bar.style.transition = ''; return Math.abs(width - 75) < 1 },
                  },
                  {
                    label: '`--progress` has a transition of 0.5s',
                    test: ({ style }) => /--progress|all/.test(style('.bar').transitionProperty) && style('.bar').transitionDuration.includes('0.5s'),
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
      `### The same in JavaScript

\`CSS.registerProperty({ name: '--angle', syntax: '<angle>', inherits: false, initialValue: '0deg' })\` does what \`@property\` does. A name can be registered by script only once; a second time is an error.

### The other parts of Houdini

\`@property\` comes from a project called *Houdini*, which opens the inside of CSS to developers. The **Paint API** lets a script draw backgrounds, and the **Typed OM** (\`element.attributeStyleMap\`) gives you values as objects, \`{ value: 10, unit: 'px' }\`, and not as text. At the moment those two work mainly in Chrome and its relatives, while \`@property\` works in all the large browsers.

### What it costs

An animated custom property isn't handled by the graphics card alone: the browser has to work out styles and paint in every frame. For one gradient that is fine. To move things, keep to \`transform\`.`,
    ],
    callouts: [],
    visualizations: [],
  },
  spiral: {
    futureLinks: [
      'Next: movement: transitions.',
    ],
  },
  quiz: [
    {
      id: 'css-masterclass-advanced-002-the-houdini-property-api-typed-custom-properties-javascript-runtime-state-quiz-1',
      type: 'choice',
      text: "Why can't the browser animate an ordinary `--angle` smoothly?",
      options: [
        'It is only text to the browser',
        "Angles can't be animated",
        'Variables are constant',
        "It isn't inherited",
      ],
      answer: 'It is only text to the browser',
      hints: [
        'What is halfway between two pieces of text?',
      ],
      explanation: 'Without a type there are no values in between.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-002-the-houdini-property-api-typed-custom-properties-javascript-runtime-state-quiz-2',
      type: 'choice',
      text: 'Which `initial-value` is **not** allowed for `"<length>"`?',
      options: [
        '`2rem`',
        '`0px`',
        '`16px`',
        '`1cm`',
      ],
      answer: '`2rem`',
      hints: [
        'Which of them depends on something else?',
      ],
      explanation: 'A rem depends on the font size of the page. The value must not depend on anything.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-002-the-houdini-property-api-typed-custom-properties-javascript-runtime-state-quiz-3',
      type: 'choice',
      text: 'What happens when `inherits` is missing from `@property`?',
      options: [
        'The whole block is skipped',
        'It is inherited',
        "It isn't inherited",
        'The browser shows an error on the page',
      ],
      answer: 'The whole block is skipped',
      hints: [
        'Can you leave out a required line?',
      ],
      explanation: '`syntax` and `inherits` are both required.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-002-the-houdini-property-api-typed-custom-properties-javascript-runtime-state-quiz-4',
      type: 'choice',
      text: 'A script should show that 40% is done. What should it set?',
      options: [
        '`--progress: 0.4`',
        '`width: 120px`',
        '`background: green`',
        'The whole `style` attribute',
      ],
      answer: '`--progress: 0.4`',
      hints: [
        'What does the script know, and what does only the stylesheet know?',
      ],
      explanation: 'The script says what is the case. How it looks is up to the CSS.',
      reviewSection: 'intuition',
    },
  ],
  mentalModel: [
    'I can give a variable a type.',
    'I know why that makes it possible to animate it.',
    'I let scripts set numbers, and CSS decide how they look.',
  ],
  checkpoints: [
    'read-intuition',
  ],
}
