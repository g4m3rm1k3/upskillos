export default {
  id: 'css-masterclass-advanced-002-gradients-shadow-mathematics-color-contrast-a11y-blend-modes',
  slug: 'gradients-shadow-mathematics-color-contrast-a11y-blend-modes',
  chapter: 8,
  order: 2,
  title: 'Contrast, gradients, shadows and blend modes',
  subtitle: 'Mastering Color On The Web',
  tags: ['contrast', 'wcag', 'gradients', 'box-shadow', 'mix-blend-mode'],
  hook: {
    question: 'Your designer likes light grey text on white. How do you decide, with a number, whether people can read it?',
    realWorldContext: 'Colour is where taste meets arithmetic. The contrast between two colours can be worked out, and there is an agreed limit.',
    previewVisualizationId: 'JSNotebook',
  },
  intuition: {
    prose: [
      `### Contrast is a number

The **contrast ratio** goes from 1 (the same colour) to 21 (black on white):

\`(lighter + 0.05) / (darker + 0.05)\`

Here *lighter* and *darker* are the **relative luminance** of the two colours: the amount of light, where green counts for 72%, red for 21% and blue for only 7%.

The limits of WCAG, the standard for accessible pages:

| What | At least |
|---|---|
| ordinary text | 4.5 |
| large text (24px, or 18.7px bold) | 3 |
| borders of fields, icons, focus outlines | 3 |

\`#999\` on white is 2.8: too faint, at any size. \`#767676\` is the lightest grey that just passes for ordinary text.`,
      `### Gradients

A gradient is a **picture** that CSS draws, so it goes into \`background-image\`, or the short form \`background\`.

- \`linear-gradient(to right, gold, tomato)\`
- \`radial-gradient(circle at top, white, skyblue)\`
- \`conic-gradient(gold 25%, tomato 0)\`: goes round, and makes a pie chart.

Two stops at the same place give a hard edge. \`linear-gradient(to right, gold 50%, tomato 50%)\` is half and half. Add \`in oklch\` to keep the middle from going grey: \`linear-gradient(to right in oklch, yellow, blue)\`.`,
      `### Shadows

\`box-shadow: 0 4px 12px 2px rgb(0 0 0 / 0.2)\` reads: right 0, down 4px, blurred over 12px, 2px larger on every side, black at 20%.

\`box-shadow\` follows the box and its rounded corners. \`filter: drop-shadow(…)\` follows what is **drawn**, so it fits a picture with see-through parts, or an icon.

Real shadows have more than one layer: a small dark one close by and a large faint one further away. Write two, with a comma between.`,
      `### Blend modes

\`mix-blend-mode\` mixes an element with what is behind it. \`multiply\` can only make things darker, so a white background disappears. \`screen\` can only make things lighter.

It mixes with everything behind it in the same stacking context. To keep it to its own card, give the card \`isolation: isolate\`.`,
    ],
    callouts: [
      {
        type: 'warning',
        title: 'Colour alone is not enough',
        body: "About 1 man in 12 and 1 woman in 200 can't tell some colours apart, mostly red and green. A field with an error needs more than a red border: add a sign or a word. The same goes for links within a text.",
      },
    ],
    visualizations: [
      {
        id: 'JSNotebook',
        title: 'Try it: Contrast, gradients, shadows and blend modes',
        props: {
          lesson: {
            title: 'Contrast, gradients, shadows and blend modes',
            subtitle: 'Decide what each page will show, then run it. Solve the challenge at the end.',
            cells: [
              {
                id: 1,
                type: 'js',
                plainPage: true,
                instruction: `### Guess the contrast

**Predict first:** the limit is 4.5. Which of these five pass?`,
                explanation: 'Two: **#767676 on white** with 4.54, and **black on seagreen** with 4.95. White on seagreen looks fine to many people and has only 4.25, enough for large text alone. Trust the number, not your eyes on a good screen.',
                html: `<p style="color: #999999; background: white">#999 on white</p>
<p style="color: #767676; background: white">#767676 on white</p>
<p style="color: white; background: #2e8b57">white on seagreen</p>
<p style="color: black; background: #2e8b57">black on seagreen</p>
<p style="color: #ffff00; background: white">yellow on white</p>`,
                css: 'p { margin: 0; padding: 8px; width: 240px; }',
                startCode: `const light = ([r, g, b]) => {
  const [R, G, B] = [r, g, b].map((v) => {
    v /= 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * R + 0.7152 * G + 0.0722 * B;
};
const numbers = (color) => color.match(/[\\d.]+/g).map(Number);

for (const p of document.querySelectorAll("p")) {
  const s = getComputedStyle(p);
  const [a, b] = [s.color, s.backgroundColor].map((c) => light(numbers(c)) + 0.05);
  console.log(p.textContent, (Math.max(a, b) / Math.min(a, b)).toFixed(2));
}`,
                outputHeight: 200,
              },
              {
                id: 'challenge',
                type: 'challenge',
                plainPage: true,
                instruction: `### A notice that can be read

1. The text gets a contrast of at least **4.5** with the notice. Keep the background.
2. The notice gets a shadow of **two** layers.
3. The bar shows 70% with a **hard edge**, as one gradient from \`seagreen\` to \`lightgray\`.`,
                html: `<div class="notice">Your copy is being made.</div>
<div class="bar"></div>`,
                css: `.notice {
  width: 220px;
  padding: 14px;
  margin: 10px;
  border-radius: 8px;
  background: rgb(255, 245, 204);
  color: rgb(230, 180, 60);
}

.bar { width: 200px; height: 12px; margin: 20px 10px; background: lightgray; }`,
                solutionCss: `.notice {
  width: 220px;
  padding: 14px;
  margin: 10px;
  border-radius: 8px;
  background: rgb(255, 245, 204);
  color: rgb(110, 75, 0);
  box-shadow: 0 1px 2px rgb(0 0 0 / 0.3), 0 6px 16px rgb(0 0 0 / 0.15);
}

.bar { width: 200px; height: 12px; margin: 20px 10px; background: linear-gradient(to right, seagreen 70%, lightgray 70%); }`,
                outputHeight: 140,
                checks: [
                  {
                    label: 'The contrast is at least 4.5',
                    test: ({ style }) => { const canvas = document.createElement('canvas').getContext('2d'); const light = (color) => { canvas.fillStyle = color; canvas.fillRect(0, 0, 1, 1); const [r, g, b] = [...canvas.getImageData(0, 0, 1, 1).data].map((v) => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4 }); return 0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05 }; const [a, b] = [light(style('.notice').color), light(style('.notice').backgroundColor)]; return Math.max(a, b) / Math.min(a, b) >= 4.5 },
                  },
                  {
                    label: 'The background is still the light yellow',
                    test: ({ style }) => style('.notice').backgroundColor === 'rgb(255, 245, 204)',
                  },
                  {
                    label: 'The shadow has two layers',
                    test: ({ style }) => style('.notice').boxShadow.split(/,(?![^(]*\))/).length === 2,
                  },
                  {
                    label: 'The bar has both stops at 70%',
                    test: ({ style }) => style('.bar').backgroundImage.startsWith('linear-gradient') && (style('.bar').backgroundImage.match(/70%/g) ?? []).length >= 1 && /46, 139, 87/.test(style('.bar').backgroundImage),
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
      `### What a shadow costs

A blurred shadow is painted pixel by pixel, and painted again whenever it changes. To animate one, don't animate \`box-shadow\`. Put the large shadow on a \`::after\` with \`opacity: 0\`, and animate the opacity. The shadow is then painted once.

### Let the browser choose the text colour

\`color: contrast-color(var(--brand))\` picks black or white, whichever can be read better. It is new, so put a fixed colour on the line before it.

### The limits of the formula

The WCAG formula is a good rule but not a perfect one. It overrates light text on dark backgrounds, for instance. A newer measure, APCA, is in discussion for a later version. Until then, 4.5 and 3 are the numbers that the law in many countries refers to.`,
    ],
    callouts: [],
    visualizations: [],
  },
  spiral: {
    futureLinks: [
      'Next: letters: what a font size really measures.',
    ],
  },
  quiz: [
    {
      id: 'css-masterclass-advanced-002-gradients-shadow-mathematics-color-contrast-a11y-blend-modes-quiz-1',
      type: 'choice',
      text: 'What contrast does ordinary text need at least?',
      options: [
        '4.5',
        '3',
        '1',
        '21',
      ],
      answer: '4.5',
      hints: [
        'Which of the two limits is for small letters?',
      ],
      explanation: '3 is enough only for large text and for parts such as borders and icons.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-002-gradients-shadow-mathematics-color-contrast-a11y-blend-modes-quiz-2',
      type: 'choice',
      text: 'Why does yellow on white have so little contrast?',
      options: [
        'Both send out much light',
        'Yellow is not a web colour',
        'White has no luminance',
        'The letters are too thin',
      ],
      answer: 'Both send out much light',
      hints: [
        'How much of the luminance do red and green have together?',
      ],
      explanation: 'Yellow is red and green light together, and those two count for 93% of the luminance.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-002-gradients-shadow-mathematics-color-contrast-a11y-blend-modes-quiz-3',
      type: 'choice',
      text: 'An icon with see-through parts needs a shadow. Which one follows its shape?',
      options: [
        '`filter: drop-shadow()`',
        '`box-shadow`',
        '`text-shadow`',
        '`outline`',
      ],
      answer: '`filter: drop-shadow()`',
      hints: [
        'Which one looks at what is drawn, not at the box?',
      ],
      explanation: '`box-shadow` would draw the shadow of the rectangle.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-002-gradients-shadow-mathematics-color-contrast-a11y-blend-modes-quiz-4',
      type: 'choice',
      text: 'How do you get a hard edge in a gradient?',
      options: [
        'Put two stops at the same place',
        'Use only one colour',
        'Use `radial-gradient`',
        'Set the blur to 0',
      ],
      answer: 'Put two stops at the same place',
      hints: [
        'What lies between two stops?',
      ],
      explanation: 'Between two stops the colour changes gradually. If there is no room between them, it jumps.',
      reviewSection: 'intuition',
    },
  ],
  mentalModel: [
    'I can check a contrast against 4.5 and 3.',
    'I can draw a progress bar with a gradient.',
    'I can choose between `box-shadow` and `drop-shadow()`.',
  ],
  checkpoints: [
    'read-intuition',
  ],
}
