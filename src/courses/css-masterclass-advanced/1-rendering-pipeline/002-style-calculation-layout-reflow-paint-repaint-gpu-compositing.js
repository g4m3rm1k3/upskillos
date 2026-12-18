export default {
  id: 'css-masterclass-advanced-002-style-calculation-layout-reflow-paint-repaint-gpu-compositing',
  slug: 'style-calculation-layout-reflow-paint-repaint-gpu-compositing',
  chapter: 1,
  order: 2,
  title: 'Style, layout, paint, composite',
  subtitle: 'Rendering Pipeline',
  tags: ['layout', 'reflow', 'paint', 'composite', 'transform'],
  hook: {
    question: 'Two buttons slide 40 pixels when you point at them. One is smooth on an old phone and the other stutters. What is the difference?',
    realWorldContext: 'A screen usually shows 60 pictures a second, so the browser has about 16 milliseconds for each. Which CSS property you change decides how much work it must do in that time.',
    previewVisualizationId: 'JSNotebook',
  },
  intuition: {
    prose: [
      `### Four steps to a picture

Each time something changes, the browser goes through up to four steps, always in this order:

1. **Style**: work out which rules apply to each element, and the value of every property.
2. **Layout** (also called *reflow*): work out the size and place of every box.
3. **Paint**: fill in the pixels, such as text, colours, borders and shadows.
4. **Composite**: put the painted layers on top of each other, on the graphics card.

A later step needs the result of the earlier ones. So a change that needs layout also needs paint and composite, while a change that only needs composite can skip the two before it.`,
      `### What each property costs

| You change | Steps needed |
|---|---|
| \`width\`, \`margin\`, \`top\`, \`font-size\` | layout, paint, composite |
| \`color\`, \`background-color\`, \`box-shadow\` | paint, composite |
| \`transform\`, \`opacity\` | composite, when the element has its own layer |

Layout is often the dear one, because boxes depend on each other. Make one paragraph higher, and everything below it must move too.`,
      `### \`transform\` moves the picture, not the box

\`margin-left: 40px\` changes where the box is, so its neighbours have to make room. \`transform: translateX(40px)\` leaves the box where it was and shifts only what is drawn. The neighbours don't notice, so there is no layout to do.

That is the reason for the usual advice: **animate \`transform\` and \`opacity\`**, and nothing else if you can help it.`,
    ],
    callouts: [
      {
        type: 'strategy',
        title: 'Which one do I use?',
        body: `- Should the neighbours make room? Change the layout (\`margin\`, \`width\`), and do it once, not 60 times a second.
- Should only this element move, grow or fade? Use \`transform\` and \`opacity\`.`,
      },
    ],
    visualizations: [
      {
        id: 'JSNotebook',
        title: 'Try it: Style, layout, paint, composite',
        props: {
          lesson: {
            title: 'Style, layout, paint, composite',
            subtitle: 'Decide what each page will show, then run it. Solve the challenge at the end.',
            cells: [
              {
                id: 1,
                type: 'js',
                plainPage: true,
                instruction: `### Who makes room?

**Predict first:** both blue boxes move down 30px. Under which one does the grey line move too?`,
                explanation: 'Only under the **margin**. That box takes 30px more room, so the line is laid out lower. The transform moves only the picture of the box: the line keeps its place, and the box is drawn over it.',
                html: `<div class="half">
  <div class="box with-margin">margin</div>
  <div class="line" id="a">line</div>
</div>
<div class="half">
  <div class="box with-transform">transform</div>
  <div class="line" id="b">line</div>
</div>`,
                css: `.half { float: left; width: 45%; height: 130px; }
.box { width: 110px; height: 40px; background: lightblue; }
.line { background: lightgray; width: 160px; }

.with-margin { margin-top: 30px; }
.with-transform { transform: translateY(30px); }`,
                startCode: `const top = (id) => document.getElementById(id).offsetTop;
console.log("line under margin:   ", top("a"), "px from the top");
console.log("line under transform:", top("b"), "px from the top");`,
                outputHeight: 180,
              },
              {
                id: 'challenge',
                type: 'challenge',
                plainPage: true,
                instruction: `### A badge that doesn't push

The "New" badge should appear 24px to the right and 8px lower than its normal place. Now it does that with margins, and the text under it jumps down. Move the badge without moving the text.`,
                html: `<span class="badge">New</span>
<p class="text">This line must stay where it is.</p>`,
                css: `body { margin: 0; }

.badge {
  display: block;
  width: 60px;
  height: 24px;
  background: gold;
  margin-left: 24px;
  margin-top: 8px;
}

.text { margin: 0; }`,
                solutionCss: `body { margin: 0; }

.badge {
  display: block;
  width: 60px;
  height: 24px;
  background: gold;
  transform: translate(24px, 8px);
}

.text { margin: 0; }`,
                outputHeight: 110,
                checks: [
                  {
                    label: 'The badge is drawn 24px from the left',
                    test: ({ box }) => box('.badge').left === 24,
                  },
                  {
                    label: 'The badge is drawn 8px from the top',
                    test: ({ box }) => box('.badge').top === 8,
                  },
                  {
                    label: 'The text starts 24px from the top, as if the badge had not moved',
                    test: ({ box }) => box('.text').top === 24,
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
      `### Reading can force a layout

The browser is lazy: it collects your changes and does one layout just before it draws. But if a script changes a style and then reads a size, such as \`offsetWidth\`, the browser must do the layout at once to give a true answer.

\`\`\`js
for (const card of cards) {
  card.style.width = box.offsetWidth + 'px' // write, read, write, read …
}
\`\`\`

With 500 cards this can do 500 layouts. Read first and write afterwards, and there is one:

\`\`\`js
const width = box.offsetWidth
for (const card of cards) card.style.width = width + 'px'
\`\`\`

The slow version is called **layout thrashing**. The Performance panel in DevTools marks each one as a forced reflow.`,
    ],
    callouts: [],
    visualizations: [],
  },
  spiral: {
    futureLinks: [
      'Next: layers, and how to keep a change small.',
    ],
  },
  quiz: [
    {
      id: 'css-masterclass-advanced-002-style-calculation-layout-reflow-paint-repaint-gpu-compositing-quiz-1',
      type: 'choice',
      text: 'In which order do the steps run?',
      options: [
        'Style, layout, paint, composite',
        'Layout, style, paint, composite',
        'Style, paint, layout, composite',
        'Paint, style, layout, composite',
      ],
      answer: 'Style, layout, paint, composite',
      hints: [
        'Can you paint a box before you know its size?',
      ],
      explanation: 'Sizes depend on styles, pixels depend on sizes, and layers are put together from finished pixels.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-002-style-calculation-layout-reflow-paint-repaint-gpu-compositing-quiz-2',
      type: 'choice',
      text: 'You change only `background-color`. Which step can the browser skip?',
      options: [
        'Layout',
        'Style',
        'Paint',
        'Composite',
      ],
      answer: 'Layout',
      hints: [
        'Does any box change its size?',
      ],
      explanation: 'A colour changes no size and no place, but the pixels must be filled in again.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-002-style-calculation-layout-reflow-paint-repaint-gpu-compositing-quiz-3',
      type: 'choice',
      text: 'An element has `transform: translateY(50px)`. Where do its neighbours go?',
      options: [
        'They stay where they are',
        '50px down',
        '50px up',
        'Into the gap it left',
      ],
      answer: 'They stay where they are',
      hints: [
        'Is the box moved, or the picture of it?',
      ],
      explanation: 'The transform moves what is drawn. In the layout the element still has its old place, so there is no gap to fill.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-002-style-calculation-layout-reflow-paint-repaint-gpu-compositing-quiz-4',
      type: 'choice',
      text: 'Why is a loop slow when it sets a width and then reads `offsetWidth` each time?',
      options: [
        'Each read forces a new layout',
        'Reading a number is slow',
        'It repaints the whole page each time',
        '`offsetWidth` loads the style sheet again',
      ],
      answer: 'Each read forces a new layout',
      hints: [
        'What must the browser know to answer the question?',
      ],
      explanation: 'After a write, the old sizes are out of date. The browser must work them out again before it can answer.',
      reviewSection: 'intuition',
    },
  ],
  mentalModel: [
    'I can name the four steps in order.',
    'I can say which steps a property needs.',
    'I can move an element without moving its neighbours.',
    'I read sizes before I write styles.',
  ],
  checkpoints: [
    'read-intuition',
  ],
}
