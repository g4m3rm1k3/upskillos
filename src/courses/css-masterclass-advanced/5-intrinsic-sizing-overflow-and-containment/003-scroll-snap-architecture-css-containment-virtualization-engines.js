export default {
  id: 'css-masterclass-advanced-003-scroll-snap-architecture-css-containment-virtualization-engines',
  slug: 'scroll-snap-architecture-css-containment-virtualization-engines',
  chapter: 5,
  order: 3,
  title: 'Scroll snap, containment and long pages',
  subtitle: 'Intrinsic Sizing Overflow and Containment',
  tags: ['scroll-snap', 'contain', 'content-visibility', 'scroll-margin'],
  hook: {
    question: 'How do you build a row of pictures that always stops with a whole picture in view, with no JavaScript?',
    realWorldContext: 'Two needs that meet on long pages: scrolling should stop in the right place, and the browser should not work on what nobody can see yet.',
    previewVisualizationId: 'JSNotebook',
  },
  intuition: {
    prose: [
      `### Scroll snap needs two sides

The **container** says in which direction it snaps and how strictly. The **items** say which of their edges should line up.

\`\`\`css
.row   { overflow-x: auto; scroll-snap-type: x mandatory; }
.slide { scroll-snap-align: start; }
\`\`\`

- \`mandatory\`: it always ends on a snap point.
- \`proximity\`: it snaps only when it stops near one.

Use \`mandatory\` only when every item fits into the container. Otherwise the middle of a large item can't be reached, because the browser keeps pulling it to an edge.`,
      `### Room at the edges

- \`scroll-padding\` on the container keeps an edge free, for example under a header that stays on the screen.
- \`scroll-margin\` on an item does the same for that item alone.

Both also count for links within a page. \`h2 { scroll-margin-top: 80px }\` keeps a heading from ending up under a sticky header of 80px.`,
      `### Skipping what can't be seen

\`content-visibility: auto\` tells the browser not to lay out or paint an element until it comes near the screen. On a long page that saves a lot of work at the start.

The browser doesn't know how high the skipped element is. Tell it, or the scroll bar will jump:

\`\`\`css
.post {
  content-visibility: auto;
  contain-intrinsic-size: auto 400px;
}
\`\`\`

\`auto 400px\` means: guess 400px, and once you have drawn it, remember the real height.

The text is still in the page, so *Find in page* and screen readers reach it.`,
    ],
    callouts: [
      {
        type: 'strategy',
        title: 'When is that not enough?',
        body: 'With 50,000 rows, even the elements themselves are too many. Then a script should keep only the visible rows in the DOM. That is called **virtualisation**. It costs you *Find in page*, so use it for tables with thousands of rows, not for articles.',
      },
    ],
    visualizations: [
      {
        id: 'JSNotebook',
        title: 'Try it: Scroll snap, containment and long pages',
        props: {
          lesson: {
            title: 'Scroll snap, containment and long pages',
            subtitle: 'Decide what each page will show, then run it. Solve the challenge at the end.',
            cells: [
              {
                id: 1,
                type: 'js',
                plainPage: true,
                instruction: `### How strict?

**Predict first:** run the cell and scroll each row a little, then let go. Which row always comes to rest on an edge?`,
                explanation: 'The first one, with `mandatory`. The second snaps only when you let go close to an edge, and otherwise stays where you stopped.',
                html: `<div class="row mandatory"><b>1</b><b>2</b><b>3</b><b>4</b><b>5</b></div>
<div class="row proximity"><b>1</b><b>2</b><b>3</b><b>4</b><b>5</b></div>`,
                css: `.row { display: flex; gap: 10px; width: 260px; overflow-x: auto; margin-bottom: 14px; }
.row b { flex: none; width: 150px; height: 50px; background: lightblue; scroll-snap-align: start; }

.mandatory { scroll-snap-type: x mandatory; }
.proximity { scroll-snap-type: x proximity; }`,
                outputHeight: 180,
              },
              {
                id: 'challenge',
                type: 'challenge',
                plainPage: true,
                instruction: `### A row of slides

1. The slides stand in one row that scrolls sideways, each as wide as the row itself.
2. It always comes to rest on a whole slide.
3. The link jumps to the heading, but the dark bar covers it. Keep 60px free above the heading.`,
                html: `<div class="bar">A bar that stays</div>
<a href="#more">Go to the heading</a>
<div class="slides">
  <div class="slide">1</div>
  <div class="slide">2</div>
  <div class="slide">3</div>
</div>
<h3 id="more">The heading</h3>
<div style="height: 400px"></div>`,
                css: `body { margin: 0; }
.bar { position: sticky; top: 0; z-index: 1; height: 50px; background: #1e293b; color: white; }

.slides {
  width: 240px;
  display: flex;
}

.slide {
  height: 60px;
  background: lightblue;
  border: 1px solid white;
  box-sizing: border-box;
}`,
                solutionCss: `body { margin: 0; }
.bar { position: sticky; top: 0; z-index: 1; height: 50px; background: #1e293b; color: white; }

.slides {
  width: 240px;
  display: flex;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
}

.slide {
  flex: none;
  width: 100%;
  scroll-snap-align: start;
  height: 60px;
  background: lightblue;
  border: 1px solid white;
  box-sizing: border-box;
}

#more { scroll-margin-top: 60px; }`,
                outputHeight: 220,
                checks: [
                  {
                    label: 'Each slide is as wide as the row, 240px',
                    test: () => [...document.querySelectorAll('.slide')].every((slide) => slide.offsetWidth === 240),
                  },
                  {
                    label: 'The row scrolls sideways',
                    test: ({ $, style }) => ['auto', 'scroll'].includes(style('.slides').overflowX) && $('.slides').scrollWidth >= 720,
                  },
                  {
                    label: 'Scrolled by 200px, it comes to rest on the second slide',
                    test: ({ $ }) => { const row = $('.slides'); row.scrollLeft = 200; const at = row.scrollLeft; row.scrollLeft = 0; return at === 240 },
                  },
                  {
                    label: 'There are 60px free above the heading',
                    test: ({ style }) => style('#more').scrollMarginTop === '60px' || style('html').scrollPaddingTop === '60px',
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
      `### The four kinds of containment

\`content-visibility: auto\` works because it also sets \`contain\`:

- **layout**: nothing inside moves anything outside;
- **paint**: nothing inside is drawn outside;
- **style**: counters inside don't affect the outside;
- **size**: the box is measured as if it were empty. While the element is skipped, this is switched on, and \`contain-intrinsic-size\` gives the size to use.

Paint containment also means that a shadow or menu that reaches over the edge of such an element is cut off.

### A slide show for everyone

A scrolling row needs no script, but a person with a keyboard must be able to reach it. Give the row \`tabindex="0"\` and a label. If you add buttons, let them call \`scrollBy()\`. Respect \`prefers-reduced-motion\` before you set \`scroll-behavior: smooth\`.`,
    ],
    callouts: [],
    visualizations: [],
  },
  spiral: {
    futureLinks: [
      'Next: flexbox, and how it shares out space.',
    ],
  },
  quiz: [
    {
      id: 'css-masterclass-advanced-003-scroll-snap-architecture-css-containment-virtualization-engines-quiz-1',
      type: 'choice',
      text: 'Where does `scroll-snap-type` go?',
      options: [
        'On the container that scrolls',
        'On each item',
        'On `<body>` only',
        'On the first item',
      ],
      answer: 'On the container that scrolls',
      hints: [
        'Which of them does the scrolling?',
      ],
      explanation: 'The items get `scroll-snap-align`. Both are needed.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-003-scroll-snap-architecture-css-containment-virtualization-engines-quiz-2',
      type: 'choice',
      text: 'When is `mandatory` a bad idea?',
      options: [
        'When an item is larger than the container',
        'When there are more than three items',
        'When the items have a `gap`',
        'On touch screens',
      ],
      answer: 'When an item is larger than the container',
      hints: [
        'Could you read the middle of a very long item?',
      ],
      explanation: "The browser always pulls to an edge, so the middle of the large item can't be read.",
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-003-scroll-snap-architecture-css-containment-virtualization-engines-quiz-3',
      type: 'choice',
      text: 'Why give `contain-intrinsic-size` with `content-visibility: auto`?',
      options: [
        "So that the scroll bar doesn't jump",
        'To limit how large the element gets',
        'It starts the loading of pictures',
        'Without it the element is never drawn',
      ],
      answer: "So that the scroll bar doesn't jump",
      hints: [
        "How high is an element that hasn't been laid out?",
      ],
      explanation: 'A skipped element has no known height. The guess keeps its place.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-003-scroll-snap-architecture-css-containment-virtualization-engines-quiz-4',
      type: 'choice',
      text: 'What does `h2 { scroll-margin-top: 80px }` do?',
      options: [
        'It leaves 80px free above a heading you jump to',
        'It adds 80px of margin to each heading',
        'It makes the headings stick',
        'It scrolls 80px at a time',
      ],
      answer: 'It leaves 80px free above a heading you jump to',
      hints: [
        'When does it have an effect: always, or while jumping?',
      ],
      explanation: "It only counts when the browser scrolls to the heading. The layout doesn't change.",
      reviewSection: 'intuition',
    },
  ],
  mentalModel: [
    'I can build a row that snaps, without a script.',
    'I can keep headings from hiding under a sticky bar.',
    'I can let the browser skip what is off the screen.',
  ],
  checkpoints: [
    'read-intuition',
  ],
}
