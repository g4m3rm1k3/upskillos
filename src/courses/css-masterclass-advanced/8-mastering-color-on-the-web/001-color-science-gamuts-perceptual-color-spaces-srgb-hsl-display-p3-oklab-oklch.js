export default {
  id: 'css-masterclass-advanced-001-color-science-gamuts-perceptual-color-spaces-srgb-hsl-display-p3-oklab-oklch',
  slug: 'color-science-gamuts-perceptual-color-spaces-srgb-hsl-display-p3-oklab-oklch',
  chapter: 8,
  order: 1,
  title: 'Colour spaces: sRGB, HSL, Display P3 and OKLCH',
  subtitle: 'Mastering Color On The Web',
  tags: ['color', 'oklch', 'hsl', 'display-p3', 'color-mix'],
  hook: {
    question: 'Yellow and blue both have a lightness of 50% in HSL. Why is white text easy to read on one and nearly invisible on the other?',
    realWorldContext: 'A colour on a screen is three lights: red, green and blue. How we write it down is a choice, and some ways of writing it match what the eye sees far better than others.',
    previewVisualizationId: 'JSNotebook',
  },
  intuition: {
    prose: [
      `### Three lights

\`rgb(255 99 71)\` says how strongly the red, green and blue light of a pixel shines, each from 0 to 255. \`#ff6347\` is the same in hexadecimal: \`ff\` = 255, \`63\` = 99, \`47\` = 71.

That is easy for the screen and hard for you. Which of the three do you change to make it a little lighter?`,
      `### HSL: easier to think in

\`hsl(9 100% 64%)\` has a **hue** (an angle on the colour wheel: 0 red, 120 green, 240 blue), a **saturation** and a **lightness**.

But its lightness is only a sum over the three numbers. It doesn't know that the eye is far more sensitive to green than to blue. So \`hsl(60 100% 50%)\`, yellow, looks much lighter than \`hsl(240 100% 50%)\`, blue.`,
      `### OKLCH: measured by the eye

\`oklch(0.7 0.18 35)\` has

- **L**, lightness from 0 to 1, as the eye sees it;
- **C**, chroma: how colourful it is, from 0 (grey) to about 0.37;
- **H**, hue, an angle again, though red is near 29 here and not at 0.

Two colours with the same L really do look about equally light. So you can make a row of colours by changing only H, and they fit together. And if black text can be read on one of them, it can be read on all.`,
      `### More colours than sRGB has

The range of colours a screen can show is its **gamut**. Hex, \`rgb()\` and \`hsl()\` can only name colours in **sRGB**, the range of a screen from the nineties. Many phones and laptops can show **Display P3**, which has about half as many colours again, with stronger reds and greens.

\`oklch()\` and \`color(display-p3 1 0.3 0.2)\` can name them. A screen that can't show such a colour gets the nearest one it can.`,
    ],
    callouts: [
      {
        type: 'strategy',
        title: 'A lighter version of any colour',
        body: '`color-mix(in oklch, var(--brand) 80%, white)` mixes 80% of your colour with 20% white. `oklch(from var(--brand) calc(l - 0.1) c h)` takes your colour apart and makes it darker by 0.1. With these, one brand colour gives you the whole set.',
      },
    ],
    visualizations: [
      {
        id: 'JSNotebook',
        title: 'Try it: Colour spaces: sRGB, HSL, Display P3 and OKLCH',
        props: {
          lesson: {
            title: 'Colour spaces: sRGB, HSL, Display P3 and OKLCH',
            subtitle: 'Decide what each page will show, then run it. Solve the challenge at the end.',
            cells: [
              {
                id: 1,
                type: 'js',
                plainPage: true,
                instruction: `### Equally light?

**Predict first:** the first row has the same lightness in HSL and the second in OKLCH. In which row can you read the black text everywhere?`,
                explanation: 'In the **second**. In HSL, "50% lightness" is a very light yellow and a very dark blue, so the black text disappears on the blue. In OKLCH the same L looks equally light whatever the hue.',
                html: `<div class="row">
  <b style="background: hsl(60 100% 50%)">yellow</b>
  <b style="background: hsl(120 100% 50%)">green</b>
  <b style="background: hsl(240 100% 50%)">blue</b>
</div>
<div class="row">
  <b style="background: oklch(0.75 0.12 100)">yellow</b>
  <b style="background: oklch(0.75 0.12 150)">green</b>
  <b style="background: oklch(0.75 0.12 260)">blue</b>
</div>`,
                css: `.row { display: flex; margin-bottom: 10px; }
b { width: 110px; padding: 16px; color: black; }`,
                outputHeight: 130,
              },
              {
                id: 'challenge',
                type: 'challenge',
                plainPage: true,
                instruction: `### A set from one colour

Make the whole set from \`--brand\`, without writing down a second colour.

1. \`.soft\`: 20% brand, mixed with white.
2. \`.strong\`: the brand colour with its lightness **lowered by 0.15**, the same chroma and hue.
3. \`.partner\`: the brand colour with its hue turned by 180 degrees.`,
                html: `<div class="brand box">brand</div>
<div class="soft box">soft</div>
<div class="strong box">strong</div>
<div class="partner box">partner</div>`,
                css: `:root { --brand: oklch(0.65 0.1 250); }

.box { float: left; width: 90px; padding: 16px 8px; }
.brand { background: var(--brand); }

.soft { }
.strong { }
.partner { }`,
                solutionCss: `:root { --brand: oklch(0.65 0.1 250); }

.box { float: left; width: 90px; padding: 16px 8px; }
.brand { background: var(--brand); }

.soft { background: color-mix(in oklch, var(--brand) 20%, white); }
.strong { background: oklch(from var(--brand) calc(l - 0.15) c h); }
.partner { background: oklch(from var(--brand) l c calc(h + 180)); }`,
                outputHeight: 90,
                checks: [
                  {
                    label: '"soft" is made from the brand colour, and is light',
                    test: ({ style }) => { const [l, c] = (style('.soft').backgroundColor.match(/oklch\(([\d.]+) ([\d.]+)/) ?? style('.soft').backgroundColor.match(/oklab\(([\d.]+) ([\d.]+)/) ?? [0, 0, 0]).slice(1).map(Number); return l > 0.9 && l < 0.96 && c > 0 },
                  },
                  {
                    label: '"strong" has a lightness of 0.5 and the same hue',
                    test: ({ style }) => /^oklch\((0\.5|0\.49999\d*|0\.50000\d*) 0\.1 250\)$/.test(style('.strong').backgroundColor),
                  },
                  {
                    label: '"partner" has the hue 70 or 430, which is the same',
                    test: ({ style }) => /^oklch\(0\.65 0\.1 (70|430)\)$/.test(style('.partner').backgroundColor),
                  },
                  {
                    label: 'They follow when the brand colour changes',
                    test: ({ $, style }) => { const before = ['.soft', '.strong', '.partner'].map((s) => style(s).backgroundColor); document.documentElement.style.setProperty('--brand', 'oklch(0.65 0.1 20)'); const after = ['.soft', '.strong', '.partner'].map((s) => style(s).backgroundColor); document.documentElement.style.removeProperty('--brand'); return before.every((c, i) => c !== after[i]) },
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
      `### The numbers aren't the amount of light

The sRGB value 128 is not half the light of 255, but about 22%. The eye notices differences in the dark more than in the bright, so the scale gives the dark more steps. That curve is called the **gamma**. It is why mixing two colours by the average of their sRGB numbers gives results that look too dark.

### Why "in oklch"?

Both \`color-mix()\` and gradients let you choose the space to mix in. In sRGB, the halfway point between yellow and blue is a plain grey. In OKLCH the mix goes round the colour wheel and stays colourful. In **OKLAB** it goes in a straight line, with no sudden other hues. For tints and shades, OKLAB is the quiet choice.`,
    ],
    callouts: [],
    visualizations: [],
  },
  spiral: {
    futureLinks: [
      'Next: contrast, gradients, shadows and blending.',
    ],
  },
  quiz: [
    {
      id: 'css-masterclass-advanced-001-color-science-gamuts-perceptual-color-spaces-srgb-hsl-display-p3-oklab-oklch-quiz-1',
      type: 'choice',
      text: 'What does the same L mean for two colours in OKLCH?',
      options: [
        'They look about equally light',
        'They have the same amount of red',
        'They are the same colour',
        'They are equally colourful',
      ],
      answer: 'They look about equally light',
      hints: [
        'What does L stand for?',
      ],
      explanation: 'L is measured by what the eye sees. That is what HSL lightness lacks.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-001-color-science-gamuts-perceptual-color-spaces-srgb-hsl-display-p3-oklab-oklch-quiz-2',
      type: 'choice',
      text: 'Which number would you change for a greyer version of `oklch(0.7 0.15 30)`?',
      options: [
        '0.15',
        '0.7',
        '30',
        'All three',
      ],
      answer: '0.15',
      hints: [
        'Which of the three says how colourful it is?',
      ],
      explanation: 'The second number is the chroma. At 0 the colour is a pure grey.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-001-color-science-gamuts-perceptual-color-spaces-srgb-hsl-display-p3-oklab-oklch-quiz-3',
      type: 'choice',
      text: 'What happens to a Display P3 colour on an old sRGB screen?',
      options: [
        'The nearest colour it can show is used',
        'The element becomes see-through',
        'It turns black',
        'The rule is skipped',
      ],
      answer: 'The nearest colour it can show is used',
      hints: [
        'Can the rule know which screen you have?',
      ],
      explanation: 'The colour is brought into the range of the screen.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-001-color-science-gamuts-perceptual-color-spaces-srgb-hsl-display-p3-oklab-oklch-quiz-4',
      type: 'choice',
      text: 'What does `color-mix(in oklch, red 30%, white)` give?',
      options: [
        '30% red and 70% white',
        '70% red and 30% white',
        'Half of each',
        'Red with an opacity of 30%',
      ],
      answer: '30% red and 70% white',
      hints: [
        'To which colour does the 30% belong?',
      ],
      explanation: "What isn't given goes to the other colour.",
      reviewSection: 'intuition',
    },
  ],
  mentalModel: [
    'I can say what the three numbers of an `oklch()` colour mean.',
    'I know why HSL lightness is misleading.',
    'I can make a set of colours from one.',
  ],
  checkpoints: [
    'read-intuition',
  ],
}
