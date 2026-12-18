export default {
  id: 'css-masterclass-advanced-002-overflow-clipping-scroll-container-physics-overscroll-behavior',
  slug: 'overflow-clipping-scroll-container-physics-overscroll-behavior',
  chapter: 5,
  order: 2,
  title: 'Overflow and scrolling',
  subtitle: 'Intrinsic Sizing Overflow and Containment',
  tags: ['overflow', 'scroll container', 'overscroll-behavior', 'text-overflow'],
  hook: {
    question: 'You scroll to the end of a list in a side panel, and suddenly the page behind it scrolls. How do you stop that?',
    realWorldContext: "Content that doesn't fit can stick out, be cut off or be scrolled. One property decides, and it has side effects worth knowing.",
    previewVisualizationId: 'JSNotebook',
  },
  intuition: {
    prose: [
      `### Five values

| \`overflow\` | What doesn't fit |
|---|---|
| \`visible\` | sticks out, and nothing makes room for it |
| \`hidden\` | is cut off, but a script can still scroll to it |
| \`clip\` | is cut off, and can't be scrolled at all |
| \`scroll\` | can be scrolled; the scroll bar is always there |
| \`auto\` | can be scrolled; the bar is there when needed |

\`hidden\`, \`scroll\` and \`auto\` make the box a **scroll container**. That matters for \`position: sticky\`: a sticky box sticks to the nearest scroll container, even when nobody can see it scroll.`,
      `### One direction at a time

\`overflow-x\` and \`overflow-y\` set them apart, with a catch: \`visible\` can't be combined with a scrolling value. If you write \`overflow-x: auto\`, then \`overflow-y: visible\` becomes \`auto\` as well. So a row that scrolls sideways also cuts off a menu that hangs out below it.`,
      `### Scrolling goes on to the parent

When a list has reached its end, the browser passes the rest of the movement to the next scroll container outside. That is called **scroll chaining**. \`overscroll-behavior: contain\` stops it at this box.

Keep the place of the scroll bar free with \`scrollbar-gutter: stable\`. Then the content doesn't jump when the bar appears.`,
      `### Cutting text with three dots

It takes three declarations together, on a box with a limited width:

\`\`\`css
white-space: nowrap;     /* one line */
overflow: hidden;        /* cut what doesn't fit */
text-overflow: ellipsis; /* … and show it */
\`\`\``,
    ],
    callouts: [
      {
        type: 'warning',
        title: 'Can everyone scroll it?',
        body: 'A person who uses the keyboard can only scroll a box that can get the focus. If there are no links or buttons in it, add `tabindex="0"`, with a `role="region"` and an `aria-label` that says what it is.',
      },
    ],
    visualizations: [
      {
        id: 'JSNotebook',
        title: 'Try it: Overflow and scrolling',
        props: {
          lesson: {
            title: 'Overflow and scrolling',
            subtitle: 'Decide what each page will show, then run it. Solve the challenge at the end.',
            cells: [
              {
                id: 1,
                type: 'js',
                plainPage: true,
                instruction: `### What becomes of visible?

**Predict first:** the code asks for \`overflow-x: auto\` and \`overflow-y: visible\`. What does the browser make of it, and is the red label cut off?`,
                explanation: "The browser reports `auto` for **both**, and the label is cut off with a scroll bar of its own. A box can't scroll one way and let things stick out the other way.",
                html: '<div class="box"><div class="wide">wide content</div><span class="label">label</span></div>',
                css: `.box { width: 180px; height: 60px; background: lightblue; overflow-x: auto; overflow-y: visible; }
.wide { width: 300px; height: 30px; }
.label { display: block; height: 60px; width: 60px; background: tomato; }`,
                startCode: `const s = getComputedStyle(document.querySelector(".box"));
console.log("overflow-x:", s.overflowX);
console.log("overflow-y:", s.overflowY);`,
                outputHeight: 150,
              },
              {
                id: 'challenge',
                type: 'challenge',
                plainPage: true,
                instruction: `### A panel that behaves

1. The list should scroll up and down inside its 120px. A scroll bar should show only when needed.
2. At its end, the page behind it must **not** scroll on.
3. Long names stay on one line and end in three dots.`,
                html: `<ul class="list">
  <li>A rather long name that does not fit on one line</li>
  <li>Short name</li>
  <li>Another rather long name that does not fit</li>
  <li>Four</li><li>Five</li><li>Six</li><li>Seven</li>
</ul>
<p>The page goes on here.</p>
<div style="height: 300px"></div>`,
                css: `.list {
  list-style: none;
  margin: 0;
  padding: 0;
  width: 200px;
  height: 120px;
  background: lightblue;
}

.list li {
  padding: 6px;
}`,
                solutionCss: `.list {
  list-style: none;
  margin: 0;
  padding: 0;
  width: 200px;
  height: 120px;
  background: lightblue;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.list li {
  padding: 6px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}`,
                outputHeight: 200,
                checks: [
                  {
                    label: 'The list can be scrolled, and the bar shows only when needed',
                    test: ({ style, $ }) => style('.list').overflowY === 'auto' && $('.list').scrollHeight > $('.list').clientHeight,
                  },
                  {
                    label: 'Scrolling stops at the end of the list',
                    test: ({ style }) => ['contain', 'none'].includes(style('.list').overscrollBehaviorY),
                  },
                  {
                    label: 'Every name is on one line',
                    test: () => [...document.querySelectorAll('.list li')].every((li) => li.clientHeight < 40),
                  },
                  {
                    label: "Names that don't fit end in three dots",
                    test: ({ style }) => style('.list li').textOverflow === 'ellipsis' && style('.list li').overflowX !== 'visible',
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
      `### Several lines, then dots

For a text cut after three lines, all browsers understand this old-looking set:

\`\`\`css
display: -webkit-box;
-webkit-box-orient: vertical;
-webkit-line-clamp: 3;
overflow: hidden;
\`\`\`

The standard \`line-clamp\` is on its way. Cut text only where the whole of it can be reached, for example on the page that the card links to.

### Which way can't you scroll?

In a page that is read from left to right, content that sticks out at the **left** or the **top** can't be reached by scrolling. It is simply lost. So be careful when you centre something in a scroll container with \`justify-content: center\`: if it is too wide, its beginning can't be reached. \`justify-content: safe center\` solves that.`,
    ],
    callouts: [],
    visualizations: [],
  },
  spiral: {
    futureLinks: [
      'Next: scrolling that stops where you want it, and long pages that stay fast.',
    ],
  },
  quiz: [
    {
      id: 'css-masterclass-advanced-002-overflow-clipping-scroll-container-physics-overscroll-behavior-quiz-1',
      type: 'choice',
      text: 'What is the difference between `hidden` and `clip`?',
      options: [
        'A box with `hidden` can still be scrolled by a script',
        '`clip` shows a scroll bar',
        '`hidden` removes the content from the page',
        'There is none',
      ],
      answer: 'A box with `hidden` can still be scrolled by a script',
      hints: [
        'Which of them is still a scroll container?',
      ],
      explanation: "`hidden` makes a scroll container without a bar. `clip` doesn't make one.",
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-002-overflow-clipping-scroll-container-physics-overscroll-behavior-quiz-2',
      type: 'choice',
      text: 'You set `overflow-x: auto`, and a menu that hangs out below is cut off. Why?',
      options: [
        '`overflow-y` became `auto` too',
        'Menus need `z-index`',
        '`overflow-x` also sets the height',
        'The menu is too wide',
      ],
      answer: '`overflow-y` became `auto` too',
      hints: [
        'What does the browser do with `overflow-y: visible` here?',
      ],
      explanation: "`visible` can't be combined with a value that scrolls.",
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-002-overflow-clipping-scroll-container-physics-overscroll-behavior-quiz-3',
      type: 'choice',
      text: 'What does `overscroll-behavior: contain` do?',
      options: [
        'It keeps scrolling from going on to the page behind',
        'It hides the scroll bar',
        'It stops the box from scrolling',
        'It makes scrolling smooth',
      ],
      answer: 'It keeps scrolling from going on to the page behind',
      hints: [
        'What happens at the end of a list without it?',
      ],
      explanation: "The movement ends at this box and isn't handed to the next one outside.",
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-002-overflow-clipping-scroll-container-physics-overscroll-behavior-quiz-4',
      type: 'choice',
      text: '`text-overflow: ellipsis` shows no dots. What is probably missing?',
      options: [
        '`overflow: hidden` and `white-space: nowrap`',
        'A `z-index`',
        'A larger font',
        '`display: flex`',
      ],
      answer: '`overflow: hidden` and `white-space: nowrap`',
      hints: [
        'What has to happen before there is something to replace with dots?',
      ],
      explanation: "The text must stay on one line, and what doesn't fit must be cut. Only then do the dots appear.",
      reviewSection: 'intuition',
    },
  ],
  mentalModel: [
    'I can choose the right `overflow`.',
    'I can keep a panel from scrolling the page.',
    'I can cut a text with three dots.',
  ],
  checkpoints: [
    'read-intuition',
  ],
}
