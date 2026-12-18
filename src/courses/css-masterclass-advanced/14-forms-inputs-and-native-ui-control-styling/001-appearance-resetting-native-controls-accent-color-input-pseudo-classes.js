export default {
  id: 'css-masterclass-advanced-001-appearance-resetting-native-controls-accent-color-input-pseudo-classes',
  slug: 'appearance-resetting-native-controls-accent-color-input-pseudo-classes',
  chapter: 14,
  order: 1,
  title: 'Form controls: appearance, accent-color and focus',
  subtitle: 'Forms Inputs and Native Ui Control Styling',
  tags: ['forms', 'appearance', 'accent-color', 'focus-visible', 'field-sizing'],
  hook: {
    question: 'Why do buttons and fields ignore the font of your page, and why can you colour a checkbox with one line today when it used to take thirty?',
    realWorldContext: 'Fields, buttons and checkboxes are drawn by the browser, and they bring a great deal with them: the keyboard, the focus, the voice of a screen reader. The art is to change the look without losing any of that.',
    previewVisualizationId: 'JSNotebook',
  },
  intuition: {
    prose: [
      `### They don't inherit

The browser's own stylesheet gives controls a font and a size of their own, often 13.33px. So one rule belongs in every project:

\`\`\`css
button, input, select, textarea { font: inherit; color: inherit; }
\`\`\`

Text in a field should be at least 16px on phones. iPhones zoom into the page when a field has smaller text.`,
      `### Three levels

Take the first that is enough:

1. **\`accent-color: teal\`** colours checkboxes, radio buttons, ranges and progress bars. The browser picks a check mark that can be seen on it. One line, and everything goes on working.
2. **Ordinary properties**: border, padding and background work on text fields and buttons.
3. **\`appearance: none\`** takes away the look the system gives a control. You then draw all of it yourself: every state, for every user.`,
      `### The states

| Selector | When |
|---|---|
| \`:checked\` | ticked |
| \`:disabled\` | switched off |
| \`:focus-visible\` | has the focus, and the person needs to see it |
| \`:focus-within\` | something inside has the focus |
| \`:read-only\`, \`:required\` | as the HTML says |

\`:focus\` is also true after a click with the mouse. \`:focus-visible\` is true when the browser thinks a mark is needed: with the keyboard always, and in text fields always.`,
      `### Never remove the outline without a substitute

\`outline: none\` leaves people who use the keyboard blind. Replace it:

\`\`\`css
:focus-visible { outline: 3px solid steelblue; outline-offset: 2px; }
\`\`\`

An outline takes no room, so nothing moves. It needs a contrast of at least 3 with what is around it.`,
    ],
    callouts: [
      {
        type: 'strategy',
        title: 'Fields that grow with their text',
        body: "`field-sizing: content` makes a `<textarea>`, an `<input>` or a `<select>` as large as what is in it. Add `min-height` and `max-height` as limits. Firefox doesn't have it yet: there the field keeps its normal size.",
      },
    ],
    visualizations: [
      {
        id: 'JSNotebook',
        title: 'Try it: Form controls: appearance, accent-color and focus',
        props: {
          lesson: {
            title: 'Form controls: appearance, accent-color and focus',
            subtitle: 'Decide what each page will show, then run it. Solve the challenge at the end.',
            cells: [
              {
                id: 1,
                type: 'js',
                plainPage: true,
                instruction: `### Who inherits?

**Predict first:** the page has a font size of 22px. Which of these have it too?`,
                explanation: "The paragraph and the label. The **button** and the **field** have 13.33px: the browser's own stylesheet sets their font, and a rule that matches the element always beats an inherited value.",
                html: `<div class="page">
  <p>A paragraph</p>
  <label>A label</label>
  <button>A button</button>
  <input value="A field">
</div>`,
                css: '.page { font-size: 22px; font-family: Georgia, serif; }',
                startCode: `for (const name of ["p", "label", "button", "input"]) {
  console.log(name.padEnd(7), getComputedStyle(document.querySelector(name)).fontSize);
}`,
                outputHeight: 150,
              },
              {
                id: 'challenge',
                type: 'challenge',
                plainPage: true,
                instruction: `### A form that belongs to the page

1. The field and the button have the font and size of the page.
2. The checkbox is \`teal\`, with one line.
3. Anything that has a **visible** focus gets an outline of 3px, 2px away from the edge.
4. The button that is switched off is half see-through.`,
                html: `<div class="page">
  <label>Name <input class="name" value="Ada"></label>
  <p><label><input class="box" type="checkbox" checked> Send me the news</label></p>
  <button class="send">Send</button>
  <button class="later" disabled>Later</button>
</div>`,
                css: `.page { font: 18px Georgia, serif; }
`,
                solutionCss: `.page { font: 18px Georgia, serif; }

input, button { font: inherit; }
.box { accent-color: teal; }
:focus-visible { outline: 3px solid steelblue; outline-offset: 2px; }
:disabled { opacity: 0.5; }`,
                outputHeight: 170,
                checks: [
                  {
                    label: 'The field and both buttons have 18px Georgia',
                    test: ({ style }) => ['.name', '.send', '.later'].every((s) => style(s).fontSize === '18px' && style(s).fontFamily.includes('Georgia')),
                  },
                  {
                    label: 'The checkbox is teal, and still drawn by the browser',
                    test: ({ style }) => style('.box').accentColor === 'rgb(0, 128, 128)' && style('.box').appearance !== 'none',
                  },
                  {
                    label: 'A field with the focus has an outline of 3px, 2px away',
                    test: ({ $, style }) => { $('.name').focus(); const s = style('.name'); const ok = s.outlineWidth === '3px' && s.outlineStyle !== 'none' && s.outlineOffset === '2px'; $('.name').blur(); return ok },
                  },
                  {
                    label: 'Only the button that is switched off is half see-through',
                    test: ({ style }) => style('.later').opacity === '0.5' && style('.send').opacity === '1',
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
      `### A select of your own

For a long time the list that opens from a \`<select>\` couldn't be styled, so many sites built one from \`<div>\`s and lost the keyboard on the way. \`appearance: base-select\` on the \`<select>\` and on \`::picker(select)\` makes it an ordinary part of the page that you can style. It is new, and other browsers simply show the normal list.

### High contrast

In Windows' contrast themes, the browser replaces your colours with those the person has chosen. A box drawn with \`background\` alone then disappears. Keep a border, even a see-through one: \`border: 2px solid transparent\` becomes visible there. Test it with \`@media (forced-colors: active)\`.

### Switched off, but how?

A disabled button can't get the focus, so a person with a screen reader may never learn that it is there, or why it doesn't work. Often it is better to leave it active and to say what is missing when someone presses it.`,
    ],
    callouts: [],
    visualizations: [],
  },
  spiral: {
    futureLinks: [
      'Next: telling people what is wrong, at the right moment.',
    ],
  },
  quiz: [
    {
      id: 'css-masterclass-advanced-001-appearance-resetting-native-controls-accent-color-input-pseudo-classes-quiz-1',
      type: 'choice',
      text: 'What is the shortest way to make a checkbox fit your colours?',
      options: [
        '`accent-color`',
        '`background-color`',
        '`appearance: none` and `::before`',
        '`filter: hue-rotate()`',
      ],
      answer: '`accent-color`',
      hints: [
        'One line, and the browser does the rest.',
      ],
      explanation: 'All the states and the keyboard keep working.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-001-appearance-resetting-native-controls-accent-color-input-pseudo-classes-quiz-2',
      type: 'choice',
      text: 'Why use `:focus-visible` and not `:focus`?',
      options: [
        'It shows the outline to those who need it',
        'It works in more browsers',
        'It is stronger',
        'It also works on `<div>`',
      ],
      answer: 'It shows the outline to those who need it',
      hints: [
        'When does a mark help: after a click or after Tab?',
      ],
      explanation: "After a mouse click on a button it usually isn't true. With the Tab key it always is.",
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-001-appearance-resetting-native-controls-accent-color-input-pseudo-classes-quiz-3',
      type: 'choice',
      text: "Why doesn't a button take on the font of the page?",
      options: [
        "The browser's own stylesheet sets one for it",
        'Buttons are pictures',
        'Fonts are never inherited',
        'It needs a `<span>`',
      ],
      answer: "The browser's own stylesheet sets one for it",
      hints: [
        'What beats an inherited value?',
      ],
      explanation: '`font: inherit` gives it back.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-001-appearance-resetting-native-controls-accent-color-input-pseudo-classes-quiz-4',
      type: 'choice',
      text: 'What do you take on with `appearance: none`?',
      options: [
        'You must draw every state yourself',
        'The control stops working',
        'The label disappears',
        "The form can't be sent",
      ],
      answer: 'You must draw every state yourself',
      hints: [
        'What has the system done for you until now?',
      ],
      explanation: 'Ticked, focused, switched off, high contrast: all of it is up to you.',
      reviewSection: 'intuition',
    },
  ],
  mentalModel: [
    'I can make controls fit my page in three levels.',
    'I always leave a visible focus.',
    "I know why fields don't inherit the font.",
  ],
  checkpoints: [
    'read-intuition',
  ],
}
