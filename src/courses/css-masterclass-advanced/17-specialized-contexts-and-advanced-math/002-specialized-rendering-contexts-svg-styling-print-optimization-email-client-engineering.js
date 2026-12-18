export default {
  id: 'css-masterclass-advanced-002-specialized-rendering-contexts-svg-styling-print-optimization-email-client-engineering',
  slug: 'specialized-rendering-contexts-svg-styling-print-optimization-email-client-engineering',
  chapter: 17,
  order: 2,
  title: 'CSS elsewhere: SVG, print and e-mail',
  subtitle: 'Specialized Contexts and Advanced Math',
  tags: ['svg', 'currentcolor', 'print', '@page', 'email'],
  hook: {
    question: 'Someone prints your page and gets a dark background, a menu across every sheet and links that lead nowhere. What belongs in a print stylesheet?',
    realWorldContext: "CSS is used in places that aren't a window: inside drawings, on paper and in e-mail programs. Each has rules of its own.",
    previewVisualizationId: 'JSNotebook',
  },
  intuition: {
    prose: [
      `### SVG: drawings with CSS

If an SVG stands directly in the HTML, your rules reach into it. Shapes have their own properties:

| SVG | Comparable to |
|---|---|
| \`fill\` | \`background-color\` |
| \`stroke\`, \`stroke-width\` | \`border\` |
| \`r\`, \`cx\`, \`x\`, \`width\` | sizes and places |

The most useful word is \`currentColor\`: the \`color\` of the element. An icon with \`fill="currentColor"\` takes on the colour of the text beside it, under the mouse too, with no extra rule.

In an \`<img src="icon.svg">\` your CSS does **not** reach it. The drawing is then a document of its own.`,
      `### Print

\`\`\`css
@media print {
  nav, video, .button { display: none; }
  body { color: black; background: white; }
  a[href^="http"]::after { content: " (" attr(href) ")"; }
  h2 { break-after: avoid; }
  figure, tr { break-inside: avoid; }
}
@page { margin: 2cm; }
\`\`\`

- Hide what is of no use on paper.
- Browsers leave out backgrounds when they print, so light text on dark becomes light on white. Set both colours.
- Print the address after a link.
- \`break-after: avoid\` keeps a heading from standing alone at the bottom of a sheet.

Use \`cm\` and \`pt\` here. On paper they are real measures.`,
      `### E-mail

E-mail programs remove a lot for safety, and some versions of Outlook draw e-mails with **Word**. So:

- Build the layout with tables.
- Write the styles into \`style="…"\` on each element, since \`<style>\` is sometimes removed. Tools do that for you.
- Don't count on flex, grid, \`position\` or variables.
- 600px is a good width, with \`max-width\` for phones.
- Always send a plain text version with it.`,
    ],
    callouts: [
      {
        type: 'procedure',
        title: 'Test print without paper',
        body: 'In DevTools, open *More tools → Rendering* and choose *Emulate CSS media type: print*. You can then inspect the page as it would be printed. For the breaks between sheets, look at the print preview.',
      },
    ],
    visualizations: [
      {
        id: 'JSNotebook',
        title: 'Try it: CSS elsewhere: SVG, print and e-mail',
        props: {
          lesson: {
            title: 'CSS elsewhere: SVG, print and e-mail',
            subtitle: 'Decide what each page will show, then run it. Solve the challenge at the end.',
            cells: [
              {
                id: 1,
                type: 'js',
                plainPage: true,
                instruction: `### One icon, three colours

**Predict first:** the drawing is the same three times. Which icon takes on the colour of its text?`,
                explanation: 'Only the **first**. The second keeps its red. The third is **blue**: `fill="…"` in the drawing is weaker than any CSS rule, so the rule wins.',
                html: `<p class="green"><svg viewBox="0 0 20 20" width="20"><circle cx="10" cy="10" r="9" fill="currentColor"/></svg> currentColor</p>
<p class="green"><svg viewBox="0 0 20 20" width="20"><circle cx="10" cy="10" r="9" fill="tomato"/></svg> fill="tomato"</p>
<p class="green"><svg viewBox="0 0 20 20" width="20"><circle class="ruled" cx="10" cy="10" r="9" fill="tomato"/></svg> fill="tomato" and a rule</p>`,
                css: `.green { color: seagreen; }
.ruled { fill: steelblue; }`,
                outputHeight: 120,
              },
              {
                id: 'challenge',
                type: 'challenge',
                plainPage: true,
                instruction: `### A page for paper

You can't print in this preview, so put the rules for paper into \`@media print\`, and the checks read them.

1. On **paper**, the menu and the button are gone.
2. On paper, the text is black on white.
3. On paper, the address stands after each link that starts with \`http\`.
4. No card is broken across two sheets.
5. On the **screen**, the icon has the colour of the text beside it.`,
                html: `<nav class="menu">Menu</nav>
<article class="card">
  <p class="line"><svg viewBox="0 0 20 20" width="18"><path class="icon" d="M10 1 L19 18 L1 18 Z"/></svg> Read <a href="https://example.com/rules">the rules</a>.</p>
  <button class="button">Share</button>
</article>`,
                css: `body { background: #1e293b; color: #e2e8f0; padding: 10px; }
a { color: inherit; }
.line { color: gold; }
`,
                solutionCss: `body { background: #1e293b; color: #e2e8f0; padding: 10px; }
a { color: inherit; }
.line { color: gold; }
.icon { fill: currentColor; }

@media print {
  .menu, .button { display: none; }
  body, .line { background: white; color: black; }
  a[href^="http"]::after { content: " (" attr(href) ")"; }
  .card { break-inside: avoid; }
}`,
                outputHeight: 150,
                checks: [
                  {
                    label: 'On the screen, the icon is gold like its text',
                    test: ({ $, style }) => style('.icon').fill === style('.line').color && (($('.line').style.color = 'red'), style('.icon').fill === 'rgb(255, 0, 0)') && (($('.line').style.color = ''), true),
                  },
                  {
                    label: 'On the screen, the menu and the button are still there',
                    test: ({ style }) => style('.menu').display !== 'none' && style('.button').display !== 'none',
                  },
                  {
                    label: 'On paper, the menu and the button are gone',
                    test: () => { const rules = [...document.querySelector('#cell-css').sheet.cssRules].filter((r) => r.media?.mediaText === 'print').flatMap((r) => [...r.cssRules]); const gone = rules.filter((r) => r.style?.display === 'none').map((r) => r.selectorText).join(); return /menu|nav/.test(gone) && /button/.test(gone) },
                  },
                  {
                    label: 'On paper, text and background have colours for paper',
                    test: () => { const rules = [...document.querySelector('#cell-css').sheet.cssRules].filter((r) => r.media?.mediaText === 'print').flatMap((r) => [...r.cssRules]); return rules.some((r) => /black|#000|rgb\(0, 0, 0\)/.test(r.style?.color ?? '')) && rules.some((r) => /white|#fff|rgb\(255, 255, 255\)|none/.test((r.style?.backgroundColor ?? '') + (r.style?.background ?? ''))) },
                  },
                  {
                    label: 'On paper, the address follows the link, and cards stay whole',
                    test: () => { const rules = [...document.querySelector('#cell-css').sheet.cssRules].filter((r) => r.media?.mediaText === 'print').flatMap((r) => [...r.cssRules]); return rules.some((r) => /::after/.test(r.selectorText ?? '') && /attr\(href\)/.test(r.style.content)) && rules.some((r) => /card|article/.test(r.selectorText ?? '') && r.style.breakInside === 'avoid') },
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
      `### A line that draws itself

\`stroke-dasharray: 300\` makes a line of dashes 300 long, and \`stroke-dashoffset: 300\` pushes the first dash out of sight. Animate the offset to 0, and the line draws itself. With \`pathLength="1"\` on the path you don't need to know its real length: 1 is all of it.

### What the viewBox does

\`viewBox="0 0 20 20"\` gives the drawing a grid of its own of 20 by 20. \`width\` and \`height\` say how large that appears on the page. So one drawing is sharp at any size. Without a viewBox it isn't scaled: it is only cut off.

### An icon and its name

Put \`aria-hidden="true"\` on a drawing that only decorates. If a button consists of an icon alone, it needs a name: \`<button aria-label="Share">\`.`,
    ],
    callouts: [],
    visualizations: [],
  },
  spiral: {
    futureLinks: [
      'Next: noticing when a change breaks something.',
    ],
  },
  quiz: [
    {
      id: 'css-masterclass-advanced-002-specialized-rendering-contexts-svg-styling-print-optimization-email-client-engineering-quiz-1',
      type: 'choice',
      text: 'What does `currentColor` stand for?',
      options: [
        'The `color` of the element',
        'The last colour that was used',
        'The accent of the system',
        'The colour of the background',
      ],
      answer: 'The `color` of the element',
      hints: [
        'Which property holds the colour of text?',
      ],
      explanation: 'So an icon follows its text, under the mouse and in a dark theme too.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-002-specialized-rendering-contexts-svg-styling-print-optimization-email-client-engineering-quiz-2',
      type: 'choice',
      text: "Your CSS doesn't reach an SVG in an `<img>`. Why?",
      options: [
        'The picture is a document of its own',
        'SVG has no CSS',
        '`<img>` removes the colours',
        'It needs `!important`',
      ],
      answer: 'The picture is a document of its own',
      hints: [
        'Is the drawing part of your page?',
      ],
      explanation: 'Put the SVG into the HTML, or use it as a `mask`.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-002-specialized-rendering-contexts-svg-styling-print-optimization-email-client-engineering-quiz-3',
      type: 'choice',
      text: 'Light text on a dark background is hardly readable on paper. Why?',
      options: [
        "Browsers usually don't print backgrounds",
        'Printers know no white',
        'The font is missing',
        'Paper is dark',
      ],
      answer: "Browsers usually don't print backgrounds",
      hints: [
        'What is missing on the paper?',
      ],
      explanation: 'So set black on white in `@media print`.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-002-specialized-rendering-contexts-svg-styling-print-optimization-email-client-engineering-quiz-4',
      type: 'choice',
      text: 'Which layout works in nearly all e-mail programs?',
      options: [
        'Tables',
        'Grid',
        'Flexbox',
        '`position: absolute`',
      ],
      answer: 'Tables',
      hints: [
        'Which one has been around the longest?',
      ],
      explanation: 'Some versions of Outlook draw e-mails with Word, which knows tables.',
      reviewSection: 'intuition',
    },
  ],
  mentalModel: [
    'I can colour an icon by its text.',
    'I can write a print stylesheet.',
    'I know why e-mails are built differently.',
  ],
  checkpoints: [
    'read-intuition',
  ],
}
