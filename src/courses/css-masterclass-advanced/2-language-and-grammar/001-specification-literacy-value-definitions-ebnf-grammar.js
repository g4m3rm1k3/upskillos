export default {
  id: 'css-masterclass-advanced-001-specification-literacy-value-definitions-ebnf-grammar',
  slug: 'specification-literacy-value-definitions-ebnf-grammar',
  chapter: 2,
  order: 1,
  title: 'Reading the CSS specification',
  subtitle: 'Language and Grammar',
  tags: ['specification', 'value definition syntax', 'formal syntax', 'mdn'],
  hook: {
    question: 'The reference page says `margin: [ <length> | auto ]{1,4}`. What does that let you write?',
    realWorldContext: 'Every CSS property has one line that says exactly which values it accepts. Learn to read that line and you can answer your own questions, for every property, without hunting for an example.',
    previewVisualizationId: 'JSNotebook',
  },
  intuition: {
    prose: [
      `### The line to look for

On MDN it is under the heading *Formal syntax*; in the specification it is the row *Value* in the property's table. It is written in the **value definition syntax**. There are two kinds of words in it:

- A plain word, such as \`auto\`, is typed exactly like that. It is called a **keyword**.
- A word in angle brackets, such as \`<length>\`, stands for a kind of value: \`<length>\` is \`12px\` or \`2rem\`, \`<percentage>\` is \`50%\`, \`<color>\` is \`red\` or \`#1e293b\`.`,
      `### How the parts are joined

- \`a b\` means both, in this order.
- \`a && b\` means both, in any order.
- \`a || b\` means one or more of them, in any order.
- \`a | b\` means exactly one of them.
- \`[ … ]\` makes a group, like brackets in a sum.`,
      `### How often a part may come

| You see | It means |
|---|---|
| \`a?\` | once, or not at all |
| \`a*\` | any number of times, or not at all |
| \`a+\` | once or more |
| \`a{2}\` | exactly twice |
| \`a{1,4}\` | one to four times |
| \`a#\` | once or more, with commas between |

So \`[ <length> | auto ]{1,4}\` means: one to four values, and each is a length or \`auto\`. \`margin: 0 auto\` fits. \`margin: 0, auto\` doesn't: there is no \`#\`, so no commas.`,
    ],
    callouts: [
      {
        type: 'strategy',
        title: 'The rest of the table',
        body: `Three more rows answer most questions about a property.

- **Initial**: the value when nobody sets one.
- **Inherited**: whether children take it over from their parent.
- **Percentages**: what 100% refers to. For \`padding-top\` it is the *width* of the parent, which surprises most people.`,
      },
    ],
    visualizations: [
      {
        id: 'JSNotebook',
        title: 'Try it: Reading the CSS specification',
        props: {
          lesson: {
            title: 'Reading the CSS specification',
            subtitle: 'Decide what each page will show, then run it. Solve the challenge at the end.',
            cells: [
              {
                id: 1,
                type: 'js',
                plainPage: true,
                instruction: `### Which of these are allowed?

**Predict first:** the syntax of \`padding\` is \`<length-percentage>{1,4}\`, where a length or a percentage fits. Which of the values in the code will the browser accept?`,
                explanation: `Only the first two.

- Five values are too many for \`{1,4}\`.
- There is no \`#\` in the syntax, so commas are not allowed.
- \`auto\` isn't in the list. \`margin\` has it and \`padding\` doesn't.

\`CSS.supports(property, value)\` asks the browser itself. Use it when you are unsure.`,
                startCode: `const tries = ["10px", "10px 5%", "1px 2px 3px 4px 5px", "10px, 5px", "auto"];
for (const value of tries) {
  console.log(CSS.supports("padding", value) ? "yes" : "no ", value);
}`,
                outputHeight: 180,
              },
              {
                id: 'challenge',
                type: 'challenge',
                plainPage: true,
                instruction: `### Write from the syntax alone

Use only these two lines of syntax, and no example from anywhere.

- \`text-decoration\`: \`<line> || <style> || <color>\`
- \`box-shadow\`: \`none | [ inset? && <length>{2,4} && <color>? ]#\`

Give the link an \`underline\` that is \`wavy\` and \`red\`. Give the box **two** shadows: first an inner one, then an outer one.`,
                html: `<p><a class="link" href="#">A link</a></p>
<div class="box">A box</div>`,
                css: `.link {
  text-decoration: none;
}

.box {
  width: 160px;
  padding: 20px;
  box-shadow: none;
}`,
                solutionCss: `.link {
  text-decoration: underline wavy red;
}

.box {
  width: 160px;
  padding: 20px;
  box-shadow: inset 0 0 8px steelblue, 4px 4px 10px gray;
}`,
                outputHeight: 150,
                checks: [
                  {
                    label: 'The link is underlined',
                    test: ({ style }) => style('.link').textDecorationLine === 'underline',
                  },
                  {
                    label: 'The line is wavy and red',
                    test: ({ style }) => style('.link').textDecorationStyle === 'wavy' && style('.link').textDecorationColor === 'rgb(255, 0, 0)',
                  },
                  {
                    label: 'The box has two shadows',
                    test: ({ style }) => style('.box').boxShadow.split(/,(?![^(]*\))/).length === 2,
                  },
                  {
                    label: 'The first shadow is an inner one, and the second is not',
                    test: ({ style }) => { const [first, second] = style('.box').boxShadow.split(/,(?![^(]*\))/); return first.includes('inset') && Boolean(second) && !second.includes('inset') },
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
      `### Where the rules live

CSS is not one document. Each topic is a **module** with its own number: *CSS Grid Layout Module Level 2* and *CSS Color Module Level 4*, for example. There is no CSS4.

Each module moves from *Working Draft* through *Candidate Recommendation* to *Recommendation*. Those words say how finished the text is, not whether browsers support it. For that, look at the table at the bottom of the MDN page, or at caniuse.com. The word **Baseline** on MDN means that all the large browsers have the feature.

### The steps a value goes through

A value changes on its way to the screen, and the specification names these stages:

1. **Specified**: what the winning rule says, such as \`2em\`.
2. **Computed**: worked out as far as possible without layout, such as \`32px\`. This is what children inherit.
3. **Used**: after layout, so a \`width\` of \`50%\` has become \`312.5px\`.`,
    ],
    callouts: [],
    visualizations: [],
  },
  spiral: {
    futureLinks: [
      'Next: the kinds of values, and the words that every property accepts.',
    ],
  },
  quiz: [
    {
      id: 'css-masterclass-advanced-001-specification-literacy-value-definitions-ebnf-grammar-quiz-1',
      type: 'choice',
      text: 'The syntax is `none | <length>{2}`. Which value fits?',
      options: [
        '`4px 8px`',
        '`none 4px`',
        '`4px`',
        '`4px, 8px`',
      ],
      answer: '`4px 8px`',
      hints: [
        'What does `|` say, and what does `{2}` say?',
      ],
      explanation: 'Either the word `none`, or exactly two lengths with a space between them.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-001-specification-literacy-value-definitions-ebnf-grammar-quiz-2',
      type: 'choice',
      text: 'What does `#` after a part mean?',
      options: [
        'It may repeat, with commas between',
        'It must be a colour',
        'It may be left out',
        'It must come first',
      ],
      answer: 'It may repeat, with commas between',
      hints: [
        'Think of `box-shadow` with two shadows.',
      ],
      explanation: "That is why `transition` and `box-shadow` take lists with commas, and `margin` doesn't.",
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-001-specification-literacy-value-definitions-ebnf-grammar-quiz-3',
      type: 'choice',
      text: 'How does `a && b` differ from `a || b`?',
      options: [
        '`&&` needs both, `||` needs at least one',
        "`&&` fixes the order, `||` doesn't",
        '`&&` needs one, `||` needs both',
        'There is no difference',
      ],
      answer: '`&&` needs both, `||` needs at least one',
      hints: [
        'Which one would let you write `a` on its own?',
      ],
      explanation: 'Neither of them fixes the order.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-001-specification-literacy-value-definitions-ebnf-grammar-quiz-4',
      type: 'choice',
      text: 'What does the row "Inherited: no" tell you?',
      options: [
        "Children don't take the value over",
        "The property can't be set on children",
        "The value can't be animated",
        'The property has no initial value',
      ],
      answer: "Children don't take the value over",
      hints: [
        'Do the children of a box with a border get a border too?',
      ],
      explanation: 'A child that has no rule of its own gets the initial value.',
      reviewSection: 'intuition',
    },
  ],
  mentalModel: [
    'I can read the formal syntax of a property I have never used.',
    'I can ask the browser with `CSS.supports()`.',
    'I know where to find the initial value, and what a percentage refers to.',
  ],
  checkpoints: [
    'read-intuition',
  ],
}
