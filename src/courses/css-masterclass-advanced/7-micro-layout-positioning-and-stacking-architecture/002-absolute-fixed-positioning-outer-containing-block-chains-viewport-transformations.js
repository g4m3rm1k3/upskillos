export default {
  id: 'css-masterclass-advanced-002-absolute-fixed-positioning-outer-containing-block-chains-viewport-transformations',
  slug: 'absolute-fixed-positioning-outer-containing-block-chains-viewport-transformations',
  chapter: 7,
  order: 2,
  title: 'Absolute and fixed positioning',
  subtitle: 'Micro Layout Positioning and Stacking Architecture',
  tags: ['position', 'absolute', 'fixed', 'inset', 'anchor positioning'],
  hook: {
    question: 'What is the difference between `inset: 0` and `width: 100%; height: 100%`, when both seem to fill the card?',
    realWorldContext: 'An absolute box gives up its place among the others. In exchange you may put it anywhere, and pin it to one, two, three or four sides.',
    previewVisualizationId: 'JSNotebook',
  },
  intuition: {
    prose: [
      `### Out of the flow

\`position: absolute\` and \`fixed\` take a box out of the flow. The others are laid out as if it weren't there. The box itself becomes a block, and its width shrinks to fit its content.

- \`absolute\` goes by the nearest ancestor with a \`position\`.
- \`fixed\` goes by the window, so it stays when you scroll (unless an ancestor has a \`transform\` or \`filter\`).`,
      `### Pinning to sides

- **No side**: it stays where it would have been, but takes no room.
- **One side**: \`right: 10px\` puts its right edge 10px from the right. The width fits the content.
- **Two opposite sides**: with \`left: 0; right: 0\` and no width, it stretches from edge to edge.
- **Two opposite sides and a width**: something is left over. \`margin: auto\` shares it out, so the box is **centred**.

That last one gives a way to centre a box whose size you don't know:

\`\`\`css
.dialog { position: absolute; inset: 0; margin: auto; width: fit-content; height: fit-content; }
\`\`\``,
      `### The answer to the question

\`inset: 0\` fits the box **with** its padding and border between the four sides. \`width: 100%; height: 100%\` gives those 100% to the content if \`box-sizing\` is \`content-box\`, so padding makes it stick out. And if the box has no \`top\` or \`left\`, it also begins wherever it happens to be.`,
    ],
    callouts: [
      {
        type: 'strategy',
        title: 'Dialogs: use the element',
        body: 'For a dialog, use `<dialog>` with `showModal()`. The browser centres it, puts it above everything else, keeps the Tab key inside and closes it with Esc. You would have to build all of that yourself with `position: fixed`.',
      },
    ],
    visualizations: [
      {
        id: 'JSNotebook',
        title: 'Try it: Absolute and fixed positioning',
        props: {
          lesson: {
            title: 'Absolute and fixed positioning',
            subtitle: 'Decide what each page will show, then run it. Solve the challenge at the end.',
            cells: [
              {
                id: 1,
                type: 'js',
                plainPage: true,
                instruction: `### Two ways to cover a card

**Predict first:** both covers have 10px of padding. Which one sticks out, and by how much?`,
                explanation: 'The first is **160 by 90**: 100% of the card plus the padding on both sides, so it sticks out by 20px to the right and below. The second is **140 by 70**. With all four sides given and no width, the browser works out the width that fits, padding included.',
                html: `<div class="card"><div class="cover a">100%</div></div>
<div class="card"><div class="cover b">inset: 0</div></div>`,
                css: `.card { position: relative; float: left; width: 140px; height: 70px; margin: 10px 40px 10px 10px; outline: 3px solid steelblue; }
.cover { position: absolute; padding: 10px; background: rgb(255 99 71 / 0.5); }

.a { top: 0; left: 0; width: 100%; height: 100%; }
.b { inset: 0; }`,
                startCode: `for (const cover of document.querySelectorAll(".cover")) {
  console.log(cover.textContent, "is", cover.offsetWidth, "by", cover.offsetHeight);
}`,
                outputHeight: 130,
              },
              {
                id: 'challenge',
                type: 'challenge',
                plainPage: true,
                instruction: `### A dialog in the middle

1. The dark cover lies over the **whole** window and stays there when the page scrolls.
2. The dialog, 200px wide, stands **in the middle** of the cover, both ways. It may get higher when its text does.
3. The × is in the top right corner **of the dialog**, 6px from both edges.`,
                html: `<div class="cover">
  <div class="dialog">
    <button class="close" aria-label="Close">×</button>
    <p>Do you want to save?</p>
  </div>
</div>
<p>The page behind</p>
<div style="height: 500px"></div>`,
                css: `.cover { background: rgb(0 0 0 / 0.5); }

.dialog { width: 200px; padding: 10px; background: white; }

.close { width: 24px; height: 24px; }`,
                solutionCss: `.cover { background: rgb(0 0 0 / 0.5); position: fixed; inset: 0; display: grid; place-items: center; }

.dialog { width: 200px; padding: 10px; background: white; position: relative; }

.close { width: 24px; height: 24px; position: absolute; top: 6px; right: 6px; }`,
                outputHeight: 220,
                checks: [
                  {
                    label: 'The cover fills the window',
                    test: ({ box, style }) => style('.cover').position === 'fixed' && box('.cover').top === 0 && box('.cover').left === 0 && Math.abs(box('.cover').width - document.documentElement.clientWidth) < 1 && box('.cover').height === innerHeight,
                  },
                  {
                    label: 'The dialog is in the middle, both ways',
                    test: ({ box }) => { const c = box('.cover'), d = box('.dialog'); return Math.abs((d.left + d.right) - (c.left + c.right)) < 2 && Math.abs((d.top + d.bottom) - (c.top + c.bottom)) < 2 },
                  },
                  {
                    label: 'The × is 6px from the top and the right edge of the dialog',
                    test: ({ box }) => box('.close').top - box('.dialog').top === 6 && box('.dialog').right - box('.close').right === 6,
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
      `### A menu beside its button

A menu should open next to its button, and on the other side if there is no room. For years that took a script. With **anchor positioning** CSS can do it:

\`\`\`css
.button { anchor-name: --menu-button; }
.menu {
  position: absolute;
  position-anchor: --menu-button;
  position-area: bottom;
  position-try-fallbacks: flip-block;
}
\`\`\`

Support is recent, so check it first. Elsewhere, put the button and the menu in a wrapper with \`position: relative\` and use \`top: 100%\`.

### 100% of what?

For an absolute box, percentages go by the **padding box** of the containing block: the content and its padding. For a box in the flow, they go by the content box alone. So an absolute child with \`width: 100%\` is wider than a static child with \`width: 100%\` in the same padded card.`,
    ],
    callouts: [],
    visualizations: [],
  },
  spiral: {
    futureLinks: [
      'Next: boxes that stay in view while their section does.',
    ],
  },
  quiz: [
    {
      id: 'css-masterclass-advanced-002-absolute-fixed-positioning-outer-containing-block-chains-viewport-transformations-quiz-1',
      type: 'choice',
      text: 'An absolute box has `left: 0; right: 0` and no width. How wide is it?',
      options: [
        'As wide as its containing block',
        'As wide as its text',
        '0px',
        'As wide as the window, always',
      ],
      answer: 'As wide as its containing block',
      hints: [
        'What is the only width that satisfies both?',
      ],
      explanation: 'It is pinned to both sides, so it stretches between them.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-002-absolute-fixed-positioning-outer-containing-block-chains-viewport-transformations-quiz-2',
      type: 'choice',
      text: 'The same box also gets `width: 200px; margin: auto`. Where is it?',
      options: [
        'In the middle',
        'On the left',
        'On the right',
        'Outside the block',
      ],
      answer: 'In the middle',
      hints: [
        'Who gets the space that is left over?',
      ],
      explanation: 'The rest of the width is shared out to the two auto margins.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-002-absolute-fixed-positioning-outer-containing-block-chains-viewport-transformations-quiz-3',
      type: 'choice',
      text: 'An absolute box has neither `top` nor `left` nor the other two. Where does it appear?',
      options: [
        'Where it would have been in the flow',
        'In the top left corner of the page',
        'In the top left corner of the parent',
        'Nowhere',
      ],
      answer: 'Where it would have been in the flow',
      hints: [
        'What does `auto` mean for all four sides?',
      ],
      explanation: 'It keeps its place, but takes no room there.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-002-absolute-fixed-positioning-outer-containing-block-chains-viewport-transformations-quiz-4',
      type: 'choice',
      text: 'What does `<dialog>` with `showModal()` do for you?',
      options: [
        'It keeps the Tab key inside and puts it above all else',
        'It saves the form',
        'It loads the content later',
        'It only adds a border',
      ],
      answer: 'It keeps the Tab key inside and puts it above all else',
      hints: [
        'What would you otherwise have to write in JavaScript?',
      ],
      explanation: 'It goes into the top layer, so no `z-index` is needed.',
      reviewSection: 'intuition',
    },
  ],
  mentalModel: [
    'I can stretch, pin and centre an absolute box.',
    'I know what `fixed` is measured from.',
    'I use `<dialog>` for dialogs.',
  ],
  checkpoints: [
    'read-intuition',
  ],
}
