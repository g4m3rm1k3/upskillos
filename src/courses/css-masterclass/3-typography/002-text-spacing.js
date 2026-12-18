// css-masterclass — Typography — Lesson 2: Text Spacing
// Auto-converted from src/docs/tutorials/css-masterclass/03-typography/*.md
// by scripts/convert_css_lessons.py — see that script for the section mapping.
// Live demos render through JSNotebook (the same HTML/CSS/JS three-tab +
// preview component used across the web/canvas/design courses) — boilerplate
// is pre-filled and editable, never emptied out (these aren't typing drills).

export default {
  id: 'css-masterclass-002-text-spacing',
  slug: 'text-spacing',
  chapter: 3,
  order: 2,
  title: 'Text Spacing',
  subtitle: 'Typography',
  tags: ['text-spacing', 'line-height', 'letter-spacing', 'word-spacing'],

  hook: {
    question: 'What is "Text Spacing", and why does it matter?',
    realWorldContext: 'Reading text on a screen is inherently fatiguing for the human eye. **The Problem:** Default browser spacing mashes lines of text together vertically and clumps letters horizontally. If lines are too close, the eye loses its place when dropping to the next line. If they are too far apart, the lines feel disconnected. **The Solution:** We must sculpt the negative space *inside* and *around* the text using CSS text spacing properties (`line-height`, `letter-spacing`, `word-spacing`).',
    previewVisualizationId: 'JSNotebook',
  },

  intuition: {
    prose: [
      'Reading text on a screen is inherently fatiguing for the human eye. **The Problem:** Default browser spacing mashes lines of text together vertically and clumps letters horizontally. If lines are too close, the eye loses its place when dropping to the next line. If they are too far apart, the lines feel disconnected. **The Solution:** We must sculpt the negative space *inside* and *around* the text using CSS text spacing properties (`line-height`, `letter-spacing`, `word-spacing`).',
    ],
    callouts: [
      {
        type: 'definition',
        title: 'Complete Grammar',
        body: '### `line-height`\n- **Formal syntax:** `line-height: normal | <number> | <length> | <percentage>`\n- **Accepted value types:** Unitless numbers (`1.5`), lengths (`px`, `rem`), percentages (`%`), keywords (`normal`).\n- **Initial value:** `normal` (Depends on the user agent, usually computes to ~1.2).\n- **Inherited:** **Yes.**\n- **Animatable:** Yes.\n- **Percentages allowed?:** Yes (Relative to the font size of the element itself).\n- **Computed value:** Absolute length (For percentages/lengths) or the number itself (For unitless numbers).\n- **Applies to:** All elements.\n### `letter-spacing` (Tracking)\n- **Formal syntax:** `letter-spacing: normal | <length>`\n- **Initial value:** `normal`.\n- **Inherited:** **Yes.**\n- **Animatable:** Yes.\n- **Percentages allowed?:** No.\n- **Computed value:** Absolute length.\n### `word-spacing`\n- **Formal syntax:** `word-spacing: normal | <length-percentage>`\n- **Initial value:** `normal`.\n- **Inherited:** **Yes.**',
      },
      {
        type: 'warning',
        title: 'CSS Parsing & Error Recovery',
        body: '```css\np {\n  line-height: -1.5; /* Invalid! */\n  letter-spacing: 2%; /* Invalid! */\n}\n```\n\n**Error Recovery:**\n- `line-height: -1.5;` is dropped. Line-height cannot be negative.\n- `letter-spacing: 2%;` is dropped. Letter spacing accepts lengths (`px`, `em`, `rem`) but *not* percentages in standard CSS.',
      },
      {
        type: 'real-world',
        title: 'Accessibility (A11y)',
        body: '**WCAG Spacing Requirements:** To ensure readability for users with cognitive disabilities (like dyslexia), the WCAG accessibility guidelines state:\n- Line spacing (line-height) must be at least **1.5** (150%) within paragraphs.\n- Letter spacing must be at least **0.12 times** the font size (e.g., `0.12em`).\n- Word spacing must be at least **0.16 times** the font size (e.g., `0.16em`).\nYou don\'t always have to go that far for general UI, but `line-height: 1.5` is the universal baseline for body paragraphs.',
      },
      {
        type: 'procedure',
        title: 'DevTools & Performance',
        body: '1. Open DevTools -> **Inspect** a `<p>` tag.\n2. Look at the box model diagram in the **Computed** tab.\n3. Notice that `line-height` actually increases the *content height* of the text node itself. It adds space evenly above and below the text glyph (called "leading" in traditional typography).\n4. **Performance impact:** Animating `line-height` or `letter-spacing` is brutally expensive. It changes the geometry of the text, causing the words to reflow and wrap differently, triggering **Layout** for the entire page. Never animate these properties on hover.',
      },
      {
        type: 'strategy',
        title: 'Compare Similar Features',
        body: '### `line-height` vs `margin-bottom`\n- **`line-height`:** Adds space *between the lines of a single paragraph*.\n- **`margin-bottom`:** Adds space *between separate paragraphs*.\nDo not use `line-height: 3` to push two paragraphs apart; use `margin`.',
      },
      {
        type: 'strategy',
        title: 'Decision Guide',
        body: '- **I\'m styling a long paragraph of body text** -> `line-height: 1.5;`\n- **I\'m styling a massive, bold `<h1>` headline** -> `line-height: 1.1;` or `1.2` (Headlines need tighter spacing or they look disconnected).\n- **I\'m styling ALL CAPS SUBTITLES** -> `letter-spacing: 0.05em;` (All caps text is very hard to read without extra breathing room between the letters).',
      },
    ],
    visualizations: [
      {
        id: 'JSNotebook',
        title: 'Hands-On: Text Spacing',
        caption: 'Edit any tab and click Run to see it render live.',
        props: {
          lesson: {
            title: 'Text Spacing',
            subtitle: 'Predict what each page shows, then run it. Solve the challenge at the end.',
            cells: [
              {
                id: 1,
                type: 'js',
                plainPage: true,
                instruction: '**Checkpoint 1: The Magic of `em`**\n\n**Question:** In physical pixels, which element has more space between its letters?',
                explanation: 'The **`<h1>`** has more space. The `em` unit is relative to the element\'s *current font size*. For the `h1`, `0.1 * 2rem = 0.2rem` of spacing. For the `p`, it\'s `0.1 * 1rem = 0.1rem`. Using `em` for letter-spacing is brilliant because the spacing scales dynamically if you change the font size!',
                html: '<h1>Heading</h1>\n<p>Paragraph</p>',
                css: '  h1 {\n    font-size: 2rem;\n    letter-spacing: 0.1em;\n  }\n  p {\n    font-size: 1rem;\n    letter-spacing: 0.1em;\n  }',
                outputHeight: 180,
              },
              {
                id: 'challenge',
                type: 'challenge',
                plainPage: true,
                instruction: '### Lines that don\'t collide\n\nThe two lines of the heading overlap, because every element gets lines of 20px. Set the line height on `body` so that each element gets one and a half times its OWN text size. Give the heading tighter lines, between 1 and 1.25 times its size. The label needs letter spacing that grows with its text: a tenth of its size.',
                html: '<p class="label">NEW COURSE</p>\n<h1>Read the weather<br>from the clouds</h1>\n<p class="note">Starts in May. No experience needed.</p>',
                css: 'body {\n  line-height: 20px;\n}\nh1 {\n  font-size: 36px;\n}\n.note {\n  font-size: 14px;\n}\n.label {\n  letter-spacing: 1px;\n}',
                solutionCss: 'body {\n  line-height: 1.5;\n}\nh1 {\n  font-size: 36px;\n  line-height: 1.1;\n}\n.note {\n  font-size: 14px;\n}\n.label {\n  letter-spacing: 0.1em;\n}',
                outputHeight: 260,
                checks: [
                  {
                    label: 'The lines of the note are 21px: 1.5 times its 14px',
                    test: ({ style }) => Math.abs(parseFloat(style('.note').lineHeight) - 21) < 0.1,
                  },
                  {
                    label: 'The lines of the heading are 1 to 1.25 times its size',
                    test: ({ style }) => {
                      const ratio = parseFloat(style('h1').lineHeight) / parseFloat(style('h1').fontSize)
                      return ratio >= 1 && ratio <= 1.25
                    },
                  },
                  {
                    label: 'The letter spacing of the label is a tenth of its text size, also when that changes',
                    test: ({ $, style }) => {
                      $('.label').style.fontSize = '30px'
                      const follows = Math.abs(parseFloat(style('.label').letterSpacing) - 3) < 0.1
                      $('.label').style.fontSize = ''
                      return follows
                    },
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
      '**The Unitless `line-height` Rule** In older codebases, you might see `line-height: 24px` or `line-height: 150%`. Modern CSS best practices mandate using **unitless numbers** (e.g., `line-height: 1.5`). Why? Because of inheritance math. If a parent is `20px` with a `150%` line-height, it computes to `30px`. That `30px` absolute value is inherited by children. If a child has `10px` text, it will still have a massive `30px` line-height! If you use a unitless number (`1.5`), the *multiplier* is inherited, not the computed result. The child will correctly multiply its `10px` text by `1.5` to get `15px`.'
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
      'Next lesson: Text Alignment and Decoration.',
    ],
  },

  quiz: [
    {
      id: 'css-masterclass-002-text-spacing-quiz-1',
      type: 'choice',
      text: '`body { line-height: 1.5; }`. A heading of 40px inherits it. How high are its lines?',
      options: [
        '60px',
        '24px',
        '40px',
        '1.5px',
      ],
      answer: '60px',
      hints: ['Which text size does the heading use?'],
      explanation: 'A number without a unit is inherited as it is, and each element multiplies it by its own text size: 1.5 × 40.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-002-text-spacing-quiz-2',
      type: 'choice',
      text: 'Now it says `body { line-height: 1.5em; }` with text of 16px. How high are the lines of the 40px heading?',
      options: [
        '24px',
        '60px',
        '40px',
        '16px',
      ],
      answer: '24px',
      hints: ['What is passed on: the sum or its result?'],
      explanation: 'With a unit, the body works out 24px first and passes on that result. Lines of 24px under letters of 40px overlap.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-002-text-spacing-quiz-3',
      type: 'choice',
      text: '`letter-spacing: 0.1em` on text of 30px. How much space is added between letters?',
      options: [
        '3px',
        '0.1px',
        '1.6px',
        '30px',
      ],
      answer: '3px',
      hints: ['1em is 30px here.'],
      explanation: 'em is the text size of the element itself: 0.1 × 30. A change of size changes the spacing with it.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-002-text-spacing-quiz-4',
      type: 'choice',
      text: 'Why do large headings get a smaller line height than paragraphs?',
      options: [
        'Large letters need relatively less room between lines',
        'Headings are always one line',
        'It makes them load faster',
        'Browsers require it',
      ],
      answer: 'Large letters need relatively less room between lines',
      hints: ['Picture 1.5 × 60px between two lines of a title.'],
      explanation: 'In long text the eye needs room to find the next line. In a short heading the same proportion leaves wide gaps, and the lines stop looking like one title.',
      reviewSection: 'intuition',
    },
  ],

  mentalModel: [
    'I know why we use unitless numbers (`1.5`) for `line-height` instead of percentages or pixels.',
    'I can explain why `line-height` differs for headlines (`1.1`) vs paragraphs (`1.5`).',
    'I understand why `em` is the perfect unit for `letter-spacing`.',
    'I know not to animate text spacing because it triggers Layout.',
    'I have applied the spacing rules to my project code.'
  ],

  checkpoints: ['read-intuition'],
}
