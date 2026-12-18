export default {
  id: 'css-masterclass-advanced-001-transitions-interpolation-mechanics-easing-functions-compositor-optimizations',
  slug: 'transitions-interpolation-mechanics-easing-functions-compositor-optimizations',
  chapter: 12,
  order: 1,
  title: 'Transitions and easing',
  subtitle: 'Transitions and Animation Internals',
  tags: ['transition', 'easing', 'cubic-bezier', 'prefers-reduced-motion'],
  hook: {
    question: 'You want a panel to open smoothly from `height: 0` to `height: auto`, and it just snaps open. Why, and what helps?',
    realWorldContext: "A transition is a promise: when this value changes, don't jump, go there in 0.2 seconds. The browser can only keep it if it can work out the values in between.",
    previewVisualizationId: 'JSNotebook',
  },
  intuition: {
    prose: [
      `### Four parts

\`transition: opacity 0.2s ease-out 0.1s\` means: when \`opacity\` changes, take 0.2 seconds, begin fast and end slowly, and wait 0.1 seconds first.

Write it on the **element itself**, not on its \`:hover\`. On \`:hover\` it would count only on the way in, and the way back would be a jump.

The rule of the new state decides the timing. If \`:hover\` has a \`transition\` of its own, it counts on the way in, and the one on the element on the way back.`,
      `### Easing

The **easing** says how the time is shared out.

- \`linear\`: always the same speed. Right for a turning wheel, and stiff for everything else.
- \`ease-out\`: fast, then slower. For things that **appear**: they react at once.
- \`ease-in\`: slow, then faster. For things that **go away**.
- \`ease-in-out\`: both. For things that move from one place to another.

\`cubic-bezier(x1, y1, x2, y2)\` draws your own curve. The x values are times and must be between 0 and 1. A y value may go beyond: at 1.5 the movement shoots past its goal and comes back.`,
      `### What can be animated

Numbers, lengths, colours and transforms have values in between. \`display\`, \`position\` and \`font-family\` don't: they flip. And \`auto\` isn't a number, so there is nothing between \`height: 0\` and \`height: auto\`.

What helps:

- \`interpolate-size: allow-keywords\` on \`:root\`, which makes exactly this possible. So far only Chrome and its relatives have it. Elsewhere it snaps as before, which does no harm.
- A grid row: animate \`grid-template-rows\` from \`0fr\` to \`1fr\`, with \`overflow: hidden\` on the child. That works everywhere.`,
    ],
    callouts: [
      {
        type: 'warning',
        title: 'Some people get dizzy',
        body: `Large movements make some people feel sick. They can say so in their system settings, and you can ask:

\`\`\`css
@media (prefers-reduced-motion: reduce) {
  * { transition-duration: 0.01ms !important; animation-duration: 0.01ms !important; }
}
\`\`\`

Fading is usually fine. Sliding and zooming are the problem.`,
      },
    ],
    visualizations: [
      {
        id: 'JSNotebook',
        title: 'Try it: Transitions and easing',
        props: {
          lesson: {
            title: 'Transitions and easing',
            subtitle: 'Decide what each page will show, then run it. Solve the challenge at the end.',
            cells: [
              {
                id: 1,
                type: 'js',
                plainPage: true,
                instruction: `### One of them jumps back

**Predict first:** run it, move the mouse over each box and away again. Which one is smooth both ways?`,
                explanation: '**A**. In B, the transition belongs to the `:hover` rule. When the mouse leaves, that rule no longer counts, and neither does its transition, so B jumps back.',
                html: `<div class="box a">A</div>
<div class="box b">B</div>`,
                css: `.box { width: 120px; padding: 14px; margin: 6px; background: lightblue; }

.a { transition: transform 0.4s ease-out; }
.a:hover { transform: translateX(60px); }

.b:hover { transform: translateX(60px); transition: transform 0.4s ease-out; }`,
                outputHeight: 130,
              },
              {
                id: 'challenge',
                type: 'challenge',
                plainPage: true,
                instruction: `### A panel that opens

1. The panel opens and closes smoothly in **0.3s**. Animate \`grid-template-rows\` from \`0fr\` to \`1fr\`.
2. When it is closed, nothing of the text can be seen.
3. For people who want less motion, the transition has no length.`,
                html: `<button onclick="document.querySelector('.panel').classList.toggle('open')">Open or close</button>
<div class="panel">
  <div class="inner">This text can be of any length. The panel always gets exactly as high as it needs to be.</div>
</div>`,
                css: `.panel {
  display: grid;
  width: 220px;
  margin-top: 8px;
  background: lightblue;
  grid-template-rows: 0fr;
}

.panel.open {
  grid-template-rows: 1fr;
}`,
                solutionCss: `.panel {
  display: grid;
  width: 220px;
  margin-top: 8px;
  background: lightblue;
  grid-template-rows: 0fr;
  transition: grid-template-rows 0.3s ease-out;
}

.panel.open {
  grid-template-rows: 1fr;
}

.inner { overflow: hidden; }

@media (prefers-reduced-motion: reduce) {
  .panel { transition-duration: 0s; }
}`,
                outputHeight: 150,
                checks: [
                  {
                    label: 'Closed, the panel is 0px high',
                    test: ({ $, box }) => { $('.panel').style.transition = 'none'; $('.panel').classList.remove('open'); const height = box('.panel').height; $('.panel').style.transition = ''; return height === 0 },
                  },
                  {
                    label: 'Open, all of the text can be seen',
                    test: ({ $, box }) => { $('.panel').style.transition = 'none'; $('.panel').classList.add('open'); const ok = box('.panel').height > 30 && $('.inner').scrollHeight <= $('.inner').clientHeight + 1; $('.panel').classList.remove('open'); $('.panel').style.transition = ''; return ok },
                  },
                  {
                    label: '`grid-template-rows` has a transition of 0.3s',
                    test: ({ style }) => { const s = style('.panel'); return /grid-template-rows|all/.test(s.transitionProperty) && s.transitionDuration.includes('0.3s') },
                  },
                  {
                    label: 'There is a rule for people who want less motion',
                    test: () => [...document.querySelector('#cell-css').sheet.cssRules].some((rule) => /prefers-reduced-motion/.test(rule.media?.mediaText ?? '')),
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
      `### Turning round halfway

If the mouse leaves halfway, the browser doesn't start a full new transition. It goes back from where it is, in a shorter time. That is why transitions feel right when you interrupt them, and keyframe animations often don't.

### From \`display: none\`

An element that has just appeared has no "before", so nothing is animated. \`@starting-style\` gives it one:

\`\`\`css
dialog[open] { opacity: 1; transition: opacity 0.2s, display 0.2s allow-discrete; }
@starting-style { dialog[open] { opacity: 0; } }
\`\`\`

\`allow-discrete\` lets \`display\` wait until the fading is done.

### How long?

A small reaction, such as the colour of a button: 100 to 150ms. A panel or a menu: 200 to 300ms. More than 400ms feels slow to someone who sees it for the tenth time.`,
    ],
    callouts: [],
    visualizations: [],
  },
  spiral: {
    futureLinks: [
      'Next: movements with more than two steps.',
    ],
  },
  quiz: [
    {
      id: 'css-masterclass-advanced-001-transitions-interpolation-mechanics-easing-functions-compositor-optimizations-quiz-1',
      type: 'choice',
      text: 'Where does the `transition` of a hover effect belong?',
      options: [
        'On the element itself',
        'On the `:hover` rule',
        'On the parent',
        'On `:root`',
      ],
      answer: 'On the element itself',
      hints: [
        'Which rule still counts when the mouse has left?',
      ],
      explanation: 'So it counts on the way in and on the way back.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-001-transitions-interpolation-mechanics-easing-functions-compositor-optimizations-quiz-2',
      type: 'choice',
      text: 'A menu appears. Which easing feels right?',
      options: [
        '`ease-out`',
        '`ease-in`',
        '`linear`',
        '`steps(2)`',
      ],
      answer: '`ease-out`',
      hints: [
        'Should it react at once or hesitate?',
      ],
      explanation: 'It moves at once and comes to rest gently.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-001-transitions-interpolation-mechanics-easing-functions-compositor-optimizations-quiz-3',
      type: 'choice',
      text: 'Why is there no smooth way from `height: 0` to `height: auto`?',
      options: [
        'There is nothing between a number and a word',
        "Heights can't be animated",
        '`auto` is always 0',
        'The transition is too short',
      ],
      answer: 'There is nothing between a number and a word',
      hints: [
        'What is half of `auto`?',
      ],
      explanation: 'The browser needs two values that it can count between.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-001-transitions-interpolation-mechanics-easing-functions-compositor-optimizations-quiz-4',
      type: 'choice',
      text: 'What does a y value of 1.6 in `cubic-bezier()` do?',
      options: [
        'The movement overshoots and comes back',
        'It is an error',
        'It takes 1.6 times as long',
        'It starts later',
      ],
      answer: 'The movement overshoots and comes back',
      hints: [
        'Which axis is the time, and which is the way?',
      ],
      explanation: 'Only the x values, the times, must stay between 0 and 1.',
      reviewSection: 'intuition',
    },
  ],
  mentalModel: [
    'I can write a transition that works both ways.',
    'I can choose an easing with a reason.',
    'I respect people who want less motion.',
  ],
  checkpoints: [
    'read-intuition',
  ],
}
