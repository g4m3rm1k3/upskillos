export default {
  id: 'css-masterclass-advanced-001-normal-flow-relative-positioning-in-flow-offsets-containing-block-traps',
  slug: 'normal-flow-relative-positioning-in-flow-offsets-containing-block-traps',
  chapter: 7,
  order: 1,
  title: 'Relative positioning, and why top: 50% does nothing',
  subtitle: 'Micro Layout Positioning and Stacking Architecture',
  tags: ['position', 'relative', 'inset', 'normal flow'],
  hook: {
    question: 'You write `top: 50%` with `position: relative`, and nothing moves. With `top: 50px` it does. Why?',
    realWorldContext: 'In the normal flow, every box has a place that follows from the ones before it. `position: relative` keeps that place and moves only the box you see.',
    previewVisualizationId: 'JSNotebook',
  },
  intuition: {
    prose: [
      `### The normal flow

Blocks stand one below the other, and text fills lines from left to right. That is the **normal flow**. An element is in it as long as its \`position\` is \`static\`, \`relative\` or \`sticky\` and it doesn't float.

For a \`static\` element, \`top\`, \`right\`, \`bottom\`, \`left\` and \`z-index\` do nothing. (Flex and grid items are the exception for \`z-index\`.)`,
      `### What \`relative\` does

1. The box gets its place as if nothing had happened.
2. It is then drawn at a distance from that place. \`top: 10px\` means "10px away from my own top edge", so **downwards**.
3. Its neighbours see nothing of it. The old place stays empty.

It also makes the element a starting point: an \`absolute\` box inside it is measured from here. That is what it is used for most, often without any movement at all.`,
      `### When two values disagree

With \`top: 20px; bottom: 50px\`, the box can't do both. For a relative box, \`top\` wins and \`bottom\` is ignored. With \`left\` and \`right\`, \`left\` wins in a text that runs from left to right.`,
      `### Percentages

\`left: 50%\` is half the **width** of the containing block, which is always known. \`top: 50%\` is half its **height**. If that has \`height: auto\`, the height depends on the content, and the browser treats the percentage as \`auto\`: nothing moves.

\`transform: translateY(50%)\` is different. It means half of the **element's own** height, and that is always known by then.`,
    ],
    callouts: [
      {
        type: 'strategy',
        title: 'For small shifts',
        body: 'To move an icon down by 1px so that it looks right beside the text, `position: relative; top: 1px` is fine. For anything that should move during an animation, use `transform`. To make room between boxes, use `margin` or `gap`.',
      },
    ],
    visualizations: [
      {
        id: 'JSNotebook',
        title: 'Try it: Relative positioning, and why top: 50% does nothing',
        props: {
          lesson: {
            title: 'Relative positioning, and why top: 50% does nothing',
            subtitle: 'Decide what each page will show, then run it. Solve the challenge at the end.',
            cells: [
              {
                id: 1,
                type: 'js',
                plainPage: true,
                instruction: `### Does it move?

**Predict first:** the parent has no height of its own. Which of the three boxes move, and how far?`,
                explanation: `- \`top: 50%\` moves **0px**: 50% of a height that isn't known counts as \`auto\`.
- \`left: 50%\` moves **150px** to the right: half of the 300px of the parent.
- \`translateY(50%)\` moves **20px** down: half of its own 40px.`,
                html: `<div class="room">
  <div class="box a">top: 50%</div>
  <div class="box b">left: 50%</div>
  <div class="box c">translateY(50%)</div>
</div>`,
                css: `.room { width: 300px; outline: 1px dashed gray; }
.box { position: relative; width: 130px; height: 40px; background: lightblue; outline: 1px solid steelblue; }

.a { top: 50%; }
.b { left: 50%; }
.c { transform: translateY(50%); }`,
                startCode: `const room = document.querySelector(".room").getBoundingClientRect();
document.querySelectorAll(".box").forEach((box, i) => {
  const r = box.getBoundingClientRect();
  console.log(box.textContent, "moved", r.left - room.left, "right and", r.top - room.top - i * 40, "down");
});`,
                outputHeight: 170,
              },
              {
                id: 'challenge',
                type: 'challenge',
                plainPage: true,
                instruction: `### An icon and a price tag

1. The icon is 2px too high. Move it **down** by 2px without moving the text beside it.
2. The price tag should hang over the top edge of its card: 10px above it and 12px from the right. The card itself must not move, and the tag must take no room in it.`,
                html: `<p class="line"><span class="icon">★</span> <span class="word">Favourite</span></p>
<div class="card">
  <span class="tag">€ 9</span>
  <p class="text">A card</p>
</div>`,
                css: `.line { margin: 0 0 30px; }

.card { width: 180px; height: 60px; background: lightblue; }
.text { margin: 0; }
.tag { width: 40px; height: 20px; background: gold; }`,
                solutionCss: `.line { margin: 0 0 30px; }
.icon { position: relative; top: 2px; }

.card { width: 180px; height: 60px; background: lightblue; position: relative; }
.text { margin: 0; }
.tag { width: 40px; height: 20px; background: gold; position: absolute; top: -10px; right: 12px; }`,
                outputHeight: 140,
                checks: [
                  {
                    label: 'The icon is moved down by 2px',
                    test: ({ style }) => style('.icon').position === 'relative' && (style('.icon').top === '2px' || style('.icon').bottom === '-2px') || /,\s*2\)$/.test(style('.icon').transform),
                  },
                  {
                    label: 'The tag is 10px above the card and 12px from its right edge',
                    test: ({ box }) => box('.card').top - box('.tag').top === 10 && box('.card').right - box('.tag').right === 12,
                  },
                  {
                    label: 'The text of the card starts at the top, as if there were no tag',
                    test: ({ box }) => box('.text').top === box('.card').top,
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
      `### \`inset\` and its directions

\`inset: 10px\` sets all four sides, with the same order as \`margin\`. \`inset-inline-start\` is the side where a line of text begins: left in English, right in Arabic.

For an \`absolute\` box the rule about disagreement is different. With \`left\` and \`right\` both set and \`width: auto\`, the box **stretches** between them. \`position: absolute; inset: 0\` therefore covers the whole containing block.

### It can make the page scroll

A box that is moved to the right with \`left\` still counts for what can be scrolled to. If a page suddenly scrolls sideways, look for a \`relative\` or \`transform\` that moves something over the right edge.`,
    ],
    callouts: [],
    visualizations: [],
  },
  spiral: {
    futureLinks: [
      'Next: boxes that leave the flow altogether.',
    ],
  },
  quiz: [
    {
      id: 'css-masterclass-advanced-001-normal-flow-relative-positioning-in-flow-offsets-containing-block-traps-quiz-1',
      type: 'choice',
      text: 'A box with `position: relative; top: 20px` moves …',
      options: [
        '20px down',
        '20px up',
        'to 20px from the top of the page',
        'not at all',
      ],
      answer: '20px down',
      hints: [
        '20px away from which edge?',
      ],
      explanation: 'The distance is measured from its own top edge inwards, so it goes down.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-001-normal-flow-relative-positioning-in-flow-offsets-containing-block-traps-quiz-2',
      type: 'choice',
      text: 'What happens to the place the box would have had?',
      options: [
        'It stays empty',
        'The next box moves into it',
        'It gets half as high',
        'It moves along',
      ],
      answer: 'It stays empty',
      hints: [
        'Do the neighbours notice the movement?',
      ],
      explanation: 'For its neighbours, the box is still there.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-001-normal-flow-relative-positioning-in-flow-offsets-containing-block-traps-quiz-3',
      type: 'choice',
      text: 'A relative box has `top: 10px; bottom: 40px`. What happens?',
      options: [
        'It moves 10px down',
        'It moves 40px up',
        'It gets 30px higher',
        'It stays where it is',
      ],
      answer: 'It moves 10px down',
      hints: [
        'Can a box of a fixed size do both?',
      ],
      explanation: 'For relative boxes `top` wins, and `bottom` is ignored.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-001-normal-flow-relative-positioning-in-flow-offsets-containing-block-traps-quiz-4',
      type: 'choice',
      text: 'Why do so many cards have `position: relative` and no `top` or `left`?',
      options: [
        'So that absolute children are measured from them',
        'It makes them faster',
        'They would overlap otherwise',
        'Without it they have no margin',
      ],
      answer: 'So that absolute children are measured from them',
      hints: [
        'For whose sake is it there?',
      ],
      explanation: 'An absolute box goes by the nearest ancestor with a `position`.',
      reviewSection: 'intuition',
    },
  ],
  mentalModel: [
    'I can say what `relative` moves and what it leaves.',
    'I can explain why `top: 50%` sometimes does nothing.',
    'I can hang a label over the edge of a card.',
  ],
  checkpoints: [
    'read-intuition',
  ],
}
