export default {
  id: 'css-masterclass-advanced-002-production-engineering-postcss-build-tooling-tree-shaking-critical-css-extraction-zero-downtime-publishing',
  slug: 'production-engineering-postcss-build-tooling-tree-shaking-critical-css-extraction-zero-downtime-publishing',
  chapter: 18,
  order: 2,
  title: 'From your files to the visitor: building and shipping CSS',
  subtitle: 'Css Testing Verification and Production Engineering',
  tags: ['postcss', 'build', 'critical css', 'caching', 'deployment'],
  hook: {
    question: 'You publish a new version. Some visitors see the new HTML with the old stylesheet, and the page is in ruins. How does that happen, and how do you prevent it?',
    realWorldContext: 'What you write and what the visitor gets are two different things. In between, tools make the CSS smaller and safer, and the cache decides how quickly it arrives.',
    previewVisualizationId: 'JSNotebook',
  },
  intuition: {
    prose: [
      `### What the build does

A tool such as Vite does this for you:

1. **Join**: many files become a few, so the browser has less to fetch.
2. **Translate**: new CSS becomes CSS that older browsers understand. *PostCSS* and *Lightning CSS* add prefixes or work out nested rules, depending on which browsers you name in \`browserslist\`.
3. **Remove what isn't used**: Tailwind writes only the classes that occur in your files.
4. **Shrink**: comments and spaces go, and \`#ffffff\` becomes \`#fff\`.

The server then compresses it with Brotli or gzip. Since CSS repeats itself a lot, often only a fifth is left.`,
      `### Names with a fingerprint

The build names the file after its content: \`style.3f9a1c.css\`. A new content gives a new name.

Therefore the browser may keep this file **for ever**: \`Cache-Control: max-age=31536000, immutable\`. The HTML, on the other hand, is asked for again each time: \`no-cache\`. It names the files that belong to it, so they always fit together.

In the question, the file was called \`style.css\` in both versions, and the cache still had the old one.`,
      `### Don't delete the old files at once

A visitor opened the page just before you published. Two minutes later, the page wants to load another part, by its old name. If that file is gone, the page breaks. So copy the new files **next to** the old ones, then change the HTML, and delete the old ones days later.`,
      `### The first screen

The browser paints nothing before it has the CSS in the \`<head>\`. For the fastest start, put the rules for the **first screen** right into the HTML, as \`<style>\`. That is called **critical CSS**: about 14 KB fit into the first answer of the server. The rest comes as a file.

It pays off on slow connections. Measure first: for small stylesheets, it isn't worth the trouble.`,
    ],
    callouts: [
      {
        type: 'warning',
        title: 'Class names put together from pieces',
        body: 'A tool that removes unused classes reads your files as text. It finds `bg-red-500`, but not `"bg-" + colour + "-500"`. The class is then missing on the site and present while you develop. Write the full names into a table: `{ error: "bg-red-500", ok: "bg-green-500" }`.',
      },
    ],
    visualizations: [
      {
        id: 'JSNotebook',
        title: 'Try it: From your files to the visitor: building and shipping CSS',
        props: {
          lesson: {
            title: 'From your files to the visitor: building and shipping CSS',
            subtitle: 'Decide what each page will show, then run it. Solve the challenge at the end.',
            cells: [
              {
                id: 1,
                type: 'js',
                plainPage: true,
                instruction: `### How small does it get?

**Predict first:** a stylesheet of 200 similar rules is first shrunk and then compressed. Which of the two steps saves more?`,
                explanation: "The **compression**, by far. It replaces what repeats with a short reference, and these rules are nearly all the same. Shrinking alone still leaves more than half. That is why repeating yourself in CSS costs less than people think, and why a server that doesn't compress is the first thing to repair.",
                html: '<p>Look at the console.</p>',
                startCode: `const css = Array.from({ length: 200 }, (_, i) => \`
/* Card number \${i} */
.card-\${i} {
  background-color: #ffffff;
  padding: 16px;
  border-radius: 8px;
}
\`).join("");

const small = css
  .replace(/\\/\\*[^]*?\\*\\//g, "")
  .replace(/\\s+/g, " ")
  .replace(/ ?([{}:;]) ?/g, "$1")
  .replace(/#ffffff/g, "#fff");

async function gzip(text) {
  const stream = new Blob([text]).stream().pipeThrough(new CompressionStream("gzip"));
  return (await new Response(stream).arrayBuffer()).byteLength;
}

(async () => {
  console.log("as written:       ", css.length, "bytes");
  console.log("shrunk:           ", small.length, "bytes");
  console.log("only compressed:  ", await gzip(css), "bytes");
  console.log("both:             ", await gzip(small), "bytes");
})();`,
                outputHeight: 60,
              },
              {
                id: 'challenge',
                type: 'challenge',
                plainPage: true,
                instruction: `### Write the build step

Write three small functions of a build tool.

1. \`shrink(css)\` removes comments and turns every run of white space into **one** space.
2. \`fileName(css)\` returns \`style.\` + \`hash(css)\` + \`.css\`. The function \`hash\` is given.
3. \`unused(css, html)\` returns the classes that occur in the CSS but not in the HTML, as a list without the dot.`,
                html: '<ul id="results"></ul>',
                startCode: `const hash = (text) => {
  let n = 5381;
  for (const letter of text) n = (n * 33 + letter.charCodeAt(0)) >>> 0;
  return n.toString(16);
};

function shrink(css) {
  return css;
}

function fileName(css) {
  return "style.css";
}

function unused(css, html) {
  return [];
}

Object.assign(window, { shrink, fileName, unused, hash });
console.log(shrink("/* a card */\\n.card {\\n  top:  0;\\n}"));
console.log(fileName(".card { top: 0; }"));
console.log(unused(".card { top: 0; } .old { top: 1px; }", "<p class=\\"card\\">"));`,
                solutionCode: `const hash = (text) => {
  let n = 5381;
  for (const letter of text) n = (n * 33 + letter.charCodeAt(0)) >>> 0;
  return n.toString(16);
};

function shrink(css) {
  return css.replace(/\\/\\*[^]*?\\*\\//g, "").replace(/\\s+/g, " ").trim();
}

function fileName(css) {
  return \`style.\${hash(css)}.css\`;
}

function unused(css, html) {
  const names = [...css.matchAll(/\\.([a-z][\\w-]*)/gi)].map((match) => match[1]);
  const used = new Set([...html.matchAll(/class="([^"]*)"/g)].flatMap((match) => match[1].split(/\\s+/)));
  return [...new Set(names)].filter((name) => !used.has(name));
}

Object.assign(window, { shrink, fileName, unused, hash });
console.log(shrink("/* a card */\\n.card {\\n  top:  0;\\n}"));
console.log(fileName(".card { top: 0; }"));
console.log(unused(".card { top: 0; } .old { top: 1px; }", "<p class=\\"card\\">"));`,
                outputHeight: 40,
                checks: [
                  {
                    label: '`shrink` removes comments, also long ones',
                    test: () => !/note|\*/.test(window.shrink('/* note\n * more */ .a { top: 0; } /* note */ .b { top: 0; }')) && window.shrink('/* x */ .a { top: 0; }').includes('.a'),
                  },
                  {
                    label: 'It leaves no double spaces and no new lines',
                    test: () => window.shrink('.a {\n\n   top:   0;\n}').trim() === '.a { top: 0; }',
                  },
                  {
                    label: '`fileName` changes with the content, and only then',
                    test: () => { const [one, two] = ['.a { top: 0; }', '.a { top: 1px; }']; return window.fileName(one) === `style.${window.hash(one)}.css` && window.fileName(one) !== window.fileName(two) },
                  },
                  {
                    label: '`unused` finds the classes that no element has',
                    test: () => JSON.stringify(window.unused('.card { top: 0; } .old { top: 0; } .big-one { top: 0; }', '<p class="card big-one">')) === '["old"]',
                  },
                  {
                    label: "`unused` doesn't take `.car` for used because there is a `card`",
                    test: () => JSON.stringify(window.unused('.car { top: 0; } .card { top: 0; }', '<p class="card">')) === '["car"]',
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
      `### Publishing without a gap

Two well-known ways to change a running site:

- **Blue and green**: the new version stands complete next to the old one. Then the switch is thrown. If something is wrong, throw it back.
- **Canary**: first 1% of the visitors get the new version. If the errors don't go up, the others follow.

Both work only if old and new can stand side by side, which the names with fingerprints make possible.

### How much of it is used?

In DevTools, *More tools → Coverage* shows how much of each stylesheet the page has used, in percent. On a page that loads the CSS of the whole site, 10% is not unusual. That is when it pays to split the CSS by page, which Vite does for parts that are loaded later.

### Source maps

After shrinking, everything is on line 1. A **source map** is a second file that leads each place back to your own file. The browser loads it only when DevTools is open.`,
    ],
    callouts: [],
    visualizations: [],
  },
  quiz: [
    {
      id: 'css-masterclass-advanced-002-production-engineering-postcss-build-tooling-tree-shaking-critical-css-extraction-zero-downtime-publishing-quiz-1',
      type: 'choice',
      text: 'Why does the file name contain a piece such as `3f9a1c`?',
      options: [
        'A new content gets a new name, so no cache can be out of date',
        'It protects against copying',
        'It counts the versions',
        'It makes the file smaller',
      ],
      answer: 'A new content gets a new name, so no cache can be out of date',
      hints: [
        'What happens to the name when you change one line?',
      ],
      explanation: 'So the file itself may be kept for ever.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-002-production-engineering-postcss-build-tooling-tree-shaking-critical-css-extraction-zero-downtime-publishing-quiz-2',
      type: 'choice',
      text: 'Which file must always be asked for again?',
      options: [
        'The HTML',
        'The stylesheet with a fingerprint',
        'The pictures',
        'The fonts',
      ],
      answer: 'The HTML',
      hints: [
        'Which file knows the names of the others?',
      ],
      explanation: 'It names the right versions of all the others.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-002-production-engineering-postcss-build-tooling-tree-shaking-critical-css-extraction-zero-downtime-publishing-quiz-3',
      type: 'choice',
      text: '`"text-" + size` works while you develop, and the class is missing on the site. Why?',
      options: [
        'The tool looks for complete class names',
        'The server removes plus signs',
        "Classes can't have hyphens",
        'The browser is too old',
      ],
      answer: 'The tool looks for complete class names',
      hints: [
        'Can a tool that only reads text know the result?',
      ],
      explanation: 'Write the complete names somewhere in your files.',
      reviewSection: 'intuition',
    },
    {
      id: 'css-masterclass-advanced-002-production-engineering-postcss-build-tooling-tree-shaking-critical-css-extraction-zero-downtime-publishing-quiz-4',
      type: 'choice',
      text: 'What is critical CSS?',
      options: [
        'The rules for the first screen, right in the HTML',
        'Rules with `!important`',
        'Rules with errors',
        'The CSS for screen readers',
      ],
      answer: 'The rules for the first screen, right in the HTML',
      hints: [
        'What is the visitor waiting for at the beginning?',
      ],
      explanation: 'The browser can paint without waiting for a file.',
      reviewSection: 'intuition',
    },
  ],
  mentalModel: [
    'I can say what happens to my CSS during a build.',
    'I know why file names have a fingerprint.',
    'I can publish without breaking open pages.',
  ],
  checkpoints: [
    'read-intuition',
  ],
}
