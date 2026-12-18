export default {
  id: 'css-masterclass-advanced-003-sticky-positioning-mechanics-stacking-context-instantiation-rules-composited-layer-tree-resolution',
  slug: 'sticky-positioning-mechanics-stacking-context-instantiation-rules-composited-layer-tree-resolution',
  chapter: 7,
  order: 3,
  title: 'Sticky positioning',
  subtitle: 'Micro Layout Positioning and Stacking Architecture',
  tags: ['position', 'sticky', 'scroll container', 'z-index'],
  hook: {
    question: 'You write `position: sticky; top: 0` and the header scrolls away all the same. What are the usual reasons?',
    realWorldContext: 'A sticky box is an ordinary box that refuses to leave the screen, for as long as its parent is still there. Almost every sticky problem comes from one of three rules.',
    previewVisualizationId: 'JSNotebook',
  },
  intuition: {
    prose: [
      `### How it works

A sticky box has its normal place in the flow. When scrolling would take it past the line you set (\`top: 0\`), it stays at that line. It is like a relative box whose distance the browser works out again at every step.

Two more things are then true:

- It **never leaves its parent**. When the end of the parent comes up, the parent pushes it away.
- It keeps its room in the flow, so nothing jumps.`,
      `### The three usual reasons

1. **No side is given.** \`position: sticky\` alone does nothing. It needs \`top\`, \`bottom\`, \`left\` or \`right\`.
2. **The parent is too short.** If the parent is exactly as high as the sticky box, there is no room to stick. That happens when the box has a wrapper of its own, and in flex rows, where \`align-items: stretch\` makes a side column as high as the row. Give the item \`align-self: start\`.
3. **An ancestor scrolls, or could.** The box sticks to the nearest ancestor whose \`overflow\` is \`hidden\`, \`auto\` or \`scroll\`. If that ancestor never scrolls, nothing sticks. Use \`overflow: clip\` there instead.`,
      `### Several at once

In a list with a heading for each letter, put every letter in a \`<section>\` of its own. Each heading sticks while its section is in view, and the next one pushes it out. If all the headings share one parent, they pile up at the top, one over the other.`,
    ],
    callouts: [
      {
        type: 'warning',
        title: 'Leave room for the jump',
        body: 'A sticky header covers the target of a link within the page. Add `scroll-padding-top` to `html`, as large as the header. And on a small screen, or with enlarged text, a high sticky header leaves little to read: test it at 400% zoom.',
      },
    ],
    visualizations: [
      {
        id: 'JSNotebook',
        title: 'Try it: Sticky positioning',
        props: {
          lesson: {
            title: 'Sticky positioning',
            subtitle: 'Decide what each page will show, then run it. Solve the challenge at the end.',
            cells: [
              {
                id: 1,
                type: 'js',
                plainPage: true,
                instruction: `### Until where does it stick?

**Predict first:** run it and scroll down. The yellow title is in the first section. What happens to it when the second section comes up?`,
                explanation: 'It sticks to the top until the end of its section reaches it. Then the section takes it along, out of view, and "Second" takes over. A sticky box can\'t leave its parent.',
                html: `<section class="one"><div class="title">First</div></section>
<section class="two"><div class="title">Second</div></section>
<div style="height: 300px"></div>`,
                css: `section { height: 180px; margin-bottom: 10px; background: lightblue; }
.two { background: lightgreen; }

.title { position: sticky; top: 0; background: gold; padding: 6px; }`,
                outputHeight: 200,
              },
              {
                id: 'challenge',
                type: 'challenge',
                plainPage: true,
                instruction: `### Two that don't stick

Neither of these two sticks, and not for the same reason. Repair them.

1. The **head of the table** should stay at the top of the box that scrolls.
2. The **side** should stay 40px from the top of that box, just below the head.

Change the CSS only.`,
                html: `<div class="scroller">
  <div class="head">Head</div>
  <div class="columns">
    <div class="side">Side</div>
    <div class="main">A long text</div>
  </div>
</div>`,
                css: `.scroller { height: 160px; overflow-y: auto; outline: 1px solid gray; }

.head {
  position: sticky;
  height: 30px;
  background: gold;
}

.columns { display: flex; overflow: hidden; }

.side {
  position: sticky;
  top: 40px;
  width: 80px;
  background: lightgreen;
}

.main { height: 600px; flex: 1; background: lightblue; }`,
                solutionCss: `.scroller { height: 160px; overflow-y: auto; outline: 1px solid gray; }

.head {
  position: sticky;
  top: 0;
  height: 30px;
  background: gold;
}

.columns { display: flex; }

.side {
  position: sticky;
  top: 40px;
  align-self: start;
  width: 80px;
  background: lightgreen;
}

.main { height: 600px; flex: 1; background: lightblue; }`,
                outputHeight: 190,
                checks: [
                  {
                    label: 'Scrolled by 200px, the head is still at the top',
                    test: ({ $, box }) => { $('.scroller').scrollTop = 200; const ok = Math.abs(box('.head').top - box('.scroller').top) < 1; $('.scroller').scrollTop = 0; return ok },
                  },
                  {
                    label: 'The side is only as high as its text',
                    test: ({ box }) => box('.side').height < 100,
                  },
                  {
                    label: 'Scrolled by 200px, the side is 40px from the top, just below the head',
                    test: ({ $, box }) => { $('.scroller').scrollTop = 200; const ok = Math.abs(box('.side').top - box('.scroller').top - 40) < 1; $('.scroller').scrollTop = 0; return ok },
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
      `### It starts a stacking context

A sticky box always starts a stacking context, with or without a \`z-index\`. It is drawn above ordinary boxes that aren't positioned, but below a later box with a \`position\`. Give a sticky header a \`z-index\`.

### Is it stuck now?

To add a shadow only while the header is stuck, the newest browsers have a container query: \`@container scroll-state(stuck: top)\`. Until that works everywhere, put an empty element above the header and watch it with an \`IntersectionObserver\`: when it is out of view, the header is stuck.

### In tables

\`th { position: sticky; top: 0 }\` works on the cells. With \`border-collapse: collapse\` the borders belong to the table and scroll away; use \`border-collapse: separate; border-spacing: 0\`, or a \`box-shadow\` as the line.`,
    ],
    callouts: [],
    visualizations: [],
  },
  spiral: {
    futureLinks: [
      'Next: colour: what the numbers mean.',
    ],
  },
  quiz: [
    {
      id: 'css-masterclass-advanced-003-sticky-positioning-mechanics-stacking-context-instantiation-rules-composited-layer-tree-resolution-quiz-1',
      type: 'choice',
      text: '`position: sticky` without `top`, `bottom`, `left` or `right` …',
      options: [
        'does not stick',
        'sticks to the top',
        'is an error',
        'behaves like `fixed`',
      ],
      answer: 'does not stick',
      hints: [
        'Where should it stop?',
      ],
      explanation: "The browser doesn't know at which line it should stop.",
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-003-sticky-positioning-mechanics-stacking-context-instantiation-rules-composited-layer-tree-resolution-quiz-2',
      type: 'choice',
      text: 'When does a sticky box scroll away after all?',
      options: [
        'When its parent leaves the screen',
        'After one screen',
        'Never',
        'When it meets a link',
      ],
      answer: 'When its parent leaves the screen',
      hints: [
        'What limits its movement?',
      ],
      explanation: "It can't leave its parent.",
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-003-sticky-positioning-mechanics-stacking-context-instantiation-rules-composited-layer-tree-resolution-quiz-3',
      type: 'choice',
      text: "A side column in a flex row doesn't stick. What is the likely reason?",
      options: [
        'It was stretched to the height of the row',
        "Sticky doesn't work in flex",
        'It has a `gap`',
        'It is too narrow',
      ],
      answer: 'It was stretched to the height of the row',
      hints: [
        'How high is a flex item when you say nothing about it?',
      ],
      explanation: 'A box as high as its parent has no room to move. `align-self: start` helps.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-003-sticky-positioning-mechanics-stacking-context-instantiation-rules-composited-layer-tree-resolution-quiz-4',
      type: 'choice',
      text: 'What can an `overflow: hidden` on an ancestor do?',
      options: [
        'It becomes the box that the sticky element goes by',
        'Nothing',
        'It makes the element `fixed`',
        'It removes the `top`',
      ],
      answer: 'It becomes the box that the sticky element goes by',
      hints: [
        'Which values of `overflow` make a scroll container?',
      ],
      explanation: '`hidden` makes a scroll container, even though there is no scroll bar.',
      reviewSection: 'intuition',
    },
  ],
  mentalModel: [
    "I can name the three usual reasons why a box doesn't stick.",
    'I can make headings that take over from each other.',
    'I leave room for links that jump under a sticky header.',
  ],
  checkpoints: [
    'read-intuition',
  ],
}
