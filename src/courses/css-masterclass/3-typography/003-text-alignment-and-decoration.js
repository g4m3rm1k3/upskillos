// css-masterclass — Typography — Lesson 3: Text Alignment and Decoration
// Auto-converted from src/docs/tutorials/css-masterclass/03-typography/*.md
// by scripts/convert_css_lessons.py — see that script for the section mapping.
// Live demos render through JSNotebook (the same HTML/CSS/JS three-tab +
// preview component used across the web/canvas/design courses) — boilerplate
// is pre-filled and editable, never emptied out (these aren't typing drills).

export default {
  id: 'css-masterclass-003-text-alignment-and-decoration',
  slug: 'text-alignment-and-decoration',
  chapter: 3,
  order: 3,
  title: 'Text Alignment and Decoration',
  subtitle: 'Typography',
  tags: ['text-alignment-and-decoration', 'text-align', 'text-decoration', 'text-transform'],

  hook: {
    question: 'What is "Text Alignment and Decoration", and why does it matter?',
    realWorldContext: 'Text defaults to sitting on a baseline, aligning to the left edge of its container, and rendering exactly as typed. **The Problem:** UI design requires hierarchy and emphasis. We need titles centered, links underlined, and buttons capitalized, without forcing the content author to physically type "BUTTON" in all-caps in the HTML database. **The Solution:** - `text-align`: Controls the horizontal justification of inline content within its block container. - `text-decoration`: Draws lines over, under, or through the text glyphs. - `text-transform`: Alters the capitalization of the text at the rendering layer, without changing the underlying HTML text data.',
    previewVisualizationId: 'JSNotebook',
  },

  intuition: {
    prose: [
      'Text defaults to sitting on a baseline, aligning to the left edge of its container, and rendering exactly as typed. **The Problem:** UI design requires hierarchy and emphasis. We need titles centered, links underlined, and buttons capitalized, without forcing the content author to physically type "BUTTON" in all-caps in the HTML database. **The Solution:** - `text-align`: Controls the horizontal justification of inline content within its block container. - `text-decoration`: Draws lines over, under, or through the text glyphs. - `text-transform`: Alters the capitalization of the text at the rendering layer, without changing the underlying HTML text data.',
    ],
    callouts: [
      {
        type: 'definition',
        title: 'Complete Grammar',
        body: '### `text-align`\n- **Formal syntax:** `text-align: start | end | left | right | center | justify`\n- **Initial value:** `start` (or `left` in LTR languages).\n- **Inherited:** **Yes.**\n- **Animatable:** No.\n- **Percentages allowed?:** N/A.\n- **Computed value:** The specified keyword.\n- **Applies to:** Block containers (It aligns the *inline* content inside the block, not the block itself!).\n### `text-decoration`\n- **Formal syntax:** `text-decoration: <line> || <style> || <color> || <thickness>`\n- **Accepted value types:** Lines (`underline`, `overline`, `line-through`, `none`), styles (`solid`, `wavy`, `dashed`), colors.\n- **Initial value:** `none`.\n- **Inherited:** **No.** (But it *looks* like it does because the line is drawn across all child text nodes).\n- **Animatable:** Yes (Thickness and color are animatable).\n- **Percentages allowed?:** No.\n- **Computed value:** The individual longhand properties.\n- **Applies to:** All elements.\n### `text-transform`\n- **Formal syntax:** `text-transform: none | capitalize | uppercase | lowercase`\n- **Initial value:** `none`.\n- **Inherited:** **Yes.**\n- **Animatable:** No.\n- **Percentages allowed?:** N/A.',
      },
      {
        type: 'warning',
        title: 'CSS Parsing & Error Recovery',
        body: '```css\n.card {\n  text-align: middle; /* Invalid! */\n  text-transform: titlecase; /* Invalid! */\n}\n```\n\n**Error Recovery:**\n- `text-align: middle;` is dropped. The correct keyword is `center`. (`middle` is used for `vertical-align`, a totally different property).\n- `text-transform: titlecase;` is dropped. The correct keyword is `capitalize`.',
      },
      {
        type: 'real-world',
        title: 'Accessibility (A11y)',
        body: '**The `justify` Trap:** Never use `text-align: justify;` for body paragraphs on the web. While it looks neat in printed books, web browsers do not have the complex hyphenation engines of Adobe InDesign. Justifying text on the web creates "rivers of white space" (massive, uneven gaps between words) that make reading incredibly difficult for users with dyslexia.\n**The ALL CAPS Trap:** Screen readers (software used by blind users) often interpret ALL CAPS text as acronyms. If you type `<p>HELLO</p>` in HTML, the screen reader might read it aloud as "H. E. L. L. O." instead of the word "Hello". **Rule:** Always type the text normally in HTML (`<p>Hello</p>`), and use CSS `text-transform: uppercase;` to make it visually capitalized. The screen reader will read the normal HTML, but the sighted user will see the caps.',
      },
      {
        type: 'procedure',
        title: 'DevTools & Performance',
        body: '1. Open DevTools -> **Inspect** a link (`<a>`).\n2. Add `text-decoration: underline red wavy;`.\n3. Zoom in. Notice how the wavy line cuts directly through the bottom of letters like "y" and "j".\n4. Add `text-underline-offset: 4px;`. Watch the line snap downward, instantly improving readability.\n5. **Performance impact:** These properties are extremely cheap. They trigger Paint, but are heavily optimized by the browser\'s text rendering engine.',
      },
      {
        type: 'strategy',
        title: 'Compare Similar Features',
        body: '### `text-transform: capitalize` vs `uppercase`\n- **`capitalize`:** Transforms only the *first letter* of every word to uppercase (e.g., "hello world" -> "Hello World").\n- **`uppercase`:** Transforms *every letter* to uppercase (e.g., "hello world" -> "HELLO WORLD").',
      },
      {
        type: 'strategy',
        title: 'Decision Guide',
        body: '- **I want to center a paragraph** -> `text-align: center;`\n- **I want my button text to look like yelling, but be accessible** -> `text-transform: uppercase;`\n- **I want to strike out an old price** -> `text-decoration: line-through;`\n- **I want beautiful links** -> `text-decoration: underline; text-underline-offset: 3px;`',
      },
    ],
    visualizations: [
      {
        id: 'JSNotebook',
        title: 'Hands-On: Text Alignment and Decoration',
        caption: 'Edit any tab and click Run to see it render live.',
        props: {
          lesson: {
            title: 'Text Alignment and Decoration',
            subtitle: 'Predict what each page shows, then run it. Solve the challenge at the end.',
            cells: [
              {
                id: 1,
                type: 'js',
                plainPage: true,
                instruction: '**Checkpoint 1: Aligning the Block vs Aligning the Text**\n\n**Question:** Is the blue box centered in the middle of the web page, or is the text "Hello" centered inside the blue box?',
                explanation: 'The **text is centered inside the box**. `text-align` only affects the inline content *inside* the element. It does not move the element itself. (To center the box itself on the page, you would use `margin: 0 auto;`).',
                html: '<div class="box">Hello</div>',
                css: '  .box {\n    width: 200px;\n    color: white;\n    background: blue;\n    text-align: center;\n  }',
                outputHeight: 180,
              },
              {
                id: 'challenge',
                type: 'challenge',
                plainPage: true,
                instruction: '### Two kinds of centre\n\nPut the box in the middle of the page AND the text in the middle of the box: that takes two different properties. Show the title in capitals without typing capitals in the HTML. Move the underline of the link a little lower, so that it does not touch the letters.',
                html: '<div class="box">\n  <p class="title">Opening hours</p>\n  <a href="#">gallery and shop</a>\n</div>',
                css: '.box {\n  width: 220px;\n  padding: 12px;\n  background: lightblue;\n}\n.title {\n  margin: 0 0 8px;\n}\na {\n  \n}',
                solutionCss: '.box {\n  width: 220px;\n  padding: 12px;\n  background: lightblue;\n  margin: 0 auto;\n  text-align: center;\n}\n.title {\n  margin: 0 0 8px;\n  text-transform: uppercase;\n}\na {\n  text-underline-offset: 4px;\n}',
                outputHeight: 130,
                checks: [
                  {
                    label: 'The box is in the middle of the page',
                    test: ({ box }) => {
                      const [card, page] = [box('.box'), box('body')]
                      return Math.abs((card.left - page.left) - (page.right - card.right)) <= 1
                    },
                  },
                  {
                    label: 'The text is in the middle of the box',
                    test: ({ style }) => style('.title').textAlign === 'center',
                  },
                  {
                    label: 'The title shows in capitals, and the HTML still says "Opening hours"',
                    test: ({ $, style }) => style('.title').textTransform === 'uppercase' && $('.title').textContent === 'Opening hours',
                  },
                  {
                    label: 'The underline is 3px or more below its usual place',
                    test: ({ style }) => parseFloat(style('a').textUnderlineOffset) >= 3,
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
      '**Logical Alignment** In the past, we wrote `text-align: left;` and `text-align: right;`. Modern CSS strongly encourages **logical properties**: `text-align: start;` and `text-align: end;`. If your website is translated into Arabic (a Right-To-Left language), `start` automatically becomes the right side of the screen, and `end` becomes the left side. If you hardcode `left`, your layout breaks in RTL languages.\n**Modern Underlines** Historically, `text-decoration: underline` drew a harsh, thick line directly through the descenders of letters like "p" and "g", making them hard to read. Modern CSS introduced `text-underline-offset` and `text-decoration-thickness` to push the line down and thin it out, creating beautiful, magazine-quality links.'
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
      'Next lesson: Whitespace and Lists.',
    ],
  },

  quiz: [
    {
      id: 'css-masterclass-003-text-alignment-and-decoration-quiz-1',
      type: 'choice',
      text: 'A box of 200px has `text-align: center`. What moves?',
      options: [
        'The text inside the box',
        'The box on the page',
        'Both the box and its text',
        'Nothing, without a margin',
      ],
      answer: 'The text inside the box',
      hints: ['The name of the property says what it aligns.'],
      explanation: 'text-align places the lines inside an element. To place the box itself, share out the space beside it with margin: 0 auto.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-003-text-alignment-and-decoration-quiz-2',
      type: 'choice',
      text: 'Why write `text-align: start` and not `left`?',
      options: [
        'In Arabic or Hebrew text starts at the right',
        'It is faster',
        'left has been removed from CSS',
        'start also centres short lines',
      ],
      answer: 'In Arabic or Hebrew text starts at the right',
      hints: ['Where does a line begin in a language that is read from right to left?'],
      explanation: 'start means the side where reading begins, whichever that is, so one rule fits every language.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-003-text-alignment-and-decoration-quiz-3',
      type: 'choice',
      text: 'Why use `text-transform: uppercase` and not capitals in the HTML?',
      options: [
        'The text stays normal for screen readers and copying',
        'It uses less memory',
        'Capitals are not allowed in HTML',
        'It makes the text bold',
      ],
      answer: 'The text stays normal for screen readers and copying',
      hints: ['Who reads the HTML without seeing the page?'],
      explanation: 'Some screen readers spell words in capitals letter by letter. CSS changes the look only, and you can undo it in one place.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-003-text-alignment-and-decoration-quiz-4',
      type: 'choice',
      text: 'What makes `text-align: justify` hard to read in a narrow column?',
      options: [
        'Uneven gaps between the words',
        'The text gets smaller',
        'The lines get longer',
        'The last line disappears',
      ],
      answer: 'Uneven gaps between the words',
      hints: ['Where does the extra width of a short line go?'],
      explanation: 'Every line is stretched to full width by widening the spaces. With few words on a line the gaps get large, which is tiring and worst for readers with dyslexia.',
      reviewSection: 'intuition',
    },
  ],

  mentalModel: [
    'I know why we use `text-align: start` instead of `left` (Internationalization).',
    'I understand why typing ALL CAPS in HTML ruins accessibility.',
    'I know why `text-align: justify` is terrible for dyslexia on the web.',
    'I can use `text-underline-offset` to make readable links.',
    'I understand that `text-align` centers the text, not the box.',
    'I have applied the alignment and decoration to my project code.'
  ],

  checkpoints: ['read-intuition'],
}
