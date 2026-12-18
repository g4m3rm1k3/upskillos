// css-masterclass — Sizing And Units — Lesson 3: Advanced Units (ch, ex, cq)
// Auto-converted from src/docs/tutorials/css-masterclass/04-sizing-and-units/*.md
// by scripts/convert_css_lessons.py — see that script for the section mapping.
// Live demos render through JSNotebook (the same HTML/CSS/JS three-tab +
// preview component used across the web/canvas/design courses) — boilerplate
// is pre-filled and editable, never emptied out (these aren't typing drills).

export default {
  id: 'css-masterclass-003-advanced-units-ch-ex-cq',
  slug: 'advanced-units-ch-ex-cq',
  chapter: 4,
  order: 3,
  title: 'Advanced Units (ch, ex, cq)',
  subtitle: 'Sizing And Units',
  tags: ['advanced-units-ch-ex-cq'],

  hook: {
    question: 'What is "Advanced Units (ch, ex, cq)", and why does it matter?',
    realWorldContext: 'Sometimes, measuring elements based on the root font size (`rem`) or the glass of the screen (`vw`) isn\'t precise enough for advanced UI design. **The Problem:** - If you are building a text input, you often want it to be exactly "20 characters wide", but `rem` doesn\'t measure character width. - If you are building a component (like a Card) that gets placed in a tiny sidebar *and* a massive main grid, viewport units (`vw`) are useless because the component\'s design needs to react to its *local container*, not the whole screen. **The Solution:** - **Character Units (`ch`, `ex`):** Units derived from the physical dimensions of the specific font currently being rendered. - **Container Query Units (`cqw`, `cqh`):** Modern units derived from the specific parent container rather than the global viewport.',
    previewVisualizationId: 'JSNotebook',
  },

  intuition: {
    prose: [
      'Sometimes, measuring elements based on the root font size (`rem`) or the glass of the screen (`vw`) isn\'t precise enough for advanced UI design. **The Problem:** - If you are building a text input, you often want it to be exactly "20 characters wide", but `rem` doesn\'t measure character width. - If you are building a component (like a Card) that gets placed in a tiny sidebar *and* a massive main grid, viewport units (`vw`) are useless because the component\'s design needs to react to its *local container*, not the whole screen. **The Solution:** - **Character Units (`ch`, `ex`):** Units derived from the physical dimensions of the specific font currently being rendered. - **Container Query Units (`cqw`, `cqh`):** Modern units derived from the specific parent container rather than the global viewport.',
    ],
    callouts: [
      {
        type: 'definition',
        title: 'Complete Grammar',
        body: '### Typographic Units\n- **`ch` (Character):** Represents the exact width of the number "0" (zero) in the element\'s current font and size.\n- **`ex` (x-height):** Represents the height of the lowercase letter "x" in the element\'s current font.\n- **Initial value / Inherited / Animatable:** N/A (These are value types).\n- **Applies to:** Any property that accepts a length.\n### Container Query Units (Level 5 Modern CSS)\n- **`cqw` (Container Query Width):** 1% of the width of the nearest *query container*.\n- **`cqh` (Container Query Height):** 1% of the height of the nearest *query container*.\n- **`cqi` (Inline) / `cqb` (Block):** Logical equivalents (usually width and height, respectively).\n*(Crucial Note: Container units ONLY work if you have explicitly defined a parent as a container using `container-type: inline-size;`).*',
      },
      {
        type: 'warning',
        title: 'CSS Parsing & Error Recovery',
        body: '```css\n.card {\n  width: 50CH; /* Valid, but bad practice. */\n  width: 10 cqw; /* Invalid! */\n}\n```\n\n**Error Recovery:**\n- `width: 50CH;` is valid because CSS units are case-insensitive. However, convention mandates lowercase.\n- `width: 10 cqw;` is dropped due to the space.',
      },
      {
        type: 'real-world',
        title: 'Accessibility (A11y)',
        body: 'Using `ch` for `max-width` is highly accessible. Because `ch` is tied to the font size, if a visually impaired user increases their font size to 24px, the `65ch` max-width automatically expands physically on the screen to accommodate 65 of the new, massive characters. If you had used `max-width: 600px`, the 24px text would have wrapped aggressively after only 20 characters.',
      },
      {
        type: 'procedure',
        title: 'DevTools & Performance',
        body: '1. Open DevTools -&gt; **Inspect** an element with `width: 20ch;`.\n2. Go to the Styles tab and change the `font-family` from a standard font to `monospace` (like Courier New).\n3. Watch the physical width of the box jump!\n4. **Explanation:** Monospace fonts have very wide "0" characters compared to standard fonts. Because `ch` is literally measuring the "0" of the current font, changing the font physically changes the size of the box!\n5. **Performance impact:** Very fast, but changing a font file late in the loading process will trigger a massive Layout shift as all `ch` and `ex` values instantly recalculate.',
      },
      {
        type: 'strategy',
        title: 'Compare Similar Features',
        body: '### `vw` vs `cqw`\n- **`vw`:** Measures the glass of the monitor. Useful for full-page hero sections.\n- **`cqw`:** Measures the parent container. Useful for reusable components that don\'t know where they will be placed on the screen.',
      },
      {
        type: 'strategy',
        title: 'Decision Guide',
        body: '- **I want a blog post to have perfect readable line lengths** -&gt; `max-width: 65ch;`\n- **I want an icon to perfectly match the height of the lowercase text next to it** -&gt; `height: 1ex;`\n- **I want a text input that fits a 5-digit zip code perfectly** -&gt; `width: 5ch;` (Assuming a monospace font).',
      },
    ],
    visualizations: [
      {
        id: 'JSNotebook',
        title: 'Hands-On: Advanced Units (ch, ex, cq)',
        caption: 'Edit any tab and click Run to see it render live.',
        props: {
          lesson: {
            title: 'Advanced Units (ch, ex, cq)',
            subtitle: 'Predict what each page shows, then run it. Solve the challenge at the end.',
            cells: [
              {
                id: 1,
                type: 'js',
                plainPage: true,
                instruction: '**Checkpoint 1: The Zero Measure**\n\n**Question:** The input is 10 `ch` wide, and the user typed 10 "W"s. Will the 10 "W"s fit perfectly inside the input box without scrolling?',
                explanation: '**No, they will overflow.** The `ch` unit measures the width of the "0" (zero) character. In non-monospace fonts (like Arial), a "W" is significantly wider than a "0". Therefore, 10 "W"s take up more space than 10 "0"s. The text will not fit. (If the font was monospace, they would fit perfectly).',
                html: '<input type="text" value="WWWWWWWWWW">',
                css: '  input {\n    font-family: Arial, sans-serif;\n    width: 10ch;\n  }',
                outputHeight: 180,
              },
              {
                id: 'challenge',
                type: 'challenge',
                plainPage: true,
                instruction: '### Sizes that know their place\n\nLimit the article to 40 characters per line, with the unit made for that. Then the two cards: the name must be a tenth of the width of ITS OWN card, so 20px in the wide one and 12px in the narrow one. For that, the card must become a container.',
                html: '<p class="article">A line of text is easy to read when the eye finds the start of the next line without searching for it.</p>\n<div class="card wide"><b class="name">Ada</b></div>\n<div class="card narrow"><b class="name">Ada</b></div>',
                css: '.article {\n  max-width: 900px;\n}\n.card {\n  margin-bottom: 8px;\n  background: lightblue;\n}\n.wide { width: 200px; }\n.narrow { width: 120px; }\n.name {\n  font-size: 3vw;\n}',
                solutionCss: '.article {\n  max-width: 40ch;\n}\n.card {\n  margin-bottom: 8px;\n  background: lightblue;\n  container-type: inline-size;\n}\n.wide { width: 200px; }\n.narrow { width: 120px; }\n.name {\n  font-size: 10cqw;\n}',
                outputHeight: 200,
                checks: [
                  {
                    label: 'The article is at most 40 zeros wide',
                    test: ({ $, style }) => {
                      const zeros = document.createElement('span')
                      zeros.textContent = '0'.repeat(40)
                      zeros.style.cssText = 'position:absolute; white-space:nowrap'
                      $('.article').append(zeros)
                      const width = zeros.getBoundingClientRect().width
                      zeros.remove()
                      return Math.abs(parseFloat(style('.article').maxWidth) - width) < 4
                    },
                  },
                  {
                    label: 'The name in the wide card is 20px',
                    test: ({ style }) => Math.abs(parseFloat(style('.wide .name').fontSize) - 20) < 0.5,
                  },
                  {
                    label: 'The name in the narrow card is 12px',
                    test: ({ style }) => Math.abs(parseFloat(style('.narrow .name').fontSize) - 12) < 0.5,
                  },
                ],
              },
            ],
          },
        },
      },
    ],
  },

  math: { prose: [], callouts: [], visualizations: [] },

  rigor: {
    prose: [
      '**The Optimal Reading Width** Print designers have known for centuries that the optimal line length for human reading is between 45 and 75 characters. If a line is longer than 80 characters, the eye struggles to track back to the start of the next line. In modern CSS, we enforce this typographically using the `ch` unit:\n\n```css\n.article-body {\n  max-width: 65ch; /* Never let the text get wider than 65 characters! */\n}\n```\n\n**The Container Revolution** Historically, responsive design required Media Queries (`@media (max-width: 800px)`), which looked at the *screen size*. But a `.card` in a narrow sidebar looks identical to a `.card` on a narrow mobile phone. Container Queries allow the `.card` to size its internal fonts based on the width of the *sidebar*, not the screen.\n\n```css\n.card-title {\n  font-size: 5cqw; /* 5% of the card\'s width, not the screen\'s width */\n}\n```'
    ],
    callouts: [],
    visualizations: [],
  },

  examples: [],
  challenges: [],
  semantics: { core: [] },

  spiral: {
    recoveryPoints: [
      'If the live preview doesn\'t match what you expected, open the CSS tab and change one property at a time.',
      'Use your browser\'s own DevTools (right-click -> Inspect) on the rendered preview to see the real computed values.',
    ],
    futureLinks: [
      'Next lesson: CSS Math Functions.',
    ],
  },

  quiz: [
    {
      id: 'css-masterclass-003-advanced-units-ch-ex-cq-quiz-1',
      type: 'choice',
      text: 'What does `1ch` measure?',
      options: [
        'The width of the character 0',
        'The width of the letter W',
        'The average width of a letter',
        'The height of a capital',
      ],
      answer: 'The width of the character 0',
      hints: ['One character is picked as the measure.'],
      explanation: 'It is the 0 of the font in use. In most fonts an i is narrower and a W wider, so 10ch holds about ten characters.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-003-advanced-units-ch-ex-cq-quiz-2',
      type: 'choice',
      text: 'You change the font of a paragraph with `max-width: 60ch`. What can happen to its width?',
      options: [
        'It changes, because the 0 of the new font is wider or narrower',
        'Nothing, 60ch is fixed',
        'It becomes 60px',
        'It always gets wider',
      ],
      answer: 'It changes, because the 0 of the new font is wider or narrower',
      hints: ['Is a 0 equally wide in every font?'],
      explanation: 'ch depends on the font. That is the point of it: the line keeps about the same number of characters.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-003-advanced-units-ch-ex-cq-quiz-3',
      type: 'choice',
      text: 'What is the difference between `10vw` and `10cqw`?',
      options: [
        'vw measures the window, cqw the nearest container',
        'cqw measures the height',
        'They are the same on phones',
        'vw is for text and cqw for boxes',
      ],
      answer: 'vw measures the window, cqw the nearest container',
      hints: ['A card in a side column: what should it look at?'],
      explanation: 'With cqw the same card fits itself to a wide page and to a narrow side column, in one window.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-003-advanced-units-ch-ex-cq-quiz-4',
      type: 'choice',
      text: 'You use `5cqw` but no parent has `container-type`. What does it measure?',
      options: [
        'The window',
        'Nothing, it is 0',
        'The direct parent',
        'The body',
      ],
      answer: 'The window',
      hints: ['What is left to measure?'],
      explanation: 'Without a container the unit falls back to the small viewport. If sizes don\'t follow the card, look for a missing container-type.',
      reviewSection: 'intuition',
    },
  ],

  mentalModel: [
    'I can explain why `ch` physically changes size if I change the font.',
    'I know that `ch` measures the "0" character, not the average character.',
    'I understand why `65ch` is used for optimal reading lengths.',
    'I can explain the difference between a viewport unit (`vw`) and a container unit (`cqw`).',
    'I have applied the `ch` constraint to my project code.'
  ],

  checkpoints: ['read-intuition'],
}
