export default {
  id: 'css-masterclass-advanced-003-containing-block-architecture-positioned-layout-3d-stacking-contexts',
  slug: 'containing-block-architecture-positioned-layout-3d-stacking-contexts',
  chapter: 4,
  order: 3,
  title: 'Containing blocks and stacking contexts',
  subtitle: 'Box Model and Formatting Contexts',
  tags: ['containing block', 'position', 'z-index', 'stacking context', 'isolation'],
  hook: {
    question: 'Your menu has `z-index: 9999` and still disappears behind a picture with `z-index: 1`. How can 1 beat 9999?',
    realWorldContext: "Two questions come up for every positioned box: measured from where, and in front of what? The answers depend on its ancestors, and often on one you weren't thinking of.",
    previewVisualizationId: 'JSNotebook',
  },
  intuition: {
    prose: [
      `### Measured from where?

The **containing block** is the rectangle that percentages and \`top\`, \`left\` and so on refer to.

| \`position\` | The containing block is |
|---|---|
| \`static\`, \`relative\`, \`sticky\` | the content box of the nearest block around it |
| \`absolute\` | the padding box of the nearest ancestor whose \`position\` is not \`static\` |
| \`fixed\` | the window |

If there is no such ancestor, an absolute box goes by the page itself. That is the usual reason why a label jumps to the corner of the window: someone forgot \`position: relative\` on the card.`,
      `### The exception for \`fixed\`

If an ancestor has a \`transform\`, a \`filter\`, a \`backdrop-filter\` or \`contain: paint\`, that ancestor becomes the containing block for everything inside it, \`fixed\` boxes included. A fixed dialog inside a card that moves with \`transform\` is then stuck to the card.`,
      `### In front of what?

\`z-index\` is not one long list for the whole page. Some elements start a **stacking context**: a group that is drawn as a whole. The numbers inside it are compared only with each other. Afterwards the group as a whole takes its place among its neighbours.

So \`z-index: 9999\` inside a group with \`z-index: 0\` is the highest **in that group**. If the group next to it has \`z-index: 1\`, all of that group is in front.

It is like the pages of two folders on a desk. A page on top of the lower folder is still under the upper folder.`,
      `### What starts a stacking context

- \`position\` other than \`static\` together with a \`z-index\` other than \`auto\`;
- \`position: fixed\` and \`sticky\`, always;
- \`opacity\` below 1, \`transform\`, \`filter\`, \`mix-blend-mode\`;
- a flex or grid item with a \`z-index\`;
- \`isolation: isolate\`, which does this and nothing else.`,
    ],
    callouts: [
      {
        type: 'procedure',
        title: 'When something is hidden behind something else',
        body: `1. Go up from the hidden element until you reach an ancestor that starts a stacking context.
2. Do the same for the element in front.
3. Compare the two groups. Change the number there, not deep inside.`,
      },
    ],
    visualizations: [
      {
        id: 'JSNotebook',
        title: 'Try it: Containing blocks and stacking contexts',
        props: {
          lesson: {
            title: 'Containing blocks and stacking contexts',
            subtitle: 'Decide what each page will show, then run it. Solve the challenge at the end.',
            cells: [
              {
                id: 1,
                type: 'js',
                plainPage: true,
                instruction: `### 9999 against 1

**Predict first:** the red box has \`z-index: 9999\` and the blue one has \`z-index: 1\`. Which is in front?`,
                explanation: '**Blue.** `.group` has a position and a `z-index`, so it starts a stacking context. The 9999 only counts inside it. Outside, the group with 0 stands against the blue box with 1. Take the line `z-index: 0` away, run it again, and red is in front: now both boxes are in the same context.',
                html: `<div class="group">
  <div class="red">9999</div>
</div>
<div class="blue">1</div>`,
                css: `.group { position: relative; z-index: 0; }

.red  { position: absolute; z-index: 9999; left: 20px; top: 20px; width: 120px; height: 60px; background: tomato; }
.blue { position: absolute; z-index: 1; left: 90px; top: 50px; width: 120px; height: 60px; background: lightblue; }`,
                outputHeight: 130,
              },
              {
                id: 'challenge',
                type: 'challenge',
                plainPage: true,
                instruction: `### A badge and a menu

1. The badge belongs in the top right corner of **its card**, 8px from both edges. Now it is in the corner of the page.
2. The menu must be in front of the picture below it. Change the group it is in, and leave its own 9999 alone.`,
                html: `<div class="bar">
  <div class="menu">Menu</div>
</div>
<div class="picture"></div>
<div class="card">A card <span class="badge">3</span></div>`,
                css: `body { margin: 0; }

.bar { position: relative; z-index: 0; height: 30px; background: whitesmoke; }
.menu { position: absolute; z-index: 9999; top: 10px; left: 10px; width: 90px; height: 60px; background: gold; }

.picture { position: relative; z-index: 1; width: 200px; height: 60px; background: lightblue; }

.card { width: 200px; height: 60px; margin-top: 20px; background: lightgreen; }
.badge { position: absolute; top: 8px; right: 8px; width: 20px; height: 20px; background: tomato; }`,
                solutionCss: `body { margin: 0; }

.bar { position: relative; z-index: 2; height: 30px; background: whitesmoke; }
.menu { position: absolute; z-index: 9999; top: 10px; left: 10px; width: 90px; height: 60px; background: gold; }

.picture { position: relative; z-index: 1; width: 200px; height: 60px; background: lightblue; }

.card { position: relative; width: 200px; height: 60px; margin-top: 20px; background: lightgreen; }
.badge { position: absolute; top: 8px; right: 8px; width: 20px; height: 20px; background: tomato; }`,
                outputHeight: 200,
                checks: [
                  {
                    label: 'The badge is 8px from the top and the right edge of the card',
                    test: ({ box }) => box('.badge').top - box('.card').top === 8 && box('.card').right - box('.badge').right === 8,
                  },
                  {
                    label: 'The menu is in front of the picture',
                    test: () => document.elementFromPoint(50, 50)?.className === 'menu',
                  },
                  {
                    label: 'The menu still has its own 9999',
                    test: ({ style }) => style('.menu').zIndex === '9999',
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
      `### The order inside one context

From back to front:

1. the background and border of the element that starts the context;
2. children with a negative \`z-index\`;
3. ordinary blocks, then floats, then text;
4. positioned children with \`z-index: auto\` or \`0\`, in the order of the HTML;
5. children with a positive \`z-index\`.

So a negative \`z-index\` puts a \`::before\` behind the text but still in front of the background of its context. If it disappears entirely, the parent doesn't start a context: give it \`isolation: isolate\`.

### The top layer

A \`<dialog>\` opened with \`showModal()\`, an element with the \`popover\` attribute and a full-screen element go into the **top layer**, above every stacking context on the page. They need no \`z-index\`, and no ancestor can hide them. For new dialogs and menus, use these.`,
    ],
    callouts: [],
    visualizations: [],
  },
  spiral: {
    futureLinks: [
      'Next: sizes that come from the content.',
    ],
  },
  quiz: [
    {
      id: 'css-masterclass-advanced-003-containing-block-architecture-positioned-layout-3d-stacking-contexts-quiz-1',
      type: 'choice',
      text: 'An absolute box measures `top` and `left` from …',
      options: [
        'the nearest ancestor that has a `position`',
        'its direct parent, always',
        'the window, always',
        'the element before it',
      ],
      answer: 'the nearest ancestor that has a `position`',
      hints: [
        'Why do people write `position: relative` on a card without moving it?',
      ],
      explanation: 'Any ancestor with `relative`, `absolute`, `fixed` or `sticky` counts. If there is none, it is the page.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-003-containing-block-architecture-positioned-layout-3d-stacking-contexts-quiz-2',
      type: 'choice',
      text: 'Why can `z-index: 9999` lose against `z-index: 1`?',
      options: [
        'It only counts inside its own stacking context',
        'The largest allowed number is 999',
        'Smaller numbers are in front',
        '`z-index` needs `!important`',
      ],
      answer: 'It only counts inside its own stacking context',
      hints: [
        'Think of pages in two folders.',
      ],
      explanation: "The two groups are compared first, and a child can't leave its group.",
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-003-containing-block-architecture-positioned-layout-3d-stacking-contexts-quiz-3',
      type: 'choice',
      text: 'Which line starts a stacking context and does nothing else?',
      options: [
        '`isolation: isolate`',
        '`position: static`',
        '`display: block`',
        '`overflow: visible`',
      ],
      answer: '`isolation: isolate`',
      hints: [
        'Which one sounds like keeping something apart?',
      ],
      explanation: 'It is the clean way to keep the numbers of a component to itself.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-003-containing-block-architecture-positioned-layout-3d-stacking-contexts-quiz-4',
      type: 'choice',
      text: 'A `position: fixed` dialog scrolls along with a card. What is the likely reason?',
      options: [
        'The card has a `transform`',
        'The card has a border',
        'The dialog has no `z-index`',
        'The page is too long',
      ],
      answer: 'The card has a `transform`',
      hints: [
        'What can make an ancestor the containing block of a fixed box?',
      ],
      explanation: 'A transform makes the card the containing block, even for fixed boxes inside it.',
      reviewSection: 'intuition',
    },
  ],
  mentalModel: [
    'I can say what a position is measured from.',
    'I can find the stacking context that hides an element.',
    'I know when not to use `z-index` at all.',
  ],
  checkpoints: [
    'read-intuition',
  ],
}
