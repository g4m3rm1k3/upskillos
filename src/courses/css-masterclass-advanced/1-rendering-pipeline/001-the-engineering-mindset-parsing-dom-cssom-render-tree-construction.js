export default {
  id: 'css-masterclass-advanced-001-the-engineering-mindset-parsing-dom-cssom-render-tree-construction',
  slug: 'the-engineering-mindset-parsing-dom-cssom-render-tree-construction',
  chapter: 1,
  order: 1,
  title: 'From text to a page: the DOM, the CSSOM and the render tree',
  subtitle: 'Rendering Pipeline',
  tags: ['dom', 'cssom', 'render tree', 'parsing', 'error recovery'],
  hook: {
    question: 'You misspell one property and the rest of the page still looks right. You forget one brace and half the page breaks. Why?',
    realWorldContext: 'A browser never refuses a stylesheet. It reads what it can and skips the rest, and the rules for what it skips decide how much one slip costs you.',
    previewVisualizationId: 'JSNotebook',
  },
  intuition: {
    prose: [
      `### Two trees, then a third

The browser gets text, and has to turn it into a picture. It first builds two structures:

- The **DOM** (Document Object Model) comes from the HTML. Every element and every piece of text is a node, placed inside its parent.
- The **CSSOM** (CSS Object Model) comes from the CSS. It holds every rule that the browser could read.

Then it walks through the DOM, looks up the rules that match each element, and builds the **render tree**: only the things that will take part in drawing.`,
      `### What is in the render tree

The render tree is not a copy of the DOM.

| | In the DOM | In the render tree |
|---|---|---|
| An ordinary \`<p>\` | yes | yes |
| An element with \`display: none\` | yes | no: it takes no space |
| An element with \`visibility: hidden\` | yes | yes: it takes space, but isn't painted |
| Text made by \`::before\` | no | yes |

That is why JavaScript can still find an element with \`display: none\`, and can't find the text of a \`::before\`.`,
      `### What happens to a mistake

CSS has exact rules for text it can't read, so that old browsers can skip new features:

1. **A declaration it can't read** is skipped up to the next \`;\`. The rest of the rule works.
2. **A selector it can't read** makes it skip the whole rule, even when the other selectors in the list are fine.
3. **A missing \`;\`** joins two declarations into one, so both are lost.
4. **A missing \`}\`** leaves the rule open. What follows is read as part of it.

So the cost of a slip depends on where the browser finds its place again.`,
    ],
    callouts: [
      {
        type: 'warning',
        title: 'The line that fails is often the one above',
        body: "When a correct declaration has no effect, look at the line before it. A missing `;` there swallows it. In the Styles panel of the browser's DevTools, a declaration that was not understood is crossed out, with a warning sign.",
      },
    ],
    visualizations: [
      {
        id: 'JSNotebook',
        title: 'Try it: From text to a page: the DOM, the CSSOM and the render tree',
        props: {
          lesson: {
            title: 'From text to a page: the DOM, the CSSOM and the render tree',
            subtitle: 'Decide what each page will show, then run it. Solve the challenge at the end.',
            cells: [
              {
                id: 1,
                type: 'js',
                plainPage: true,
                instruction: `### Three slips

**Predict first:** this rule has five declarations. Which ones will the browser use?`,
                explanation: `Only \`color\` and \`font-size\`, so the text is white on white.

- \`darkslateblu\` is not a colour, so that declaration is skipped.
- \`padding\` has no \`;\`, so the browser reads \`padding: 20px border-radius: 12px\` as one declaration. That makes no sense, and both are lost.
- After the next \`;\` it has found its place again, so \`font-size\` works.`,
                html: '<p class="note">Which styles did I get?</p>',
                css: `.note {
  color: white;
  background: darkslateblu;
  padding: 20px
  border-radius: 12px;
  font-size: 24px;
}`,
                startCode: `const s = getComputedStyle(document.querySelector(".note"));
console.log("color:", s.color);
console.log("background:", s.backgroundColor);
console.log("padding:", s.paddingTop);
console.log("border-radius:", s.borderTopLeftRadius);
console.log("font-size:", s.fontSize);`,
                outputHeight: 180,
              },
              {
                id: 2,
                type: 'js',
                plainPage: true,
                instruction: `### There, or not there?

**Predict first:** the second box has \`display: none\` and the third has \`visibility: hidden\`. How many boxes does JavaScript find, and how many leave a gap?`,
                explanation: 'JavaScript finds **four**, because all four are in the DOM. Box 2 is 0px high: it is not in the render tree, so it gets no place. Box 3 is 30px high and leaves a gap: it has a place, and only its painting is skipped.',
                html: `<div class="box">1</div>
<div class="box gone">2</div>
<div class="box unseen">3</div>
<div class="box">4</div>`,
                css: `.box { width: 60px; height: 30px; margin: 4px; background: lightblue; }
.gone { display: none; }
.unseen { visibility: hidden; }`,
                startCode: `for (const box of document.querySelectorAll(".box")) {
  console.log("box", box.textContent, "is", box.getBoundingClientRect().height, "px high");
}`,
                outputHeight: 180,
              },
              {
                id: 'challenge',
                type: 'challenge',
                plainPage: true,
                instruction: `### Repair the stylesheet

This card should be a dark box with rounded corners and a yellow title. Three slips stop that. Find them, and change nothing else.`,
                html: `<article class="card">
  <h2 class="title">Parsing</h2>
  <p class="text">Read, build, draw.</p>
</article>`,
                css: `.card {
  background: #1e293b;
  color: white
  padding: 16px;
  border-radius: 12px;
}

.title {
  colour: gold;
  margin: 0;

.text {
  margin: 8px 0 0;
  font-style: italic;
}`,
                solutionCss: `.card {
  background: #1e293b;
  color: white;
  padding: 16px;
  border-radius: 12px;
}

.title {
  color: gold;
  margin: 0;
}

.text {
  margin: 8px 0 0;
  font-style: italic;
}`,
                outputHeight: 240,
                checks: [
                  {
                    label: 'The text of the card is white',
                    test: ({ style }) => style('.card').color === 'rgb(255, 255, 255)',
                  },
                  {
                    label: 'The card has 16px of padding',
                    test: ({ style }) => style('.card').paddingTop === '16px',
                  },
                  {
                    label: 'The title is gold',
                    test: ({ style }) => style('.title').color === 'rgb(255, 215, 0)',
                  },
                  {
                    label: 'The last line is italic',
                    test: ({ style }) => style('.text').fontStyle === 'italic',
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
      `### Why CSS holds up the first paint

The browser can draw a page while its HTML is still arriving, but it doesn't draw anything before it has the stylesheets in the \`<head>\`. A later rule can override an earlier one, so half a stylesheet could give a wrong picture that then jumps.

That makes a stylesheet **render-blocking**. A script that comes after a stylesheet waits for it too, because the script might ask for a computed style. Two things follow: keep the CSS that the first screen needs small, and give a stylesheet that is only for printing \`media="print"\`, which the browser loads without waiting.

### Nested rules

Since 2023 a rule may stand inside another rule. So a missing \`}\` no longer makes the next rule unreadable: \`.text { … }\` inside \`.title { … }\` is valid, and means "a \`.text\` inside a \`.title\`". The result is the same kind of surprise, but DevTools shows no error.`,
    ],
    callouts: [],
    visualizations: [],
  },
  spiral: {
    futureLinks: [
      'Next: what the browser does each time something changes.',
    ],
  },
  quiz: [
    {
      id: 'css-masterclass-advanced-001-the-engineering-mindset-parsing-dom-cssom-render-tree-construction-quiz-1',
      type: 'choice',
      text: 'Which of these is in the render tree?',
      options: [
        'An element with `visibility: hidden`',
        'An element with `display: none`',
        'The `<head>` element',
        'A comment in the HTML',
      ],
      answer: 'An element with `visibility: hidden`',
      hints: [
        'Which one still takes up space on the page?',
      ],
      explanation: "It isn't painted, but it still takes its space, so layout needs it.",
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-001-the-engineering-mindset-parsing-dom-cssom-render-tree-construction-quiz-2',
      type: 'choice',
      text: 'A rule contains `color: rde; padding: 8px;`. What happens?',
      options: [
        'The padding works and the colour is skipped',
        'The whole rule is skipped',
        'The rest of the stylesheet is skipped',
        'The browser picks the nearest colour',
      ],
      answer: 'The padding works and the colour is skipped',
      hints: [
        'Where does the browser find its place again?',
      ],
      explanation: "A declaration that can't be read is skipped up to the next `;`, and reading goes on from there.",
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-001-the-engineering-mindset-parsing-dom-cssom-render-tree-construction-quiz-3',
      type: 'choice',
      text: 'The rule is `h1, h2:unknown { color: red; }`. Which headings are red?',
      options: [
        'None',
        'Only the `h1`',
        'Only the `h2`',
        'Both',
      ],
      answer: 'None',
      hints: [
        'Compare a bad declaration with a bad selector.',
      ],
      explanation: "One selector it can't read makes the browser skip the whole rule, the good selector included.",
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-001-the-engineering-mindset-parsing-dom-cssom-render-tree-construction-quiz-4',
      type: 'choice',
      text: 'Why does the browser wait for the stylesheets before it paints?',
      options: [
        'A later rule could change what it has drawn',
        "CSS can't be read in parts",
        'The DOM is built from the CSS',
        'Fonts are stored in the CSS',
      ],
      answer: 'A later rule could change what it has drawn',
      hints: [
        "What would you see if it didn't wait?",
      ],
      explanation: 'Drawing too early would show a page that then jumps to its real look.',
      reviewSection: 'intuition',
    },
  ],
  mentalModel: [
    'I can say what is in the DOM, in the CSSOM and in the render tree.',
    'I can say how much of a stylesheet one slip costs.',
    'I can explain the difference between `display: none` and `visibility: hidden`.',
  ],
  checkpoints: [
    'read-intuition',
  ],
}
