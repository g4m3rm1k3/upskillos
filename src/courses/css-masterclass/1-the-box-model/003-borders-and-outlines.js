// css-masterclass — The Box Model — Lesson 3: Borders and Outlines
// Auto-converted from src/docs/tutorials/css-masterclass/01-the-box-model/*.md
// by scripts/convert_css_lessons.py — see that script for the section mapping.
// Live demos render through JSNotebook (the same HTML/CSS/JS three-tab +
// preview component used across the web/canvas/design courses) — boilerplate
// is pre-filled and editable, never emptied out (these aren't typing drills).

export default {
  id: 'css-masterclass-003-borders-and-outlines',
  slug: 'borders-and-outlines',
  chapter: 1,
  order: 3,
  title: 'Borders and Outlines',
  subtitle: 'The Box Model',
  tags: ['borders-and-outlines', 'border', 'outline', 'border-radius'],

  hook: {
    question: 'What is "Borders and Outlines", and why does it matter?',
    realWorldContext: 'Once you have defined the dimensions, internal padding, and external margin of a box, the mathematical geometry exists, but it might be completely invisible on the screen. **The Problem:** We need a way to draw a physical line denoting the exact edge of an element, and we need to be able to soften the harsh 90-degree corners into curves. **The Solution:** - `border`: Draws a physical stroke exactly between the padding and the margin, consuming space. - `outline`: Draws a decorative stroke outside the border, *without* consuming space. - `border-radius`: Applies a clipping mask to round the corners of the background and the border.',
    previewVisualizationId: 'JSNotebook',
  },

  intuition: {
    prose: [
      'Once you have defined the dimensions, internal padding, and external margin of a box, the mathematical geometry exists, but it might be completely invisible on the screen. **The Problem:** We need a way to draw a physical line denoting the exact edge of an element, and we need to be able to soften the harsh 90-degree corners into curves. **The Solution:** - `border`: Draws a physical stroke exactly between the padding and the margin, consuming space. - `outline`: Draws a decorative stroke outside the border, *without* consuming space. - `border-radius`: Applies a clipping mask to round the corners of the background and the border.',
    ],
    callouts: [
      {
        type: 'definition',
        title: 'Complete Grammar',
        body: '### `border`\n- **Formal syntax:** `border: <line-width> || <line-style> || <color>`\n- **Accepted value types:** lengths (`px`, `rem`), keywords (`thin`, `medium`, `thick`), styles (`solid`, `dashed`, `dotted`, etc.), colors (`#hex`, `rgb`, etc.).\n- **Initial value:** `medium none currentcolor`\n- **Inherited:** No.\n- **Animatable:** Yes (Width/Color are animatable; Style is not).\n- **Percentages allowed?:** No.\n- **Computed value:** Absolute pixels for width, absolute color for color.\n- **Applies to:** All elements.\n### `outline`\n- **Formal syntax:** `outline: <outline-width> || <outline-style> || <outline-color>`\n- **Initial value:** `medium none invert` (or `currentcolor`).\n- **Inherited:** No.\n- **Animatable:** Yes.\n- **Percentages allowed?:** No.\n- **Applies to:** All elements.\n### `border-radius`\n- **Formal syntax:** `border-radius: <length-percentage>{1,4} [ / <length-percentage>{1,4} ]?`\n- **Initial value:** `0`.\n- **Inherited:** No.\n- **Animatable:** Yes.\n- **Percentages allowed?:** Yes (Resolves against the corresponding box dimension—width for horizontal radius, height for vertical).\n- **Applies to:** All elements.',
      },
      {
        type: 'warning',
        title: 'CSS Parsing & Error Recovery',
        body: '```css\n.card {\n  border: 1px red; /* Missing style! */\n  border: 1px solid blurp; /* Invalid color! */\n  border-radius: -10px; /* Invalid radius! */\n}\n```\n\n**Error Recovery:**\n- `border: 1px red;` is **valid but invisible**. The initial value for style is `none`. Because you omitted the style, the browser interprets it as `border: 1px none red;`. It draws a 1px invisible red line.\n- `border: 1px solid blurp;` is dropped entirely.\n- `border-radius: -10px;` is dropped. Radii cannot be negative.',
      },
      {
        type: 'real-world',
        title: 'Accessibility (A11y)',
        body: '**Crucial A11y Rule:** Never, ever write `outline: none;` without providing an alternative focus state! When a user navigates a website using the `Tab` key on a keyboard (because they cannot use a mouse), the browser draws an `outline` around the currently focused element. If you remove the outline because you think it\'s ugly, keyboard users will have no idea where they are on the page. Use `:focus-visible { outline: 2px solid blue; }` to style it beautifully instead of deleting it.',
      },
      {
        type: 'procedure',
        title: 'DevTools & Performance',
        body: '1. Open DevTools -&gt; **Inspect** your card.\n2. In the Styles tab, locate the `border: 1px solid #ccc;` rule.\n3. Click on the color square next to `#ccc` to open the color picker.\n4. Drag the opacity slider down. Notice how the border becomes transparent, but it *doesn\'t* reveal the card\'s background color beneath it. This proves that `border` lives strictly outside the padding layer, not on top of it.\n5. **Performance impact:** `border-radius` can be expensive to render on mobile devices because it requires the GPU to generate an anti-aliased clipping mask. Animating `border-radius` triggers Paint.',
      },
      {
        type: 'strategy',
        title: 'Compare Similar Features',
        body: '### `border` vs `outline`\n- **`border`:** Consumes layout space. Respects `border-radius` (curves with the corners).\n- **`outline`:** Consumes 0 layout space (draws over other elements). Usually does *not* respect `border-radius` in older browsers, but modern browsers attempt to curve it. Best used for focus states.',
      },
      {
        type: 'strategy',
        title: 'Decision Guide',
        body: '- **I want a permanent visible edge around my box** -&gt; `border`\n- **I want to highlight an element when the user tabs to it** -&gt; `outline`\n- **I want to make a circle for a user avatar** -&gt; `border-radius: 50%;` (requires a square width/height)',
      },
    ],
    visualizations: [
      {
        id: 'JSNotebook',
        title: 'Hands-On: Borders and Outlines',
        caption: 'Edit any tab and click Run to see it render live.',
        props: {
          lesson: {
            title: 'Borders and Outlines',
            subtitle: 'Predict what each page shows, then run it. Solve the challenge at the end.',
            cells: [
              {
                id: 1,
                type: 'js',
                plainPage: true,
                instruction: '**Checkpoint 1: The Circle**\n\n**Question:** What shape is drawn on the screen?',
                explanation: 'A **perfect circle**. When `border-radius` uses percentages, 50% means the curve starts exactly halfway down the edge. On a perfect square, 50% creates a circle. (If it were a rectangle, 50% would create an oval).',
                html: '<div class="box">box</div>',
                css: '  .box {\n    width: 200px;\n    height: 200px;\n    background: blue;\n    border-radius: 50%;\n  }',
                outputHeight: 180,
              },
              {
                id: 2,
                type: 'js',
                plainPage: true,
                instruction: '**Checkpoint 2: Outline vs Border Geometry**\n\n**Question:** Which box takes up more physical space on the webpage layout?',
                explanation: '**Box 1 (Red)** takes up more space. `border` physically pushes surrounding elements away to make room for its 50px thickness. `outline` takes up 0 pixels in the layout engine—it draws its 50px blue line directly on top of whatever is next to it, overlapping it completely.',
                html: '<div class="box-1">box-1</div>\n<div class="box-2">box-2</div>',
                css: '  .box-1 { border: 50px solid red; width: 100px; height: 100px; }\n  .box-2 { outline: 50px solid blue; width: 100px; height: 100px; }',
                outputHeight: 180,
              },
              {
                id: 'challenge',
                type: 'challenge',
                plainPage: true,
                instruction: '### A round badge\n\nThe border of this badge does not show, because one part of the shorthand is missing. Repair it, make the badge round, and mark it as selected with an outline that stands a little away from it. The outline must not push the second badge aside.',
                html: '<span class="badge selected">AB</span><span class="badge">CD</span>',
                css: '.badge {\n  display: inline-block;\n  width: 80px;\n  height: 80px;\n  margin: 16px;\n  background: lightblue;\n  border: 4px navy;\n}\n.selected {\n  \n}',
                solutionCss: '.badge {\n  display: inline-block;\n  width: 80px;\n  height: 80px;\n  margin: 16px;\n  background: lightblue;\n  border: 4px solid navy;\n  border-radius: 50%;\n}\n.selected {\n  outline: 3px solid orange;\n  outline-offset: 4px;\n}',
                outputHeight: 170,
                checks: [
                  {
                    label: 'Each badge has a border of 4px that you can see',
                    test: ({ style }) => style('.badge').borderTopWidth === '4px' && style('.badge').borderTopStyle !== 'none',
                  },
                  {
                    label: 'The badges are round',
                    test: ({ style, box }) => {
                      const radius = style('.badge').borderTopLeftRadius
                      return radius.endsWith('%') ? parseFloat(radius) >= 50 : parseFloat(radius) >= box('.badge').width / 2
                    },
                  },
                  {
                    label: 'The selected badge has an outline of 3px or more',
                    test: ({ style }) => style('.selected').outlineStyle !== 'none' && parseFloat(style('.selected').outlineWidth) >= 3,
                  },
                  {
                    label: 'The outline stands away from the badge',
                    test: ({ style }) => parseFloat(style('.selected').outlineOffset) > 0,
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
      'In older CSS, rounding corners required creating 4 separate images (one for each corner) in Photoshop and using absolute positioning to stick them to the corners of a `<div>`. `border-radius` eliminated millions of lines of hacky code across the internet.\n`outline` was historically used for accessibility (focus rings when tabbing through a page). Modern CSS introduced `outline-offset`, allowing the outline to float slightly away from the element, creating a beautiful halo effect.'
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
      'Next lesson: Box Sizing and Overflow.',
    ],
  },

  quiz: [
    {
      id: 'css-masterclass-003-borders-and-outlines-quiz-1',
      type: 'choice',
      text: '`border: 2px red;` shows nothing. Why?',
      options: [
        'The style is missing, and its initial value is none',
        '2px is too thin',
        'The colour must come first',
        'border needs a width on the element',
      ],
      answer: 'The style is missing, and its initial value is none',
      hints: ['A border has three parts. Which one is not there?'],
      explanation: 'A border needs a style such as solid. Without one the style is none, and then the width counts as 0.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-003-borders-and-outlines-quiz-2',
      type: 'choice',
      text: 'A button gets a thicker border on hover, and everything beside it jumps. What avoids the jump?',
      options: [
        'Use an outline for the hover effect',
        'Use a lighter colour',
        'Give the button a margin',
        'Use `border-radius`',
      ],
      answer: 'Use an outline for the hover effect',
      hints: ['Which of the two takes up space?'],
      explanation: 'A border takes part in the layout, so a thicker one pushes the neighbours. An outline is drawn on top and takes no space.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-003-borders-and-outlines-quiz-3',
      type: 'choice',
      text: 'A box is 200px wide and 100px high, with `border-radius: 50%`. What shape is it?',
      options: [
        'An ellipse',
        'A circle',
        'A rectangle with slightly round corners',
        'A diamond',
      ],
      answer: 'An ellipse',
      hints: ['50% of what, in each direction?'],
      explanation: '50% is taken of the width for the horizontal curve and of the height for the vertical one, so the curve follows the box. Only a square becomes a circle.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-003-borders-and-outlines-quiz-4',
      type: 'choice',
      text: 'Why is `*:focus { outline: none; }` a bad idea?',
      options: [
        'People who use the keyboard can\'t see where they are',
        'It makes the page slower',
        'It also removes the borders',
        'It stops the Tab key from working',
      ],
      answer: 'People who use the keyboard can\'t see where they are',
      hints: ['How do you know which button is active when you have no mouse?'],
      explanation: 'The outline shows which link or button Enter will press. Style it as you like, but leave something to see.',
      reviewSection: 'intuition',
    },
  ],

  mentalModel: [
    'I can explain why `outline: none` ruins accessibility.',
    'I know that `border` takes up physical space, but `outline` does not.',
    'I can use `border-radius: 50%` to turn a square into a circle.',
    'I understand that omitting the border `style` makes the border invisible.',
    'I have applied the border and radius to my project code.'
  ],

  checkpoints: ['read-intuition'],
}
