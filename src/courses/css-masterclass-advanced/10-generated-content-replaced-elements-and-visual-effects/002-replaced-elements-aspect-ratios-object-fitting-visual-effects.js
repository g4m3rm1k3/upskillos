export default {
  id: 'css-masterclass-advanced-002-replaced-elements-aspect-ratios-object-fitting-visual-effects',
  slug: 'replaced-elements-aspect-ratios-object-fitting-visual-effects',
  chapter: 10,
  order: 2,
  title: 'Pictures: object-fit, aspect-ratio, filters and clipping',
  subtitle: 'Generated Content Replaced Elements and Visual Effects',
  tags: ['object-fit', 'aspect-ratio', 'filter', 'clip-path', 'cumulative layout shift'],
  hook: {
    question: 'You read a page, and it jumps just as you want to click something. A picture has loaded above it. How do you prevent that?',
    realWorldContext: "A picture has a size of its own, which the browser learns only when the file arrives. CSS has to keep room for it, and decide what happens when the shape of the picture and the shape of the box don't match.",
    previewVisualizationId: 'JSNotebook',
  },
  intuition: {
    prose: [
      `### Replaced elements

\`<img>\`, \`<video>\`, \`<iframe>\` and \`<canvas>\` are **replaced elements**: what they show comes from elsewhere. They have a natural size and a natural ratio. If you set only the width, the height follows from the ratio.`,
      `### Keep the room free

Write the real size into the HTML: \`<img src="cat.jpg" width="1200" height="800" alt="…">\`. Together with

\`\`\`css
img { max-width: 100%; height: auto; }
\`\`\`

the browser knows the ratio, 3 to 2, before the file arrives. It keeps the right height free, and nothing jumps.

For other boxes there is \`aspect-ratio: 16 / 9\`. The box gets its height from its width. It is a wish: if the content needs more, the box grows.`,
      `### When the shapes don't match

\`object-fit\` says how a picture fits in its box:

| Value | What happens |
|---|---|
| \`fill\` (initial) | stretched to fit, so it may look squashed |
| \`contain\` | all of it can be seen; empty strips are left |
| \`cover\` | the box is full; part of the picture is cut off |
| \`scale-down\` | like \`contain\`, but never enlarged |

\`object-position: top\` chooses which part stays. For portraits that is better than the middle.`,
      `### Filters and clipping

- \`filter: grayscale(1) brightness(1.1)\` changes the picture, step by step in that order.
- \`backdrop-filter: blur(8px)\` changes what is **behind** the element, as with frosted glass.
- \`clip-path: circle(50%)\` cuts out a shape. What is cut off can't be clicked either.

The layout doesn't change with any of them: the box keeps its size and place.`,
    ],
    callouts: [
      {
        type: 'strategy',
        title: 'The right file for the screen',
        body: 'CSS makes a picture smaller on the screen, but the whole file is still downloaded. `srcset` and `sizes` in the HTML let the browser choose a small file for a small screen. Add `loading="lazy"` for pictures further down, and never for the large one at the top.',
      },
    ],
    visualizations: [
      {
        id: 'JSNotebook',
        title: 'Try it: Pictures: object-fit, aspect-ratio, filters and clipping',
        props: {
          lesson: {
            title: 'Pictures: object-fit, aspect-ratio, filters and clipping',
            subtitle: 'Decide what each page will show, then run it. Solve the challenge at the end.',
            cells: [
              {
                id: 1,
                type: 'js',
                plainPage: true,
                instruction: `### Three ways to fit

**Predict first:** the drawing is a circle in a square. What becomes of the circle in each of the three wide boxes?`,
                explanation: `- **fill**: the circle becomes an ellipse.
- **contain**: a whole circle, with empty strips to the left and right.
- **cover**: the yellow fills the box, and the circle is cut off at the top and bottom.`,
                html: `<img class="a" alt="" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='100'%3E%3Crect width='100' height='100' fill='gold'/%3E%3Ccircle cx='50' cy='50' r='45' fill='steelblue'/%3E%3C/svg%3E">
<img class="b" alt="" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='100'%3E%3Crect width='100' height='100' fill='gold'/%3E%3Ccircle cx='50' cy='50' r='45' fill='steelblue'/%3E%3C/svg%3E">
<img class="c" alt="" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='100'%3E%3Crect width='100' height='100' fill='gold'/%3E%3Ccircle cx='50' cy='50' r='45' fill='steelblue'/%3E%3C/svg%3E">`,
                css: `img { width: 160px; height: 80px; outline: 1px solid gray; }

.a { object-fit: fill; }
.b { object-fit: contain; }
.c { object-fit: cover; }`,
                outputHeight: 110,
              },
              {
                id: 'challenge',
                type: 'challenge',
                plainPage: true,
                instruction: `### A gallery that stands still

1. Both frames are as wide as their column and have the ratio **4 to 3**, with or without a picture in them.
2. The picture fills its frame without being squashed, and its **top** stays in view.
3. The portrait is cut into a circle with \`clip-path\`, at 80px by 80px.`,
                html: `<div class="grid">
  <div class="frame"><img class="photo" alt="" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='200'%3E%3Crect width='100' height='200' fill='lightblue'/%3E%3Ccircle cx='50' cy='35' r='25' fill='tomato'/%3E%3C/svg%3E"></div>
  <div class="frame"></div>
</div>
<div class="portrait"></div>`,
                css: `.grid { display: grid; grid-template-columns: 160px 160px; gap: 10px; }
.frame { background: whitesmoke; outline: 1px solid gray; }
.photo { display: block; width: 100%; }
.portrait { width: 80px; height: 80px; margin-top: 12px; background: gold; }`,
                solutionCss: `.grid { display: grid; grid-template-columns: 160px 160px; gap: 10px; align-items: start; }
.frame { background: whitesmoke; outline: 1px solid gray; aspect-ratio: 4 / 3; overflow: hidden; }
.photo { display: block; width: 100%; height: 100%; object-fit: cover; object-position: top; }
.portrait { width: 80px; height: 80px; margin-top: 12px; background: gold; clip-path: circle(50%); }`,
                outputHeight: 260,
                checks: [
                  {
                    label: 'Both frames are 160px by 120px',
                    test: () => [...document.querySelectorAll('.frame')].every((f) => f.offsetWidth === 160 && f.offsetHeight === 120),
                  },
                  {
                    label: 'The picture fills its frame',
                    test: ({ $ }) => $('.photo').offsetWidth === 160 && $('.photo').offsetHeight === 120,
                  },
                  {
                    label: "It isn't squashed, and shows its top",
                    test: ({ style }) => style('.photo').objectFit === 'cover' && / 0(%|px)$/.test(style('.photo').objectPosition),
                  },
                  {
                    label: 'The portrait is cut into a circle',
                    test: ({ style }) => style('.portrait').clipPath.startsWith('circle') && style('.portrait').width === '80px',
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
      `### A number for the jumping

Browsers measure how much a page jumps: **Cumulative Layout Shift**. It is the share of the screen that moved, times how far it moved, added up. Below 0.1 counts as good. The usual culprits are pictures without a size, advertisements that arrive late, and fonts that change.

### A minimum that gets in the way

A flex or grid item with a picture in it is at least as large as the picture, because its minimum size is \`auto\`. If a frame with \`aspect-ratio\` gets too high, \`min-height: 0\` on the frame or \`overflow: hidden\` helps.

### Filters have side effects

An element with a \`filter\` starts a stacking context, and becomes the containing block for \`position: fixed\` elements inside it. Blurring a large area costs much painting, so don't animate it.`,
    ],
    callouts: [],
    visualizations: [],
  },
  spiral: {
    futureLinks: [
      'Next: variables in CSS, and how they are handed down.',
    ],
  },
  quiz: [
    {
      id: 'css-masterclass-advanced-002-replaced-elements-aspect-ratios-object-fitting-visual-effects-quiz-1',
      type: 'choice',
      text: 'Why put `width` and `height` into the HTML of an image?',
      options: [
        'The browser can keep the right room free',
        'The file gets smaller',
        "The image can't be resized any more",
        'It is needed for `alt`',
      ],
      answer: 'The browser can keep the right room free',
      hints: [
        'What does the browser know before the file is there?',
      ],
      explanation: 'From the two numbers it knows the ratio before the file arrives.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-002-replaced-elements-aspect-ratios-object-fitting-visual-effects-quiz-2',
      type: 'choice',
      text: 'A photo of a person must fill a square without being squashed. What do you use?',
      options: [
        '`object-fit: cover`',
        '`object-fit: fill`',
        '`object-fit: contain`',
        '`width: 100%; height: 100%` alone',
      ],
      answer: '`object-fit: cover`',
      hints: [
        'Is it allowed to cut something off?',
      ],
      explanation: "It fills the box, and cuts off what doesn't fit. `object-position` chooses what stays.",
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-002-replaced-elements-aspect-ratios-object-fitting-visual-effects-quiz-3',
      type: 'choice',
      text: 'A box has `width: 320px; aspect-ratio: 16 / 9`. How high is it?',
      options: [
        '180px',
        '160px',
        '200px',
        '569px',
      ],
      answer: '180px',
      hints: [
        'One sixteenth of 320 is 20.',
      ],
      explanation: '320 ÷ 16 × 9 = 180.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-002-replaced-elements-aspect-ratios-object-fitting-visual-effects-quiz-4',
      type: 'choice',
      text: 'What does `backdrop-filter: blur(8px)` blur?',
      options: [
        'What is behind the element',
        'The element itself',
        'The text in the element',
        'The whole page',
      ],
      answer: 'What is behind the element',
      hints: [
        'What is a backdrop?',
      ],
      explanation: "For it to be seen, the element's background must let something through.",
      reviewSection: 'intuition',
    },
  ],
  mentalModel: [
    'I can keep a page from jumping while it loads.',
    'I can choose the right `object-fit`.',
    'I can cut a picture into a shape.',
  ],
  checkpoints: [
    'read-intuition',
  ],
}
