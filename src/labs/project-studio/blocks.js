// blocks.js
// Lesson blocks: fenced sections of a step that the lesson panel shows as something other than
// plain prose. Each block stays where it was written; parseTrack replaces its fence with a
// marker line, and the panel puts the block's component there.
//
// Cards break a step into the parts a learner looks for. The fence name is the kind; anything
// after it on the fence line is the card's title:
//
//   ```why
//   The report already has every operation in it, so reading it beats asking Mastercam twice.
//   ```
//
//   ```idea Interfaces
//   An interface lists what a class must be able to do, without saying how.
//   ```
//
// Kinds: why (why this step, now), idea (a new idea, defined before it's used), think (questions
// to ask before writing code), turn (the learner's task), expected (what done looks like),
// errors (if it breaks), deeper (extra depth, collapsed until opened).
//
// A card's body is ordinary Markdown. Code inside it uses ~~~ fences, because a ``` line would
// end the card.
//
// Other blocks: quiz (quiz.js), order and match (arrange.js), trace (trace/trace.js).
import { parseQuiz } from './quiz.js';
import { parseMatch, parseOrder } from './arrange.js';
import { parseTrace } from './trace/trace.js';

export const CARD_KINDS = {
  why: { label: 'Why now' },
  idea: { label: 'New idea' },
  think: { label: 'Think it through' },
  turn: { label: 'Your turn' },
  expected: { label: 'Expected' },
  errors: { label: 'If it breaks' },
  deeper: { label: 'Go deeper', collapsed: true },
};

export function parseCard(kind, title, raw) {
  if (!CARD_KINDS[kind]) throw new Error(`Unknown card kind: ${kind}`);
  const text = raw.replace(/\r\n/g, '\n').trim();
  if (!text) throw new Error(`A ${kind} card is empty`);
  return { type: 'card', kind, title: (title || '').trim(), text };
}

const PARSERS = {
  // quiz.js: questions where every option has its own reason
  quiz: (_title, raw) => parseQuiz(raw),
  // arrange.js: drag into order, and drag to match
  order: parseOrder,
  match: parseMatch,
  // trace/trace.js: a small example to run, change and step through
  trace: parseTrace,
};
for (const kind of Object.keys(CARD_KINDS)) PARSERS[kind] = (title, raw) => parseCard(kind, title, raw);

export const BLOCK_KINDS = Object.keys(PARSERS);

// ```kind optional title\n body ```   (the fence name must be a whole word: ```whyever isn't one)
const FENCE = new RegExp('```(' + BLOCK_KINDS.join('|') + ')(?:[ \\t]+([^\\n]*))?\\n([\\s\\S]*?)```\\n?', 'g');

// Takes every block fence out of a step body. Returns the body with marker lines in their place,
// and the parsed blocks in order.
export function extractBlocks(body) {
  const blocks = [];
  const out = body.replace(FENCE, (_, kind, title, inner) => {
    blocks.push(PARSERS[kind](title, inner));
    return `\n${BLOCK_MARKER(blocks.length - 1)}\n\n`;
  });
  return { body: out, blocks };
}

export const BLOCK_MARKER = (i) => `@@block-${i}@@`;
