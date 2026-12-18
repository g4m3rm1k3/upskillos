export default {
  id: 'css-masterclass-advanced-001-advanced-trig-functions-matrix-transformations-custom-cubic-bezier-physics',
  slug: 'advanced-trig-functions-matrix-transformations-custom-cubic-bezier-physics',
  chapter: 17,
  order: 1,
  title: 'Transforms, sin() and cos(), and curves for movement',
  subtitle: 'Specialized Contexts and Advanced Math',
  tags: ['transform', 'sin', 'cos', 'matrix', 'linear()'],
  hook: {
    question: 'How do you place eight buttons evenly on a circle, without working out sixteen positions by hand?',
    realWorldContext: 'CSS can do sums with sine and cosine. Together with transforms, it needs just one number for each element: which one it is.',
    previewVisualizationId: 'JSNotebook',
  },
  intuition: {
    prose: [
      `### Order matters

\`transform: translateX(100px) rotate(90deg)\` and \`rotate(90deg) translateX(100px)\` end in different places.

Think of the element as carrying its own axes with it. In the first, it goes 100px to the right and then turns on the spot. In the second, it turns first, its "right" now points **down**, and it goes 100px down.

\`translate\`, \`rotate\` and \`scale\` also exist as properties of their own. They always work in this order, whatever order you write them in, and you can change one without repeating the others.`,
      `### The fixed point

A turn needs a point that stays where it is: \`transform-origin\`, at first the middle of the element. For the hand of a clock it is \`bottom center\`.`,
      `### A point on a circle

A point at the angle *a* on a circle with the radius *r* is at

- x = r · cos(a), so 0° is on the right;
- y = r · sin(a). In CSS, y runs **downwards**, so the angle grows clockwise.

\`\`\`css
.item {
  --a: calc(var(--i) * 360deg / 8);
  translate: calc(cos(var(--a)) * 100px) calc(sin(var(--a)) * 100px);
}
\`\`\`

\`--i\` runs from 0 to 7. Eight items have 360 / 8 = 45° between them. To begin at the top, subtract 90°.`,
      `### A curve from points

\`cubic-bezier()\` can overshoot once. For a bounce there is \`linear()\`, which connects points with straight lines:

\`linear(0, 1 36%, 0.75 54%, 1 72%, 0.94 82%, 1)\`

With enough points, it looks round. Tools work out such lists from a real spring.`,
    ],
    callouts: [
      {
        type: 'warning',
        title: 'A transform changes more than the picture',
        body: 'It starts a stacking context, and fixed elements inside are measured from this element. And text at a size such as `scale(1.07)` may look blurred. For lasting sizes use `font-size` and `width`, and keep `scale` for movement.',
      },
    ],
    visualizations: [
      {
        id: 'JSNotebook',
        title: 'Try it: Transforms, sin() and cos(), and curves for movement',
        props: {
          lesson: {
            title: 'Transforms, sin() and cos(), and curves for movement',
            subtitle: 'Decide what each page will show, then run it. Solve the challenge at the end.',
            cells: [
              {
                id: 1,
                type: 'js',
                plainPage: true,
                instruction: `### Turn first or go first?

**Predict first:** both boxes start in the same place. Where does each one end up?`,
                explanation: 'A moves **100px to the right** and then turns on the spot. B turns first. Its own "right" now points down, so it moves **100px down**.',
                html: `<div class="field">
  <div class="box a">A</div>
  <div class="box b">B</div>
</div>`,
                css: `.field { position: relative; height: 170px; }
.box { position: absolute; left: 20px; top: 20px; width: 40px; height: 40px; }

.a { background: lightblue; transform: translateX(100px) rotate(90deg); }
.b { background: gold; transform: rotate(90deg) translateX(100px); }`,
                startCode: `const field = document.querySelector(".field").getBoundingClientRect();
for (const box of document.querySelectorAll(".box")) {
  const r = box.getBoundingClientRect();
  console.log(box.textContent, "moved", Math.round(r.left - field.left - 20), "right and", Math.round(r.top - field.top - 20), "down");
}`,
                outputHeight: 190,
              },
              {
                id: 'challenge',
                type: 'challenge',
                plainPage: true,
                instruction: `### A clock face

The six dots are in the middle of the face, one on top of the other. Each has its number in \`--i\`, from 0 to 5.

1. Put them evenly on a circle with a radius of **60px**, with dot 0 at the **top** and the others clockwise.
2. The hand should point to dot 2, so turn it by 120 degrees **around its lower end**, which stands in the middle.`,
                html: `<div class="face">
  <i class="dot" style="--i: 0">0</i>
  <i class="dot" style="--i: 1">1</i>
  <i class="dot" style="--i: 2">2</i>
  <i class="dot" style="--i: 3">3</i>
  <i class="dot" style="--i: 4">4</i>
  <i class="dot" style="--i: 5">5</i>
  <div class="hand"></div>
</div>`,
                css: `.face { position: relative; width: 160px; height: 160px; border-radius: 50%; background: whitesmoke; }

.dot { position: absolute; left: 70px; top: 70px; width: 20px; height: 20px; background: gold; text-align: center; font-style: normal; }

.hand { position: absolute; left: 78px; top: 40px; width: 4px; height: 40px; background: tomato; }`,
                solutionCss: `.face { position: relative; width: 160px; height: 160px; border-radius: 50%; background: whitesmoke; }

.dot { position: absolute; left: 70px; top: 70px; width: 20px; height: 20px; background: gold; text-align: center; font-style: normal;
  --a: calc(var(--i) * 60deg - 90deg);
  translate: calc(cos(var(--a)) * 60px) calc(sin(var(--a)) * 60px);
}

.hand { position: absolute; left: 78px; top: 40px; width: 4px; height: 40px; background: tomato;
  transform-origin: bottom center;
  rotate: 120deg;
}`,
                outputHeight: 190,
                checks: [
                  {
                    label: 'Dot 0 is at the top, 60px above the middle',
                    test: ({ box }) => { const f = box('.face'), d = box('.dot'); return Math.abs(d.left + 10 - f.left - 80) < 1 && Math.abs(d.top + 10 - f.top - 20) < 1 },
                  },
                  {
                    label: 'All six stand on the circle, 60 degrees apart, clockwise',
                    test: ({ box }) => { const f = box('.face'); return [...document.querySelectorAll('.dot')].every((dot, i) => { const d = dot.getBoundingClientRect(); const a = (i * 60 - 90) * Math.PI / 180; return Math.abs((d.left + d.right) / 2 - f.left - 80 - 60 * Math.cos(a)) < 1 && Math.abs((d.top + d.bottom) / 2 - f.top - 80 - 60 * Math.sin(a)) < 1 }) },
                  },
                  {
                    label: 'The numbers are upright',
                    test: () => [...document.querySelectorAll('.dot')].every((dot) => Math.abs(dot.getBoundingClientRect().width - 20) < 0.5),
                  },
                  {
                    label: 'The hand points from the middle to dot 2',
                    test: ({ box }) => { const f = box('.face'), h = box('.hand'); return Math.abs(h.left - f.left - 80) < 3 && Math.abs(h.top - f.top - 80) < 3 && h.right - f.left > 110 && h.bottom - f.top > 95 },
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
      `### Everything is a matrix

Turning, scaling and skewing are all of the same kind: the new x and y are sums of the old ones. Six numbers hold it all:

\`matrix(a, b, c, d, e, f)\` means x′ = a·x + c·y + e and y′ = b·x + d·y + f.

A turn by 30° is \`matrix(0.866, 0.5, -0.5, 0.866, 0, 0)\`: cosine and sine. Several transforms are multiplied into one matrix, and multiplying matrices depends on the order. That is the reason behind the first section.

You never have to write one. But \`getComputedStyle(el).transform\` gives you one, and now you can read it: *e* and *f* are the shift.

### Into the depth

With \`perspective: 800px\` on the parent, things that are turned with \`rotateY()\` look nearer or further away. The number is how far your eye is from the screen: a small one looks dramatic, a large one flat. For a card with two sides, add \`transform-style: preserve-3d\` and \`backface-visibility: hidden\`.`,
    ],
    callouts: [],
    visualizations: [],
  },
  spiral: {
    futureLinks: [
      'Next: CSS in other places: SVG, paper and e-mail.',
    ],
  },
  quiz: [
    {
      id: 'css-masterclass-advanced-001-advanced-trig-functions-matrix-transformations-custom-cubic-bezier-physics-quiz-1',
      type: 'choice',
      text: '`rotate(90deg) translateX(50px)`. Where does the element go?',
      options: [
        '50px down',
        '50px to the right',
        '50px up',
        'Nowhere',
      ],
      answer: '50px down',
      hints: [
        'Where does its "right" point after the turn?',
      ],
      explanation: 'The turn also turns its axes. Its "right" points down.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-001-advanced-trig-functions-matrix-transformations-custom-cubic-bezier-physics-quiz-2',
      type: 'choice',
      text: 'Where is the point with cos(a) · r and sin(a) · r for a = 0°?',
      options: [
        'To the right of the middle',
        'Above the middle',
        'Below the middle',
        'To the left of the middle',
      ],
      answer: 'To the right of the middle',
      hints: [
        'What are the cosine and the sine of 0?',
      ],
      explanation: 'cos 0° = 1 and sin 0° = 0. To begin at the top, subtract 90°.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-001-advanced-trig-functions-matrix-transformations-custom-cubic-bezier-physics-quiz-3',
      type: 'choice',
      text: 'Ten items stand evenly on a circle. What is the angle between two?',
      options: [
        '36°',
        '10°',
        '45°',
        '30°',
      ],
      answer: '36°',
      hints: [
        'Share out the whole circle.',
      ],
      explanation: '360 ÷ 10 = 36.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-001-advanced-trig-functions-matrix-transformations-custom-cubic-bezier-physics-quiz-4',
      type: 'choice',
      text: 'What does `transform-origin: bottom center` change?',
      options: [
        'The point that stays in place during a turn',
        'The order of the transforms',
        'The place in the layout',
        'The direction of the turn',
      ],
      answer: 'The point that stays in place during a turn',
      hints: [
        'What stays still when a hand turns?',
      ],
      explanation: 'The hand of a clock turns around its end, not its middle.',
      reviewSection: 'intuition',
    },
  ],
  mentalModel: [
    'I know why the order of transforms matters.',
    'I can place things on a circle.',
    'I can turn something around any point.',
  ],
  checkpoints: [
    'read-intuition',
  ],
}
