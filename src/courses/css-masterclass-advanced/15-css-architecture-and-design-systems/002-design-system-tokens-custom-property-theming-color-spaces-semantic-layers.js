export default {
  id: 'css-masterclass-advanced-002-design-system-tokens-custom-property-theming-color-spaces-semantic-layers',
  slug: 'design-system-tokens-custom-property-theming-color-spaces-semantic-layers',
  chapter: 15,
  order: 2,
  title: 'Design tokens and themes',
  subtitle: 'Css Architecture and Design Systems',
  tags: ['design tokens', 'theming', 'dark mode', 'light-dark', 'color-scheme'],
  hook: {
    question: 'Your site gets a dark theme. With `#1e293b` in 300 places, that takes a week. What should have been there from the beginning?',
    realWorldContext: 'A colour in a stylesheet says what it looks like, not what it is for. Give it a name that says what it is for, and a new theme is twenty lines.',
    previewVisualizationId: 'JSNotebook',
  },
  intuition: {
    prose: [
      `### Two kinds of names

\`\`\`css
:root {
  /* 1. What we have: the paint box */
  --blue-600: #2563eb;
  --grey-900: #0f172a;

  /* 2. What it is for */
  --text: var(--grey-900);
  --accent: var(--blue-600);
}

.button { background: var(--accent); }
\`\`\`

The names of the second kind are called **semantic**. Components use only those. \`--blue-600\` in a button would be a trap: in the dark theme the button isn't blue-600 any more.

Such agreed values, for colours, spacing, font sizes and corners, are called **design tokens**.`,
      `### Pairs that belong together

For every colour that text stands on, there is a second name: the colour of the text on it. \`--accent\` and \`--on-accent\`. They are always chosen together and checked together for a contrast of 4.5. Then no component can make an unreadable pair.`,
      `### A dark theme

\`\`\`css
:root {
  color-scheme: light dark;
  --panel: light-dark(#ffffff, #1e293b);
  --text:  light-dark(#0f172a, #e2e8f0);
}
\`\`\`

\`color-scheme\` tells the browser that the page can do both. It then also draws scroll bars, fields and the background to match. \`light-dark()\` picks the first or the second colour.

For a button that lets people choose, set the attribute \`data-theme="dark"\` on \`<html>\`, and write \`[data-theme="dark"] { color-scheme: dark; }\`. All the \`light-dark()\` values follow, with no further rule.`,
      `### Dark isn't light turned round

- Use a very dark grey, not pure black. Bright text on black flickers for many people.
- Make the accent lighter and less colourful, or it glares.
- Shadows can hardly be seen. What is nearer is drawn **lighter**.`,
    ],
    callouts: [
      {
        type: 'warning',
        title: 'The white flash',
        body: 'If a script sets the theme only after the page has been drawn, people see a white flash. Put a tiny script in the `<head>`, before the stylesheet, that reads the stored choice and sets the attribute.',
      },
    ],
    visualizations: [
      {
        id: 'JSNotebook',
        title: 'Try it: Design tokens and themes',
        props: {
          lesson: {
            title: 'Design tokens and themes',
            subtitle: 'Decide what each page will show, then run it. Solve the challenge at the end.',
            cells: [
              {
                id: 1,
                type: 'js',
                plainPage: true,
                instruction: `### One attribute

**Predict first:** both panels have the same rules. The second has \`color-scheme: dark\`. What changes, besides the two colours with \`light-dark()\`?`,
                explanation: 'The **field and the checkbox** get dark too, although no rule mentions them. The browser draws its own controls to match the `color-scheme`. Without that line, a dark page has glaring white fields.',
                html: `<div class="panel light">Text <input value="field"> <input type="checkbox"></div>
<div class="panel dark">Text <input value="field"> <input type="checkbox"></div>`,
                css: `.panel {
  background: light-dark(white, #1e293b);
  color: light-dark(black, #e2e8f0);
  padding: 16px;
  width: 320px;
}

.light { color-scheme: light; }
.dark { color-scheme: dark; }`,
                outputHeight: 130,
              },
              {
                id: 'challenge',
                type: 'challenge',
                plainPage: true,
                instruction: `### A theme in six lines

1. Define four semantic tokens on \`:root\`: \`--panel\`, \`--text\`, \`--accent\` and \`--on-accent\`. Each has a light and a dark value, with \`light-dark()\`.
2. The panel and the button use **only** those tokens.
3. \`[data-theme="dark"]\` switches to dark.

In both themes, the text has a contrast of at least 4.5, in the panel and on the button.`,
                html: `<section class="panel">
  <p>Your course is ready.</p>
  <button class="button">Start</button>
</section>`,
                css: `:root {
  color-scheme: light;
}

.panel { padding: 16px; width: 220px; background: white; color: #0f172a; }
.button { border: 0; padding: 10px 20px; background: #1d4ed8; color: white; }`,
                solutionCss: `:root {
  color-scheme: light;
  --panel: light-dark(#ffffff, #1e293b);
  --text: light-dark(#0f172a, #e2e8f0);
  --accent: light-dark(#1d4ed8, #93c5fd);
  --on-accent: light-dark(#ffffff, #0f172a);
}

[data-theme="dark"] { color-scheme: dark; }

.panel { padding: 16px; width: 220px; background: var(--panel); color: var(--text); }
.button { border: 0; padding: 10px 20px; background: var(--accent); color: var(--on-accent); }`,
                outputHeight: 150,
                checks: [
                  {
                    label: 'The four tokens exist',
                    test: ({ style }) => ['--panel', '--text', '--accent', '--on-accent'].every((name) => style('html').getPropertyValue(name).trim() !== ''),
                  },
                  {
                    label: 'The panel and the button name no colour of their own',
                    test: () => [...document.querySelector('#cell-css').sheet.cssRules].filter((rule) => /panel|button/.test(rule.selectorText ?? '')).every((rule) => !/#|rgb|white|black/.test(rule.style.background + rule.style.backgroundColor + rule.style.color)),
                  },
                  {
                    label: '`data-theme="dark"` makes the panel dark',
                    test: ({ $, style }) => { const sum = () => style('.panel').backgroundColor.match(/[\d.]+/g).slice(0, 3).reduce((a, b) => a + Number(b), 0); const light = sum(); $('html').dataset.theme = 'dark'; const dark = sum(); delete $('html').dataset.theme; return light > 600 && dark < 250 },
                  },
                  {
                    label: 'In both themes every contrast is at least 4.5',
                    test: ({ $, style }) => { const canvas = document.createElement('canvas').getContext('2d'); const light = (color) => { canvas.fillStyle = color; canvas.fillRect(0, 0, 1, 1); const [r, g, b] = [...canvas.getImageData(0, 0, 1, 1).data].map((v) => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4 }); return 0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05 }; const fine = () => ['.panel', '.button'].every((s) => { const [a, b] = [light(style(s).color), light(style(s).backgroundColor)]; return Math.max(a, b) / Math.min(a, b) >= 4.5 }); const first = fine(); $('html').dataset.theme = 'dark'; const changed = style('html').colorScheme === 'dark'; const second = fine(); delete $('html').dataset.theme; return first && changed && second },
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
      `### From the design tool to the code

In a team, tokens live in a file, often JSON, that the design tool and the code both read. A tool such as *Style Dictionary* turns it into CSS, Swift and Kotlin. The web and the apps then can't drift apart.

### How many are enough?

A small site gets by with about twelve: three backgrounds, two text colours, a line, an accent with its text, and one each for "all right", "careful" and "wrong". If you need a new token for every component, they are no longer tokens.

### This app does it too

The colours you see here come from names such as \`--app-panel\` and \`--app-accent\` in \`src/styles/theme-tokens.css\`. A test fails when someone writes a fixed colour into a lab. That is why every lab follows the theme you pick.`,
    ],
    callouts: [],
    visualizations: [],
  },
  spiral: {
    futureLinks: [
      'Next: finding mistakes with the tools of the browser.',
    ],
  },
  quiz: [
    {
      id: 'css-masterclass-advanced-002-design-system-tokens-custom-property-theming-color-spaces-semantic-layers-quiz-1',
      type: 'choice',
      text: 'Which name belongs in a component?',
      options: [
        '`--accent`',
        '`--blue-600`',
        '`#2563eb`',
        '`--color-1`',
      ],
      answer: '`--accent`',
      hints: [
        'Which name would still be true in an orange theme?',
      ],
      explanation: 'It says what the colour is for, and stays right when the theme changes.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-002-design-system-tokens-custom-property-theming-color-spaces-semantic-layers-quiz-2',
      type: 'choice',
      text: 'What does `color-scheme: dark` do besides choosing in `light-dark()`?',
      options: [
        'The browser draws its own controls dark',
        'It inverts all the pictures',
        'It sets every text to white',
        'It stores the choice',
      ],
      answer: 'The browser draws its own controls dark',
      hints: [
        'Which parts of the page did you never draw yourself?',
      ],
      explanation: 'Fields, checkboxes and scroll bars follow.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-002-design-system-tokens-custom-property-theming-color-spaces-semantic-layers-quiz-3',
      type: 'choice',
      text: 'What is `--on-accent` for?',
      options: [
        'Text that stands on the accent colour',
        'Links under the mouse',
        'A second accent',
        'The border of buttons',
      ],
      answer: 'Text that stands on the accent colour',
      hints: [
        'Read it aloud: on the accent.',
      ],
      explanation: 'The pair is chosen together, so the contrast is always right.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-002-design-system-tokens-custom-property-theming-color-spaces-semantic-layers-quiz-4',
      type: 'choice',
      text: 'In a dark theme, how do you show that a dialog is nearer than the page?',
      options: [
        'Its background is lighter',
        'With a black shadow',
        'Its text is larger',
        'Its background is darker',
      ],
      answer: 'Its background is lighter',
      hints: [
        'Can you see a shadow in the dark?',
      ],
      explanation: 'A shadow on a nearly black page can hardly be seen.',
      reviewSection: 'intuition',
    },
  ],
  mentalModel: [
    'I name colours by what they are for.',
    'I can write a theme with `light-dark()`.',
    'I check the contrast in every theme.',
  ],
  checkpoints: [
    'read-intuition',
  ],
}
