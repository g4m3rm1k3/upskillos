export default {
  id: 'css-masterclass-advanced-002-fluid-typography-clamp-scaling-math-intrinsic-responsive-layouts',
  slug: 'fluid-typography-clamp-scaling-math-intrinsic-responsive-layouts',
  chapter: 13,
  order: 2,
  title: 'Fluid sizes with clamp()',
  subtitle: 'Responsive Design and Fluid Architecture',
  tags: ['clamp', 'fluid typography', 'min', 'max', 'intrinsic layout'],
  hook: {
    question: 'A heading should be 24px on a phone and 48px on a large screen, and something sensible in between. How do you write that in one line?',
    realWorldContext: 'Instead of jumping at certain widths, a size can grow along with the window, between a lower and an upper limit. It takes one function and a little school algebra.',
    previewVisualizationId: 'JSNotebook',
  },
  intuition: {
    prose: [
      `### Three functions

- \`min(50%, 400px)\`: the **smaller** of the two. It works like an upper limit.
- \`max(16px, 4vw)\`: the **larger** of the two. It works like a lower limit.
- \`clamp(24px, 5vw, 48px)\`: 5vw, but at least 24px and at most 48px.

\`width: min(100% - 2rem, 65ch)\` is a text column in one line: at most 65 characters wide, and always with a margin on a small screen. (You may do sums in these functions without \`calc\`.)`,
      `### The slope

With \`5vw\` alone you can't choose where the growing begins and ends. You want a straight line through two points:

- at a window of **320px**, a size of **24px**;
- at a window of **1280px**, a size of **48px**.

**1. The slope**: how much the size grows for each pixel of the window: (48 − 24) / (1280 − 320) = 24 / 960 = 0.025. So for each 1vw, which is a hundredth of the window, that is **2.5vw**.

**2. The start**: at 320px, 2.5vw is 8px. You want 24px, so 24 − 8 = **16px** must be added.

**3. The limits** come from the two points:

\`\`\`css
font-size: clamp(24px, 16px + 2.5vw, 48px);
\`\`\`

Check it at 1280px: 16 + 32 = 48. Right.`,
      `### In rem, so that it can be enlarged

Someone who sets a larger font in the browser gets a larger \`rem\`, but the window doesn't change. A size made only of \`vw\` ignores that person. So write the fixed parts in \`rem\`: 24px is 1.5rem and 16px is 1rem.

\`\`\`css
font-size: clamp(1.5rem, 1rem + 2.5vw, 3rem);
\`\`\``,
    ],
    callouts: [
      {
        type: 'warning',
        title: 'Can it be enlarged to 200%?',
        body: 'WCAG asks that text can be enlarged to twice its size. A font size that is mostly `vw` hardly grows when people zoom. If the largest size is at most 2.5 times the smallest, and there is a part in `rem`, you are on the safe side.',
      },
    ],
    visualizations: [
      {
        id: 'JSNotebook',
        title: 'Try it: Fluid sizes with clamp()',
        props: {
          lesson: {
            title: 'Fluid sizes with clamp()',
            subtitle: 'Decide what each page will show, then run it. Solve the challenge at the end.',
            cells: [
              {
                id: 1,
                type: 'js',
                plainPage: true,
                instruction: `### Which part counts?

**Predict first:** the room is 400px wide, and 1cqi is 1% of that. How large are the three texts?`,
                explanation: `5cqi is 5% of 400px, so 20px.

- The first: 20 lies between 12 and 40, so **20px**.
- The second: 20 is below the lower limit, so **24px**.
- The third: 20 is above the upper limit, so **16px**.`,
                html: `<div class="room">
  <p class="a">clamp(12px, 5cqi, 40px)</p>
  <p class="b">clamp(24px, 5cqi, 40px)</p>
  <p class="c">clamp(12px, 5cqi, 16px)</p>
</div>`,
                css: `.room { container-type: inline-size; width: 400px; outline: 1px dashed gray; }
p { margin: 4px; }

.a { font-size: clamp(12px, 5cqi, 40px); }
.b { font-size: clamp(24px, 5cqi, 40px); }
.c { font-size: clamp(12px, 5cqi, 16px); }`,
                startCode: `for (const p of document.querySelectorAll("p")) {
  console.log(p.textContent, "=", getComputedStyle(p).fontSize);
}`,
                outputHeight: 130,
              },
              {
                id: 'challenge',
                type: 'challenge',
                plainPage: true,
                instruction: `### A line through two points

The title lives in a container, so use \`cqi\` in place of \`vw\`.

1. At a width of **200px** the title is **20px** high, and at **600px** it is **40px**. In between it grows evenly, and beyond those it stays the same.
2. The text column is 100% minus 40px wide, but never wider than **400px**. Use one line with \`min()\`.

Do the sum on paper first: slope, then start.`,
                html: `<div class="room">
  <h2 class="title">Title</h2>
  <p class="text">The column of text</p>
</div>`,
                css: `.room { container-type: inline-size; width: 400px; outline: 1px dashed gray; }
.title { margin: 0; font-size: 20px; }
.text { margin: 0 auto; background: lightblue; }
`,
                solutionCss: `.room { container-type: inline-size; width: 400px; outline: 1px dashed gray; }

/* slope: (40 - 20) / (600 - 200) = 0.05, so 5cqi
   start: 20 - 0.05 * 200 = 10px */
.title { margin: 0; font-size: clamp(20px, 10px + 5cqi, 40px); }
.text { margin: 0 auto; background: lightblue; width: min(100% - 40px, 400px); }`,
                outputHeight: 100,
                checks: [
                  {
                    label: 'At 200px the title is 20px, and at 600px it is 40px',
                    test: ({ $, style }) => { const at = (w) => { $('.room').style.width = w + 'px'; return parseFloat(style('.title').fontSize) }; const ok = Math.abs(at(200) - 20) < 0.1 && Math.abs(at(600) - 40) < 0.1; $('.room').style.width = ''; return ok },
                  },
                  {
                    label: 'Halfway, at 400px, it is 30px',
                    test: ({ style }) => Math.abs(parseFloat(style('.title').fontSize) - 30) < 0.1,
                  },
                  {
                    label: 'At 100px and at 900px it stays within the limits',
                    test: ({ $, style }) => { const at = (w) => { $('.room').style.width = w + 'px'; return parseFloat(style('.title').fontSize) }; const ok = Math.abs(at(100) - 20) < 0.1 && Math.abs(at(900) - 40) < 0.1; $('.room').style.width = ''; return ok },
                  },
                  {
                    label: 'The column is 360px wide at 400px, and 400px at 800px',
                    test: ({ $, box }) => { const at = (w) => { $('.room').style.width = w + 'px'; return box('.text').width }; const ok = at(400) === 360 && at(800) === 400; $('.room').style.width = ''; return ok },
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
      `### The formula

For the points (w₁, s₁) and (w₂, s₂):

- slope m = (s₂ − s₁) / (w₂ − w₁), written as 100·m in \`vw\`;
- start b = s₁ − m · w₁.

It is the line y = m·x + b from school. If b comes out negative, the size grows faster than the window, which hardly ever looks good.

### Layouts with no limits at all

Several tools let the content decide, so that you need no media query:

- \`grid-template-columns: repeat(auto-fit, minmax(min(250px, 100%), 1fr))\`: as many columns as fit.
- \`flex-wrap: wrap\` with \`flex: 1 1 300px\`: side by side while there are 300px for each.
- \`gap: clamp(1rem, 4vw, 3rem)\`: more space on larger screens.

That is called **intrinsic design**: you give limits and wishes, and the browser works out the rest.`,
    ],
    callouts: [],
    visualizations: [],
  },
  spiral: {
    futureLinks: [
      'Next: forms, whose parts come with a look of their own.',
    ],
  },
  quiz: [
    {
      id: 'css-masterclass-advanced-002-fluid-typography-clamp-scaling-math-intrinsic-responsive-layouts-quiz-1',
      type: 'choice',
      text: 'What is `clamp(10px, 30px, 20px)`?',
      options: [
        '20px',
        '30px',
        '10px',
        'An error',
      ],
      answer: '20px',
      hints: [
        'Which of the three is the upper limit?',
      ],
      explanation: 'The wish of 30px is above the upper limit.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-002-fluid-typography-clamp-scaling-math-intrinsic-responsive-layouts-quiz-2',
      type: 'choice',
      text: 'You want a box of at most 500px, and smaller on small screens. Which one?',
      options: [
        '`width: min(100%, 500px)`',
        '`width: max(100%, 500px)`',
        '`width: clamp(500px, 100%, 500px)`',
        '`min-width: 500px`',
      ],
      answer: '`width: min(100%, 500px)`',
      hints: [
        'On a small screen, 100% is less than 500px. Which should count?',
      ],
      explanation: 'The smaller of the two counts: 500px when there is room, and otherwise 100%.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-002-fluid-typography-clamp-scaling-math-intrinsic-responsive-layouts-quiz-3',
      type: 'choice',
      text: 'A size goes from 16px at 400px to 24px at 1200px. What is the slope in `vw`?',
      options: [
        '1vw',
        '8vw',
        '0.1vw',
        '2vw',
      ],
      answer: '1vw',
      hints: [
        'Divide how much it grows by how far the window grows.',
      ],
      explanation: '8 / 800 = 0.01 for each pixel, and 1vw is a hundredth of the window.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-002-fluid-typography-clamp-scaling-math-intrinsic-responsive-layouts-quiz-4',
      type: 'choice',
      text: 'Why not simply `font-size: 4vw`?',
      options: [
        "It doesn't grow when people enlarge the text",
        "`vw` isn't allowed for fonts",
        'It is too large everywhere',
        'It loads more slowly',
      ],
      answer: "It doesn't grow when people enlarge the text",
      hints: [
        'What does the size depend on, and what does it ignore?',
      ],
      explanation: 'It also gets tiny on a phone and huge on a large screen.',
      reviewSection: 'intuition',
    },
  ],
  mentalModel: [
    'I can use `min()`, `max()` and `clamp()`.',
    'I can work out a fluid size from two points.',
    'I keep a part in `rem`, so that text can be enlarged.',
  ],
  checkpoints: [
    'read-intuition',
  ],
}
