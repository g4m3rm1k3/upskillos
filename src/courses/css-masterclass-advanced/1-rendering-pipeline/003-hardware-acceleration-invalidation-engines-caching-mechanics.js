export default {
  id: 'css-masterclass-advanced-003-hardware-acceleration-invalidation-engines-caching-mechanics',
  slug: 'hardware-acceleration-invalidation-engines-caching-mechanics',
  chapter: 1,
  order: 3,
  title: 'Layers, and keeping a change small',
  subtitle: 'Rendering Pipeline',
  tags: ['compositor layers', 'will-change', 'containment', 'animation performance'],
  hook: {
    question: 'Someone tells you to add `will-change: transform` to make a page fast. You add it to every card, and the page gets slower. Why?',
    realWorldContext: 'A layer is like a sheet of clear plastic with part of the page painted on it. Sliding a sheet is quick. But each sheet is a picture in memory, and a hundred sheets have to be stacked again for every frame.',
    previewVisualizationId: 'JSNotebook',
  },
  intuition: {
    prose: [
      `### What a layer is

The browser can paint part of a page onto its own **layer**: a picture kept in the memory of the graphics card. To move or fade that part, the card draws the same picture in another place. Nothing is laid out or painted again.

The browser makes layers by itself, for example for an element whose \`transform\` is being animated. You can ask for one early with \`will-change: transform\`.`,
      `### What a layer costs

A layer needs 4 bytes for each pixel. A picture as large as a full-HD screen takes 1920 × 1080 × 4 ≈ 8 MB, and four times as much on a screen with twice the pixels each way.

So \`will-change\` is a request to spend memory. Use it on the one element that is about to move, and take it away afterwards. On everything, it spends memory on things that stand still.`,
      `### Keeping layout small

Layout can spread: a box that gets higher moves everything below it. The property \`contain\` promises the browser that nothing inside an element affects the outside:

- \`contain: layout\`: the inside can't move anything outside.
- \`contain: paint\`: nothing is drawn outside the box.
- \`contain: content\`: both of these, and the safe choice for most cards and widgets.

\`content-visibility: auto\` goes further. The browser doesn't lay out or paint an element that is off the screen, until it comes close. Give it \`contain-intrinsic-size\` too, a guess at the height, so that the scroll bar doesn't jump.`,
    ],
    callouts: [
      {
        type: 'misconception',
        title: '`translateZ(0)` is not a speed button',
        body: 'Old articles add `transform: translateZ(0)` to force a layer. It costs the same memory as `will-change`, and it also makes a new stacking context, which can change what is drawn on top. Measure first in the Performance panel.',
      },
    ],
    visualizations: [
      {
        id: 'JSNotebook',
        title: 'Try it: Layers, and keeping a change small',
        props: {
          lesson: {
            title: 'Layers, and keeping a change small',
            subtitle: 'Decide what each page will show, then run it. Solve the challenge at the end.',
            cells: [
              {
                id: 1,
                type: 'js',
                plainPage: true,
                instruction: `### A promise to the browser

**Predict first:** the green label hangs 20px out of its card. What happens to it in the card with \`contain: paint\`?`,
                explanation: 'The half that hangs out is **cut off**. With `contain: paint` you promise that nothing is drawn outside the card, and the browser holds you to it. In return, it can skip the whole card when the card is off the screen.',
                html: `<div class="card"><span class="label">label</span></div>
<div class="card contained"><span class="label">label</span></div>`,
                css: `.card { float: left; position: relative; width: 120px; height: 60px; margin: 30px; background: lightblue; }
.label { position: absolute; top: -20px; left: 10px; background: lightgreen; height: 40px; }

.contained { contain: paint; }`,
                outputHeight: 180,
              },
              {
                id: 'challenge',
                type: 'challenge',
                plainPage: true,
                instruction: `### An animation that needs no layout

The ball slides and fades by changing \`left\` and \`width\`, so every frame needs a layout. Give the same kind of movement using only \`transform\` and \`opacity\`. The ball should still end 200px to the right.`,
                html: '<div class="track"><div class="ball"></div></div>',
                css: `.track { height: 60px; }
.ball {
  position: relative;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: tomato;
  animation: slide 1.5s infinite alternate;
}

@keyframes slide {
  from { left: 0; width: 40px; }
  to   { left: 200px; width: 20px; }
}`,
                solutionCss: `.track { height: 60px; }
.ball {
  position: relative;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: tomato;
  animation: slide 1.5s infinite alternate;
}

@keyframes slide {
  from { transform: translateX(0); opacity: 1; }
  to   { transform: translateX(200px); opacity: 0.4; }
}`,
                outputHeight: 100,
                checks: [
                  {
                    label: 'The ball is still animated',
                    test: ({ $ }) => $('.ball').getAnimations().length === 1,
                  },
                  {
                    label: 'The animation changes only `transform` and `opacity`',
                    test: ({ $ }) => $('.ball').getAnimations()[0].effect.getKeyframes().every((frame) => !Object.keys(frame).some((key) => !['offset', 'easing', 'composite', 'computedOffset', 'transform', 'opacity'].includes(key))),
                  },
                  {
                    label: 'It ends 200px to the right',
                    test: ({ $ }) => $('.ball').getAnimations()[0].effect.getKeyframes().at(-1).transform.includes('200px'),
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
      `### What the browser recalculates

When you add a class to an element, the browser doesn't restyle the whole page. It keeps a list of which classes, ids and attributes the selectors mention, and marks only the elements that a change could affect. That is called **style invalidation**.

It is the reason why the length of a selector hardly matters today, while the place of a change does. A class toggled on \`<body>\` can affect every element that a \`.dark …\` rule could match. The same class on one card affects that card.

### Finding the layers

In Chrome, open DevTools, then *More tools → Layers*. It lists each layer with its size in memory and the reason it exists. *Rendering → Paint flashing* shows in green what is painted again as you use the page.`,
    ],
    callouts: [],
    visualizations: [],
  },
  spiral: {
    futureLinks: [
      'Next: how to read the language itself.',
    ],
  },
  quiz: [
    {
      id: 'css-masterclass-advanced-003-hardware-acceleration-invalidation-engines-caching-mechanics-quiz-1',
      type: 'choice',
      text: 'What does a layer cost?',
      options: [
        'Memory for its pixels',
        'A layout on every frame',
        'A new request to the server',
        'Nothing',
      ],
      answer: 'Memory for its pixels',
      hints: [
        'What does the graphics card have to keep?',
      ],
      explanation: 'A layer is a stored picture: 4 bytes for each pixel.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-003-hardware-acceleration-invalidation-engines-caching-mechanics-quiz-2',
      type: 'choice',
      text: 'Where is `will-change: transform` a good idea?',
      options: [
        'On a panel that is about to slide in',
        'On every element, with `*`',
        'On text that never moves',
        'On `<html>`',
      ],
      answer: 'On a panel that is about to slide in',
      hints: [
        'Which of these is going to move?',
      ],
      explanation: 'It prepares one element for a movement that is coming. On things that stand still it only uses memory.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-003-hardware-acceleration-invalidation-engines-caching-mechanics-quiz-3',
      type: 'choice',
      text: 'What do you promise with `contain: layout`?',
      options: [
        'Nothing inside moves anything outside',
        'The element never changes its size',
        'The element is never repainted',
        'The children have no margins',
      ],
      answer: 'Nothing inside moves anything outside',
      hints: [
        'Who benefits from the promise: the inside or the outside?',
      ],
      explanation: 'So when something inside changes, the browser can leave the rest of the page alone.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-003-hardware-acceleration-invalidation-engines-caching-mechanics-quiz-4',
      type: 'choice',
      text: 'Which animation can run without layout or paint?',
      options: [
        '`opacity` from 0 to 1',
        '`height` from 0 to 100px',
        '`left` from 0 to 100px',
        '`margin` from 0 to 10px',
      ],
      answer: '`opacity` from 0 to 1',
      hints: [
        'Which one changes no size and no place?',
      ],
      explanation: 'The graphics card can draw a finished layer more or less see-through. The others change sizes or places.',
      reviewSection: 'intuition',
    },
  ],
  mentalModel: [
    'I can say what a layer is and what it costs.',
    'I can write an animation that needs no layout.',
    'I know what I promise with `contain`.',
  ],
  checkpoints: [
    'read-intuition',
  ],
}
