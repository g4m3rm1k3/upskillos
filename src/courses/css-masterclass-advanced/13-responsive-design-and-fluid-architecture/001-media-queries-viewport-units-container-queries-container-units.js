export default {
  id: 'css-masterclass-advanced-001-media-queries-viewport-units-container-queries-container-units',
  slug: 'media-queries-viewport-units-container-queries-container-units',
  chapter: 13,
  order: 1,
  title: 'Media queries and container queries',
  subtitle: 'Responsive Design and Fluid Architecture',
  tags: ['media queries', 'container queries', 'viewport units', 'cqi'],
  hook: {
    question: "A card looks good in the wide middle of the page. In the narrow side column of the same page it falls apart. Why can't a media query help?",
    realWorldContext: "A media query asks how wide the window is. But a card doesn't live in the window. It lives in a column. Since 2023, it can ask about the column.",
    previewVisualizationId: 'JSNotebook',
  },
  intuition: {
    prose: [
      `### Asking about the window

\`\`\`css
.page { display: block; }

@media (width >= 700px) {
  .page { display: grid; grid-template-columns: 200px 1fr; }
}
\`\`\`

Start with the rules for a **small** screen and add to them for larger ones. The small layout is usually the simpler one, so you write less, and nothing has to be undone.

Choose the limit where **your content** gets too tight, not at the width of some phone. There are too many phones.`,
      `### Asking about other things

- \`(hover: hover)\`: is there a mouse? On a phone, a \`:hover\` sticks after a tap.
- \`(pointer: coarse)\`: is it a finger? Then make buttons larger.
- \`(prefers-color-scheme: dark)\`, \`(prefers-reduced-motion: reduce)\`: what does this person want?
- \`print\`: is it going to paper?`,
      `### Asking about the container

\`\`\`css
.column { container-type: inline-size; }

@container (width >= 400px) {
  .card { display: flex; }
}
\`\`\`

Two parts are needed: an element that says "you may ask about my width", and the question. The card then asks its **nearest** such ancestor.

The same card can now be wide in the middle and narrow at the side, on one and the same screen.`,
      `### A rule that surprises everyone

An element **can't ask about itself**. If \`.card\` has \`container-type\`, then \`@container\` rules count for what is *in* the card, not for the card. Otherwise there would be a circle: the card is wide, so it gets narrow, so it gets wide. So put a wrapper around it, or let the column be the container.`,
    ],
    callouts: [
      {
        type: 'strategy',
        title: 'Which one when?',
        body: `- The frame of the **page** (how many columns, where the menu goes): \`@media\`.
- The inside of a **component** (a card, a form, a player): \`@container\`.
- What the **device or the person** needs (mouse, dark, motion): \`@media\`.`,
      },
    ],
    visualizations: [
      {
        id: 'JSNotebook',
        title: 'Try it: Media queries and container queries',
        props: {
          lesson: {
            title: 'Media queries and container queries',
            subtitle: 'Decide what each page will show, then run it. Solve the challenge at the end.',
            cells: [
              {
                id: 1,
                type: 'js',
                plainPage: true,
                instruction: `### Two cards, one window

**Predict first:** the two cards have the same HTML and the same rules. Why do they look different?`,
                explanation: "Each card asks **its own column**. The first is 320px wide, so the rules in `@container` count and the parts stand side by side. The second is 140px wide, and they don't. No media query could tell the two apart: the window is the same.",
                html: `<div class="column wide"><div class="card"><b></b><p>A card</p></div></div>
<div class="column narrow"><div class="card"><b></b><p>A card</p></div></div>`,
                css: `.column { container-type: inline-size; margin-bottom: 10px; outline: 1px dashed gray; }
.wide { width: 320px; }
.narrow { width: 140px; }

.card { background: whitesmoke; }
.card b { display: block; height: 40px; background: steelblue; }

@container (width >= 250px) {
  .card { display: flex; gap: 10px; }
  .card b { width: 80px; }
}`,
                outputHeight: 190,
              },
              {
                id: 'challenge',
                type: 'challenge',
                plainPage: true,
                instruction: `### A product that fits anywhere

Make the product fit its place.

1. Both \`.slot\` elements can be asked about their width.
2. Where there are **at least 300px**, the picture and the text stand side by side, and the picture is 100px wide.
3. Otherwise they stand one below the other, and the picture is as wide as the product.`,
                html: `<div class="slot" id="big"><article class="product"><div class="pic"></div><div class="text">Desk lamp</div></article></div>
<div class="slot" id="small"><article class="product"><div class="pic"></div><div class="text">Desk lamp</div></article></div>`,
                css: `#big { width: 360px; }
#small { width: 180px; }
.slot { margin-bottom: 10px; outline: 1px dashed gray; }

.pic { height: 50px; background: gold; }
.text { background: lightblue; }
`,
                solutionCss: `#big { width: 360px; }
#small { width: 180px; }
.slot { margin-bottom: 10px; outline: 1px dashed gray; container-type: inline-size; }

.pic { height: 50px; background: gold; }
.text { background: lightblue; }

@container (width >= 300px) {
  .product { display: flex; }
  .pic { width: 100px; }
}`,
                outputHeight: 200,
                checks: [
                  {
                    label: 'In the wide slot, the text is beside the picture',
                    test: ({ box }) => box('#big .text').left >= box('#big .pic').right - 1 && box('#big .pic').width === 100,
                  },
                  {
                    label: 'In the narrow slot, it is below the picture',
                    test: ({ box }) => box('#small .text').top >= box('#small .pic').bottom - 1 && box('#small .pic').width === 180,
                  },
                  {
                    label: 'The narrow slot changes when it gets 320px',
                    test: ({ $, box }) => { $('#small').style.width = '320px'; const ok = box('#small .text').left >= box('#small .pic').right - 1; $('#small').style.width = ''; return ok },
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
      `### Units for the window and the container

| Unit | 1 of it is |
|---|---|
| \`vw\`, \`vh\` | 1% of the width or height of the window |
| \`svh\`, \`lvh\`, \`dvh\` | the same, with the bars of a phone's browser showing, hidden, or as they are now |
| \`cqi\` | 1% of the width of the container |

On a phone, \`100vh\` is the height **without** the address bar, so the bottom of such a page is hidden at first. Use \`100svh\` if everything must be visible at once.

### What \`container-type\` costs

\`inline-size\` tells the browser that the width of this element doesn't depend on its content. So an element that would shrink to fit its content collapses to 0px. Use it on elements that get their width from outside: blocks, grid cells, stretched flex items.

### With a name

\`container: sidebar / inline-size\` gives it a name, and \`@container sidebar (width < 300px)\` asks that one and skips any nearer ones. There are also **style queries**: \`@container style(--variant: compact)\`.`,
    ],
    callouts: [],
    visualizations: [],
  },
  spiral: {
    futureLinks: [
      'Next: sizes that grow smoothly, with no limits to choose.',
    ],
  },
  quiz: [
    {
      id: 'css-masterclass-advanced-001-media-queries-viewport-units-container-queries-container-units-quiz-1',
      type: 'choice',
      text: 'What does `@container (width >= 400px)` ask about?',
      options: [
        'The nearest ancestor with a `container-type`',
        'The window',
        'The element itself',
        'The screen of the device',
      ],
      answer: 'The nearest ancestor with a `container-type`',
      hints: [
        'Can an element ask about itself?',
      ],
      explanation: 'That is why the same card can look different twice on one page.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-001-media-queries-viewport-units-container-queries-container-units-quiz-2',
      type: 'choice',
      text: 'Where do you begin when you write a page for all screens?',
      options: [
        'With the rules for a small screen',
        'With the rules for a large screen',
        'With a list of phones',
        'With `@media print`',
      ],
      answer: 'With the rules for a small screen',
      hints: [
        'Which layout is the simpler one?',
      ],
      explanation: 'You then add what there is room for, and have nothing to undo.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-001-media-queries-viewport-units-container-queries-container-units-quiz-3',
      type: 'choice',
      text: 'A menu opens on `:hover`. Which query tells you whether that makes sense?',
      options: [
        '`(hover: hover)`',
        '`(width >= 1000px)`',
        '`(orientation: landscape)`',
        '`(min-resolution: 2x)`',
      ],
      answer: '`(hover: hover)`',
      hints: [
        'Does a wide screen always come with a mouse?',
      ],
      explanation: 'A large tablet is wide and still has no mouse.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-001-media-queries-viewport-units-container-queries-container-units-quiz-4',
      type: 'choice',
      text: 'Why does `100vh` cut something off on a phone?',
      options: [
        "It doesn't subtract the address bar",
        "Phones don't know `vh`",
        '`vh` includes the keyboard',
        'It is measured in centimetres',
      ],
      answer: "It doesn't subtract the address bar",
      hints: [
        'What else is on the screen besides the page?',
      ],
      explanation: '`100svh` is the height that is left when the bars are showing.',
      reviewSection: 'intuition',
    },
  ],
  mentalModel: [
    'I can choose between `@media` and `@container`.',
    "I know that an element can't ask about itself.",
    'I start with the small layout.',
  ],
  checkpoints: [
    'read-intuition',
  ],
}
