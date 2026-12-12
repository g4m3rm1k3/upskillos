// autoCards.js
// The lessons already mark their parts in words: "**Build:** …", "**Understand: …**",
// "### The story so far". This turns those into cards (blocks.js), so every lesson gets the
// card layout without being rewritten. A lesson written with card fences gets the same look.
//
// Two shapes of section:
//   para: the lead-in's own paragraph only ("**Build:** write `score()`." is a one-line task,
//         and the explanation after it isn't part of the task).
//   full: everything up to the next lead-in, heading, interactive block or target file
//         ("**Understand: …**" runs over several paragraphs, tables and code).
//
// The card's label is the lesson's own words ("Build, on your own"); the kind sets its colour.

// [lead-in text (as written, without the colon), kind, shape, collapsed]
const LEADS = [
  ['Build, on your own', 'turn', 'full'],
  ['Build', 'turn', 'para'],
  ['This step', 'turn', 'para'],
  ['Run it yourself', 'turn', 'para'],
  ['Experiment', 'turn', 'para'],
  ['Explore, then restore', 'turn', 'para'],
  ['Check now', 'expected', 'para'],
  ['Outcome', 'expected', 'para'],
  ['Understand', 'idea', 'full'],
  ['How it works', 'idea', 'full'],
  ['Rule of thumb', 'idea', 'para'],
  ['Predict', 'think', 'para'],
  ['Recall before looking at code', 'think', 'para'],
  ['What else, and why not', 'deeper', 'full'],
  ['Where the picture stops working', 'deeper', 'full'],
  ['By the end you can', 'why', 'full'],
  ['You need', 'why', 'para'],
];

const HEADINGS = [
  ['The story so far', 'why', 'full'],
  ['What this lesson builds', 'why', 'full'],
  ['What this lesson asks', 'why', 'full'],
  ['What you have', 'why', 'full'],
  ['What happened', 'expected', 'full'],
  ['How it works', 'idea', 'full'],
  ['How the pieces fit', 'idea', 'full'],
  ['Explain it without the reference', 'think', 'full'],
  ['Explain and transfer', 'think', 'full'],
];

// "**Optional, ★★:** …" is an optional challenge.
const OPTIONAL = /^Optional, ★+$/;

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const LEAD_NAMES = LEADS.map(([name]) => escape(name)).join('|');
// **Build:** rest   |   **Understand: a title.** rest   |   **What else, and why not.**   |   **Optional, ★★:** rest
const LEAD_RE = new RegExp(`^\\*\\*(${LEAD_NAMES}|Optional, ★+)(?:([:.])\\s*(.*?))?\\*\\*\\s*(.*)$`);
const HEADING_RE = /^###\s+(.+?)\s*$/;
const MARKER_RE = /^@@[a-z]+-\d+@@$/;
const FENCE_RE = /^(```|~~~)/;
const TARGET_FENCE_RE = /^```\S*.*\b(file|edit)=/;

function leadFor(line) {
  const m = line.match(LEAD_RE);
  if (!m) return null;
  const [, name, punct, inBold, after] = m;
  const found = LEADS.find(([n]) => n === name);
  const [kind, shape] = found ? [found[1], found[2]] : OPTIONAL.test(name) ? ['turn', 'full'] : [null, null];
  if (!kind) return null;
  // "**Understand: your own exception.** Text" → title "your own exception", body "Text".
  // "**Build:** write it." → no title, body "write it."
  // "**Optional, ★★★. Needs a GitHub account.**" → title "Needs a GitHub account".
  const title = punct && inBold ? inBold.replace(/[.:]$/, '') : '';
  return { label: name, kind, shape, title, first: after || '' };
}

function headingFor(line) {
  const m = line.match(HEADING_RE);
  if (!m) return null;
  const found = HEADINGS.find(([n]) => n === m[1]);
  return found ? { label: found[0], kind: found[1], shape: found[2], title: '', first: '' } : null;
}

// Rewrites `body`, replacing each recognised section with a marker line from `marker(i)`, and
// pushes its card onto `blocks`. Code fences are skipped over whole, so nothing inside code is
// read as a lead-in.
export function autoCards(body, blocks, marker) {
  const lines = body.split('\n');
  const out = [];
  let i = 0;
  const isStop = (line) => !!(leadFor(line) || /^#{1,6}\s/.test(line) || MARKER_RE.test(line.trim()) || TARGET_FENCE_RE.test(line));

  while (i < lines.length) {
    const line = lines[i];
    if (FENCE_RE.test(line)) {
      // copy a fenced block untouched
      const fence = line.slice(0, 3);
      out.push(line); i++;
      while (i < lines.length && !lines[i].startsWith(fence)) out.push(lines[i++]);
      if (i < lines.length) out.push(lines[i++]);
      continue;
    }
    const head = (i === 0 || !lines[i - 1].trim()) ? (leadFor(line) || headingFor(line)) : null;
    if (!head) { out.push(line); i++; continue; }

    const text = head.first ? [head.first] : [];
    i++;
    if (head.shape === 'para') {
      while (i < lines.length && lines[i].trim() && !FENCE_RE.test(lines[i]) && !isStop(lines[i])) text.push(lines[i++]);
    } else {
      // full: paragraphs, lists, tables and ordinary code, up to the next stop
      while (i < lines.length) {
        const l = lines[i];
        if (TARGET_FENCE_RE.test(l)) break;
        if (FENCE_RE.test(l)) {
          const fence = l.slice(0, 3);
          text.push(l); i++;
          while (i < lines.length && !lines[i].startsWith(fence)) text.push(lines[i++]);
          if (i < lines.length) text.push(lines[i++]);
          continue;
        }
        if (isStop(l) && (!lines[i - 1]?.trim() || /^#{1,6}\s/.test(l) || MARKER_RE.test(l.trim()))) break;
        text.push(l); i++;
      }
    }
    const content = text.join('\n').trim();
    if (!content && !head.title) { out.push(line); continue; } // a bare heading with nothing under it stays a heading
    blocks.push({ type: 'card', kind: head.kind, label: head.label, title: head.title, text: content, auto: true });
    out.push('', marker(blocks.length - 1), '');
  }
  return out.join('\n');
}
