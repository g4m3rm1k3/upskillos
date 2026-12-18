export default {
  id: 'css-masterclass-advanced-002-keyframe-animations-the-web-animations-api-scroll-driven-animations-ui-choreography',
  slug: 'keyframe-animations-the-web-animations-api-scroll-driven-animations-ui-choreography',
  chapter: 12,
  order: 2,
  title: 'Keyframes, the Web Animations API and scroll-driven animation',
  subtitle: 'Transitions and Animation Internals',
  tags: ['@keyframes', 'web animations api', 'scroll-driven animations', 'animation-fill-mode'],
  hook: {
    question: 'An element fades in with an animation and, at the end, disappears again. What did you forget?',
    realWorldContext: 'A transition goes from here to there, when something changes. A keyframe animation has a script of its own: it can start by itself, have many steps, repeat and wait.',
    previewVisualizationId: 'JSNotebook',
  },
  intuition: {
    prose: [
      `### Steps in percent

\`\`\`css
@keyframes appear {
  from { opacity: 0; transform: translateY(8px); }
  to   { opacity: 1; transform: none; }
}
.card { animation: appear 0.4s ease-out both; }
\`\`\`

\`from\` is 0% and \`to\` is 100%. You may add steps in between, such as \`50%\`. If you leave out \`from\` or \`to\`, the normal value of the element is used.

The easing counts **between each two steps**, not for the whole.`,
      `### Before and after

An animation only has an effect while it runs. Before its delay is over and after its end, the element looks as its ordinary rules say. \`animation-fill-mode\` changes that:

- \`forwards\`: keep the last step afterwards.
- \`backwards\`: show the first step already during the delay.
- \`both\`: both.

The element in the question has \`opacity: 0\` in its ordinary rule and no \`forwards\`. It is better to do it the other way round: let the ordinary rule describe the **end**, and use \`from\` for the beginning. If the animation doesn't run, the element can still be seen.`,
      `### One after the other

\`animation-delay: calc(var(--i) * 80ms)\`, with \`--i\` set to 0, 1, 2 … on the items, lets a list appear one by one. Add \`backwards\`, or the items are visible before their turn.

A **negative** delay starts in the middle: with \`-1s\`, the animation looks as if it had been running for a second.`,
      `### Scrolling instead of time

\`\`\`css
.bar  { animation: grow linear both; animation-timeline: scroll(); }
.card { animation: appear linear both; animation-timeline: view(); animation-range: entry; }
\`\`\`

Now the position of the scroll bar moves the animation on, and not the clock. \`scroll()\` goes with the whole way, \`view()\` with the element's own way through the window. It is newer than the rest, so wrap it in \`@supports (animation-timeline: view())\`.`,
    ],
    callouts: [
      {
        type: 'warning',
        title: 'Animations win over your rules',
        body: 'While an animation runs, its values beat every ordinary rule for the same property, even one with an id. With `forwards` that goes on for ever. If a `:hover` suddenly does nothing, look for an animation that is still holding the property.',
      },
    ],
    visualizations: [
      {
        id: 'JSNotebook',
        title: 'Try it: Keyframes, the Web Animations API and scroll-driven animation',
        props: {
          lesson: {
            title: 'Keyframes, the Web Animations API and scroll-driven animation',
            subtitle: 'Decide what each page will show, then run it. Solve the challenge at the end.',
            cells: [
              {
                id: 1,
                type: 'js',
                plainPage: true,
                instruction: `### What is left at the end?

**Predict first:** run it and wait two seconds. Where do the two boxes end up?`,
                explanation: 'The first jumps back to its place: after the end, its ordinary rules count again, and they know nothing of a movement. The second keeps the last step and stays **160px** to the right.',
                html: `<div class="box a">no fill mode</div>
<div class="box b">forwards</div>`,
                css: `@keyframes slide { to { transform: translateX(160px); } }

.box { width: 110px; padding: 10px; margin: 6px; background: lightblue; }

.a { animation: slide 1.2s ease-in-out; }
.b { animation: slide 1.2s ease-in-out forwards; }`,
                startCode: `setTimeout(() => {
  for (const box of document.querySelectorAll(".box")) {
    console.log(box.textContent, "ends", Math.round(box.getBoundingClientRect().left - 14), "px to the right");
  }
}, 1600);`,
                outputHeight: 110,
              },
              {
                id: 'challenge',
                type: 'challenge',
                plainPage: true,
                instruction: `### One after the other

1. Write the keyframes \`appear\`: **from** see-through and 20px lower, to the normal look.
2. Each card uses them for 0.4s. The second card starts 0.1s after the first, and the third 0.2s after it. Use \`--i\` from the HTML.
3. Before its turn, a card can't be seen. Afterwards it looks normal, even if you take the animation away.`,
                html: `<div class="card" style="--i: 0">One</div>
<div class="card" style="--i: 1">Two</div>
<div class="card" style="--i: 2">Three</div>`,
                css: `.card { float: left; width: 80px; padding: 16px; margin: 6px; background: lightblue; }
`,
                solutionCss: `.card { float: left; width: 80px; padding: 16px; margin: 6px; background: lightblue; }

@keyframes appear {
  from { opacity: 0; transform: translateY(20px); }
}

.card {
  animation: appear 0.4s ease-out backwards;
  animation-delay: calc(var(--i) * 0.1s);
}`,
                outputHeight: 110,
                checks: [
                  {
                    label: 'The keyframes begin see-through and 20px lower',
                    test: () => { const rule = [...document.querySelector('#cell-css').sheet.cssRules].find((r) => r.name === 'appear'); const first = rule?.cssRules[0]; return Boolean(first) && first.keyText === '0%' && first.style.opacity === '0' && /20px/.test(first.style.transform + first.style.translate) },
                  },
                  {
                    label: 'Each card takes 0.4s',
                    test: () => [...document.querySelectorAll('.card')].every((card) => getComputedStyle(card).animationName === 'appear' && getComputedStyle(card).animationDuration === '0.4s'),
                  },
                  {
                    label: 'They start after 0s, 0.1s and 0.2s',
                    test: () => [...document.querySelectorAll('.card')].map((card) => parseFloat(getComputedStyle(card).animationDelay).toFixed(1)).join() === '0.0,0.1,0.2',
                  },
                  {
                    label: "Before its turn, a card can't be seen",
                    test: ({ style }) => /backwards|both/.test(style('.card').animationFillMode),
                  },
                  {
                    label: 'Without the animation, the cards can be seen',
                    test: ({ $ }) => { const card = $('.card'); card.style.animation = 'none'; const ok = getComputedStyle(card).opacity === '1'; card.style.animation = ''; return ok },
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
      `### The same from JavaScript

\`\`\`js
const animation = card.animate(
  [{ transform: 'translateX(0)' }, { transform: 'translateX(200px)' }],
  { duration: 400, easing: 'ease-out' },
)
await animation.finished
\`\`\`

This is the **Web Animations API**. It runs in the same part of the browser as CSS animations, and you get an object to steer it: \`pause()\`, \`reverse()\`, \`playbackRate\`. Use it when the values are known only while the page runs. Use CSS when they are known beforehand.

\`document.getAnimations()\` lists everything that is moving at the moment. That helps when you are looking for an animation that holds a property.

### From one place to another

To make an element glide from its old place in the layout to a new one, measure it before and after, move it back with \`transform\`, and let the transform go to nothing. The trick is called **FLIP**. The View Transitions API (\`document.startViewTransition\`) now does that for you, even between two pages.

### \`steps()\`

\`animation-timing-function: steps(8)\` jumps in 8 steps instead of gliding. With a picture that holds 8 drawings side by side, that makes an animated figure.`,
    ],
    callouts: [],
    visualizations: [],
  },
  spiral: {
    futureLinks: [
      'Next: pages that fit every screen.',
    ],
  },
  quiz: [
    {
      id: 'css-masterclass-advanced-002-keyframe-animations-the-web-animations-api-scroll-driven-animations-ui-choreography-quiz-1',
      type: 'choice',
      text: 'What does `animation-fill-mode: forwards` do?',
      options: [
        'It keeps the last step after the end',
        'It starts again from the beginning',
        'It runs the animation faster',
        'It fills the background',
      ],
      answer: 'It keeps the last step after the end',
      hints: [
        'What happens to the element after the end?',
      ],
      explanation: 'Without it, the ordinary rules of the element count again.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-002-keyframe-animations-the-web-animations-api-scroll-driven-animations-ui-choreography-quiz-2',
      type: 'choice',
      text: 'An animation has `animation-delay: -2s`. What do you see?',
      options: [
        'It starts as if it had been running for 2 seconds',
        'It waits 2 seconds',
        'It runs backwards',
        'Nothing: it is an error',
      ],
      answer: 'It starts as if it had been running for 2 seconds',
      hints: [
        'A delay of +2s starts later. And −2s?',
      ],
      explanation: "That is useful for several elements that shouldn't move in step.",
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-002-keyframe-animations-the-web-animations-api-scroll-driven-animations-ui-choreography-quiz-3',
      type: 'choice',
      text: "A `:hover` colour doesn't work on an element with an animation of `color … forwards`. Why?",
      options: [
        'The animation still holds the colour',
        '`:hover` needs an id',
        "Colours can't be hovered",
        'The animation has removed the rule',
      ],
      answer: 'The animation still holds the colour',
      hints: [
        'Who wins: an animation or a rule?',
      ],
      explanation: 'Values from an animation beat ordinary rules, and `forwards` never lets go.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-002-keyframe-animations-the-web-animations-api-scroll-driven-animations-ui-choreography-quiz-4',
      type: 'choice',
      text: 'What moves an animation with `animation-timeline: scroll()` on?',
      options: [
        'The position of the scroll bar',
        'The clock',
        'The mouse',
        'A script',
      ],
      answer: 'The position of the scroll bar',
      hints: [
        'What takes the place of time?',
      ],
      explanation: 'Scroll back, and it runs backwards.',
      reviewSection: 'intuition',
    },
  ],
  mentalModel: [
    'I can write keyframes whose end is the normal look.',
    'I can let a list appear one by one.',
    'I know when to use a transition, keyframes or `animate()`.',
  ],
  checkpoints: [
    'read-intuition',
  ],
}
