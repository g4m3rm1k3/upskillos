export default {
  id: 'css-masterclass-advanced-001-visual-regression-testing-playwright-percy-storybook-automated-ci-cd-pipelines',
  slug: 'visual-regression-testing-playwright-percy-storybook-automated-ci-cd-pipelines',
  chapter: 18,
  order: 1,
  title: 'Testing how a page looks',
  subtitle: 'Css Testing Verification and Production Engineering',
  tags: ['visual regression', 'playwright', 'storybook', 'ci', 'testing'],
  hook: {
    question: 'You change the padding of a button. How do you learn that it has broken the payment page, before a customer tells you?',
    realWorldContext: 'The tests of a program check what it does. A button can do everything right and still lie behind a picture. For that you have to look, or let a machine look.',
    previewVisualizationId: 'JSNotebook',
  },
  intuition: {
    prose: [
      `### Comparing pictures

A **visual regression test** takes a picture of the page and compares it with the last approved one. If more pixels differ than you allow, it fails and shows you three pictures: before, after and the difference.

With Playwright that is one line:

\`\`\`js
test('the price card', async ({ page }) => {
  await page.goto('/prices')
  await expect(page.locator('.price-card')).toHaveScreenshot()
})
\`\`\`

The first run stores the picture. If a change is meant, you approve the new one with \`--update-snapshots\`, and the picture goes into Git with the code.`,
      `### The hard part: the same picture every time

A test that fails now and then for no reason is soon ignored. So remove whatever changes by itself:

- **Movement**: switch animations off (Playwright does so for screenshots).
- **Time and chance**: fix the date, use the same data.
- **Fonts**: wait until they have loaded, with \`document.fonts.ready\`.
- **The system**: Windows and Linux draw letters differently. Take the pictures in one place only, such as the build server.
- **What can't be fixed**, such as a map: cover it with \`mask\`.`,
      `### Not everything needs a picture

A picture tells you *that* something is different, not *what is wrong*. For things you can say in words, measure them:

\`\`\`js
const button = await page.locator('.buy').boundingBox()
expect(button.height).toBeGreaterThanOrEqual(44)
\`\`\`

Such tests go on passing when someone chooses a nicer blue. The challenges in this course are tests of this kind.`,
      `### Component by component

A picture of a whole page fails at every small change. *Storybook* shows each component alone, in all its states: empty, long text, error, dark. Take the pictures there, and of the whole pages only a few.`,
    ],
    callouts: [
      {
        type: 'strategy',
        title: 'Where to begin',
        body: 'With five pictures: the home page and the most important page, each narrow and wide, and one in the dark theme. A few tests that people trust are worth more than two hundred that nobody reads.',
      },
    ],
    visualizations: [
      {
        id: 'JSNotebook',
        title: 'Try it: Testing how a page looks',
        props: {
          lesson: {
            title: 'Testing how a page looks',
            subtitle: 'Decide what each page will show, then run it. Solve the challenge at the end.',
            cells: [
              {
                id: 1,
                type: 'js',
                plainPage: true,
                instruction: `### What would the test see?

**Predict first:** two colours that differ by a single step, and a text that has moved by 1px. Which of the two changes more pixels?`,
                explanation: 'Counted strictly, the **colour**: nearly every pixel is different, though nobody could see it. With a little tolerance for each pixel, that difference is gone, and only the **moved** text is found. That is why such tools have two settings: how much a pixel may differ, and how many pixels may.',
                html: `<canvas id="a" width="120" height="50"></canvas>
<canvas id="b" width="120" height="50"></canvas>
<canvas id="c" width="120" height="50"></canvas>`,
                css: 'canvas { outline: 1px solid gray; margin-right: 8px; }',
                startCode: `function draw(id, background, x) {
  const c = document.getElementById(id).getContext("2d");
  c.fillStyle = background; c.fillRect(0, 0, 120, 50);
  c.fillStyle = "black"; c.font = "20px sans-serif"; c.fillText("Buy now", x, 32);
  return c.getImageData(0, 0, 120, 50).data;
}

function differ(one, two, allowed) {
  let count = 0;
  for (let i = 0; i < one.length; i += 4) {
    const most = Math.max(...[0, 1, 2].map((k) => Math.abs(one[i + k] - two[i + k])));
    if (most > allowed) count++;
  }
  return count + " of " + one.length / 4 + " pixels";
}

const before = draw("a", "rgb(255, 215, 0)", 20);
const colour = draw("b", "rgb(254, 215, 0)", 20);
const moved  = draw("c", "rgb(255, 215, 0)", 21);

console.log("colour, nothing allowed:   ", differ(before, colour, 0));
console.log("moved,  nothing allowed:   ", differ(before, moved, 0));
console.log("colour, 20 steps allowed:  ", differ(before, colour, 20));
console.log("moved,  20 steps allowed:  ", differ(before, moved, 20));`,
                outputHeight: 80,
              },
              {
                id: 'challenge',
                type: 'challenge',
                plainPage: true,
                instruction: `### Make it pass the tests

Somebody has described this button in tests, which you see below as a list. Change the CSS until they all pass. There is more than one right answer, and none of them depends on a picture.`,
                html: `<div class="page">
  <p class="text">A lamp for your desk.</p>
  <button class="buy">Buy now</button>
</div>`,
                css: `.page { width: 300px; outline: 1px dashed gray; }
.text { margin: 0; }

.buy {
  height: 24px;
  margin-top: -6px;
  margin-left: 250px;
  border: 0;
  background: rgb(255, 225, 120);
  color: white;
}`,
                solutionCss: `.page { width: 300px; outline: 1px dashed gray; }
.text { margin: 0; }

.buy {
  height: 44px;
  margin-top: 12px;
  padding: 0 20px;
  border: 0;
  background: rgb(20, 83, 45);
  color: white;
}`,
                outputHeight: 130,
                checks: [
                  {
                    label: 'It is at least 44px high, for a finger',
                    test: ({ box }) => box('.buy').height >= 44,
                  },
                  {
                    label: 'It stands at least 8px below the text',
                    test: ({ box }) => box('.buy').top - box('.text').bottom >= 8,
                  },
                  {
                    label: 'It is inside the page',
                    test: ({ box }) => box('.buy').right <= box('.page').right && box('.buy').left >= box('.page').left,
                  },
                  {
                    label: 'Its text has a contrast of at least 4.5',
                    test: ({ style }) => { const light = (color) => { const [r, g, b] = color.match(/[\d.]+/g).map((v) => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4 }); return 0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05 }; const [a, b] = [light(style('.buy').color), light(style('.buy').backgroundColor)]; return Math.max(a, b) / Math.min(a, b) >= 4.5 },
                  },
                  {
                    label: 'Nothing covers it',
                    test: ({ $, box }) => { const r = box('.buy'); return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) === $('.buy') },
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
      `### On the build server

The tests run at every change that someone proposes: **continuous integration**. A picture that differs stops the change until someone has looked at it. Services such as Percy and Chromatic store the pictures and show them to the reviewers side by side, so nobody has to fetch files.

### The other automatic looks

- **axe** finds problems for people with disabilities: a missing label, too little contrast, a wrong role. It finds about a third to a half of them. The rest takes people: use the page with the keyboard alone for once.
- **Stylelint** reads the CSS itself: unknown properties, doubled rules, forbidden colours.
- **Lighthouse** measures speed. Give it a budget, such as "the CSS must stay under 50 KB", and it fails when the budget is exceeded.

### Three browsers

Playwright can run the same test in Chromium, Firefox and WebKit, the engine of Safari. Compare the pictures of each browser only with its own.`,
    ],
    callouts: [],
    visualizations: [],
  },
  spiral: {
    futureLinks: [
      'Next: what happens to your CSS on the way to the visitor.',
    ],
  },
  quiz: [
    {
      id: 'css-masterclass-advanced-001-visual-regression-testing-playwright-percy-storybook-automated-ci-cd-pipelines-quiz-1',
      type: 'choice',
      text: 'What does a visual regression test compare?',
      options: [
        'A new picture with an approved one',
        'Two stylesheets',
        'The HTML with the CSS',
        'The page with the design file',
      ],
      answer: 'A new picture with an approved one',
      hints: [
        'What is stored in Git along with the code?',
      ],
      explanation: 'It notices *that* something has changed. Whether it was meant is for a person to say.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-001-visual-regression-testing-playwright-percy-storybook-automated-ci-cd-pipelines-quiz-2',
      type: 'choice',
      text: 'A picture test fails every third time, though nobody has changed anything. What do you do?',
      options: [
        'Remove what changes by itself, such as animations and dates',
        'Run it until it passes',
        'Delete all the tests',
        'Allow 50% of the pixels to differ',
      ],
      answer: 'Remove what changes by itself, such as animations and dates',
      hints: [
        'What is different each time?',
      ],
      explanation: 'A test that nobody trusts is worse than none.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-001-visual-regression-testing-playwright-percy-storybook-automated-ci-cd-pipelines-quiz-3',
      type: 'choice',
      text: '"The button is at least 44px high." What kind of test is better for that?',
      options: [
        'Measuring it',
        'Comparing a picture',
        'Reading the CSS file',
        'No test at all',
      ],
      answer: 'Measuring it',
      hints: [
        'Can you say it in words and numbers?',
      ],
      explanation: "It says exactly what is wrong, and doesn't fail over a new colour.",
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-001-visual-regression-testing-playwright-percy-storybook-automated-ci-cd-pipelines-quiz-4',
      type: 'choice',
      text: 'Why take the pictures on one system only?',
      options: [
        'Each system draws letters a little differently',
        'Others have no screen',
        'Git stores only one picture',
        'It is cheaper',
      ],
      answer: 'Each system draws letters a little differently',
      hints: [
        'What looks different on Windows and on Linux?',
      ],
      explanation: "Otherwise the test fails on your colleague's computer.",
      reviewSection: 'intuition',
    },
  ],
  mentalModel: [
    "I know what a picture test finds and what it doesn't.",
    'I can make it give the same result every time.',
    'I measure what can be said in numbers.',
  ],
  checkpoints: [
    'read-intuition',
  ],
}
