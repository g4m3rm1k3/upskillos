export default {
  id: 'css-masterclass-advanced-002-form-validation-styling-autofill-hooks-placeholder-shown-custom-switches',
  slug: 'form-validation-styling-autofill-hooks-placeholder-shown-custom-switches',
  chapter: 14,
  order: 2,
  title: 'Validation, autofill and a switch of your own',
  subtitle: 'Forms Inputs and Native Ui Control Styling',
  tags: ['forms', ':user-invalid', ':placeholder-shown', ':autofill', 'switch'],
  hook: {
    question: 'You open a form, and before you have typed anything, half of it is red. What did its author do wrong?',
    realWorldContext: 'The browser checks fields by itself and tells your CSS the result. What matters is the moment at which you show it.',
    previewVisualizationId: 'JSNotebook',
  },
  intuition: {
    prose: [
      `### The browser checks

\`required\`, \`type="email"\`, \`min\`, \`maxlength\` and \`pattern\` in the HTML are rules. Each field is always either \`:valid\` or \`:invalid\`, from the very first moment. An empty required field is invalid, before anyone has had a chance.`,
      `### The right moment

\`:user-invalid\` waits until the person has **finished** with the field: they changed it and left it, or tried to send the form. So:

\`\`\`css
input:user-invalid { border-color: crimson; }
input:user-valid   { border-color: seagreen; }
\`\`\`

Once it is red, it turns green as soon as the value is right. That is exactly what you want: late to scold, quick to praise.

To show a message with it: \`input:user-invalid + .hint { display: block }\`. Connect the two in the HTML with \`aria-describedby\`, so that a screen reader reads it out.`,
      `### Is something in it?

\`:placeholder-shown\` is true while the placeholder can be seen, so while the field is **empty**. It needs a \`placeholder\`, and a single space is enough. That makes a label that moves up as soon as there is text: \`input:not(:placeholder-shown) + label { … }\`.

A placeholder doesn't replace a label. It is gone at the very moment when you want to check what belongs in the field.`,
      `### A switch

A switch is a checkbox with another look. Keep the real \`<input type="checkbox">\`, take its look away and draw two parts: the track is the input itself, and the knob is its \`::before\`.

(Pseudo-elements aren't meant for inputs. But on a checkbox with \`appearance: none\`, all browsers draw them.)

Because it is a real checkbox, the space bar, the label and the form go on working. Add \`role="switch"\`, and a screen reader says "on" and "off".`,
    ],
    callouts: [
      {
        type: 'warning',
        title: 'Autofill brings its own colour',
        body: "When the browser fills in an address, it gives the field a background that `background-color` can't override. `input:autofill { box-shadow: 0 0 0 100px white inset; -webkit-text-fill-color: black }` covers it. Ask yourself first whether you need to: the colour tells people that the browser has filled it in.",
      },
    ],
    visualizations: [
      {
        id: 'JSNotebook',
        title: 'Try it: Validation, autofill and a switch of your own',
        props: {
          lesson: {
            title: 'Validation, autofill and a switch of your own',
            subtitle: 'Decide what each page will show, then run it. Solve the challenge at the end.',
            cells: [
              {
                id: 1,
                type: 'js',
                plainPage: true,
                instruction: `### Too early, or at the right time?

**Predict first:** run it and touch nothing. Which field is red? Then type \`x\` in the second one and leave it.`,
                explanation: 'The **first** is red at once: it is empty and required, so it is invalid. The second waits until you have typed something and gone on to another field. Put it right, and the red goes away while you type.',
                html: `<p><input class="a" type="email" required placeholder="invalid" aria-label="First address"></p>
<p><input class="b" type="email" required placeholder="user-invalid" aria-label="Second address"></p>`,
                css: `input { border: 3px solid lightgray; padding: 6px; }

.a:invalid { border-color: crimson; }
.b:user-invalid { border-color: crimson; }`,
                outputHeight: 130,
              },
              {
                id: 'challenge',
                type: 'challenge',
                plainPage: true,
                instruction: `### Build the switch

The checkbox has lost its look. Draw the switch.

1. The knob: a white circle of 20px, 2px from the edges of the track.
2. When it is **on**, the track is \`seagreen\` and the knob stands on the right.
3. With the keyboard you see an outline of at least 2px.

Keep the real checkbox. Move the knob with \`transform\` or \`translate\`.`,
                html: '<label class="row"><input class="switch" type="checkbox" role="switch"> Dark mode</label>',
                css: `.row { display: flex; align-items: center; gap: 10px; }

.switch {
  appearance: none;
  box-sizing: border-box;
  margin: 4px;
  width: 48px;
  height: 24px;
  padding: 2px;
  border-radius: 12px;
  background: gray;
}
`,
                solutionCss: `.row { display: flex; align-items: center; gap: 10px; }

.switch {
  appearance: none;
  box-sizing: border-box;
  margin: 4px;
  width: 48px;
  height: 24px;
  padding: 2px;
  border-radius: 12px;
  background: gray;
}

.switch::before {
  content: "";
  display: block;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: white;
  transition: transform 0.2s;
}

.switch:checked { background: seagreen; }
.switch:checked::before { transform: translateX(24px); }
.switch:focus-visible { outline: 3px solid steelblue; outline-offset: 2px; }`,
                outputHeight: 70,
                checks: [
                  {
                    label: 'The knob is a white circle of 20px',
                    test: ({ style }) => { const s = style('.switch', '::before'); return s.content !== 'none' && s.width === '20px' && s.height === '20px' && s.backgroundColor === 'rgb(255, 255, 255)' && parseFloat(s.borderTopLeftRadius) >= 10 },
                  },
                  {
                    label: 'On, the track is green. Off, it is grey',
                    test: ({ $, style }) => { const input = $('.switch'); input.style.transition = 'none'; input.checked = true; const on = style('.switch').backgroundColor; input.checked = false; const off = style('.switch').backgroundColor; input.style.transition = ''; return on === 'rgb(46, 139, 87)' && off === 'rgb(128, 128, 128)' },
                  },
                  {
                    label: 'On, the knob moves 24px to the right',
                    test: () => [...document.querySelector('#cell-css').sheet.cssRules].some((rule) => /:checked::?before/.test(rule.selectorText ?? '') && /24px|100%|120%/.test(rule.style.transform + rule.style.translate)),
                  },
                  {
                    label: 'There is a visible focus',
                    test: () => [...document.querySelector('#cell-css').sheet.cssRules].some((rule) => /:focus/.test(rule.selectorText ?? '') && parseFloat(rule.style.outlineWidth) >= 2),
                  },
                  {
                    label: 'It is still a real checkbox',
                    test: ({ $ }) => $('.switch').type === 'checkbox' && getComputedStyle($('.switch')).display !== 'none',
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
      `### Never \`display: none\` for the real control

Many switches hide the checkbox with \`display: none\` and draw a \`<span>\`. It looks the same, and the keyboard can't reach it any more. If you do have to hide an input, keep it in the page: make it see-through and lay it over the drawing.

### Messages of your own

\`input.setCustomValidity('This name is taken.')\` makes a field invalid for a reason only you can know, and \`setCustomValidity('')\` makes it valid again. All the selectors go along with it.

### The check in the browser is a courtesy

It helps people to fill in the form. It is no protection: anyone can send your server anything, without a form. The server has to check everything again.

### The whole form

\`form:has(:user-invalid) .summary { display: block }\` shows a summary as soon as one field is wrong. No script has to look at the fields.`,
    ],
    callouts: [],
    visualizations: [],
  },
  spiral: {
    futureLinks: [
      'Next: keeping a large stylesheet in order.',
    ],
  },
  quiz: [
    {
      id: 'css-masterclass-advanced-002-form-validation-styling-autofill-hooks-placeholder-shown-custom-switches-quiz-1',
      type: 'choice',
      text: 'When does `:user-invalid` become true for an empty required field?',
      options: [
        'After the person has tried to send the form',
        'As soon as the page opens',
        'Never',
        'After 10 seconds',
      ],
      answer: 'After the person has tried to send the form',
      hints: [
        'Who gives the word its first half?',
      ],
      explanation: 'It waits for someone to have dealt with the field.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-002-form-validation-styling-autofill-hooks-placeholder-shown-custom-switches-quiz-2',
      type: 'choice',
      text: 'What does `:placeholder-shown` tell you?',
      options: [
        'The field is empty',
        'The field is wrong',
        'The field has the focus',
        'The field has a label',
      ],
      answer: 'The field is empty',
      hints: [
        'When do you see a placeholder?',
      ],
      explanation: 'The placeholder can be seen only while nothing is in the field.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-002-form-validation-styling-autofill-hooks-placeholder-shown-custom-switches-quiz-3',
      type: 'choice',
      text: 'Why keep a real checkbox inside a switch?',
      options: [
        'The keyboard, the label and the form go on working',
        'It loads faster',
        'It can be coloured more easily',
        'It needs less CSS',
      ],
      answer: 'The keyboard, the label and the form go on working',
      hints: [
        'What would you have to build again yourself?',
      ],
      explanation: 'A `<div>` with a click handler has none of that.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-002-form-validation-styling-autofill-hooks-placeholder-shown-custom-switches-quiz-4',
      type: 'choice',
      text: 'The browser has checked the e-mail address. Does the server have to check it too?',
      options: [
        'Yes, always',
        'No, that would be double work',
        'Only on phones',
        'Only if there is no CSS',
      ],
      answer: 'Yes, always',
      hints: [
        'Can someone send data without your form?',
      ],
      explanation: 'The check in the browser can be bypassed by anyone.',
      reviewSection: 'intuition',
    },
  ],
  mentalModel: [
    'I show errors when the person has finished with a field.',
    'I can build a switch from a real checkbox.',
    'I know that the server has to check again.',
  ],
  checkpoints: [
    'read-intuition',
  ],
}
