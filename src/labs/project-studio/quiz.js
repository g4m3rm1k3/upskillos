// quiz.js
// A ```quiz fence: questions where every option carries its own reason. A wrong pick shows why
// it's wrong and lets the learner try again; the right pick shows the reason for every option,
// so a lucky guess still teaches.
//
//   ```quiz
//   ? Which collection keeps operations in the order Mastercam lists them?
//   - HashSet<Operation>
//     > A set has no order you can rely on, and drops duplicates.
//   * List<Operation>
//     > A list keeps items in the order you add them.
//   > (optional) Shown after the right answer: the point of the whole question.
//
//   ? The next question...
//   ```
//
// `? ` starts a question; further lines before the first option continue it (code uses ~~~
// fences). `- ` is a wrong option and `* ` the right one, at the start of the line. An indented
// `> ` under an option is its reason, and more indented lines continue it. A `> ` at the start of
// a line, after the options, is the question's point.
//
// Rules, so a question can't teach by accident: at least two options, exactly one right one, and
// every option has a reason of its own (not empty, and not the same text as another reason in
// the quiz, which usually means it was pasted under the wrong option).

export function parseQuiz(raw) {
  const questions = [];
  let q = null;
  let option = null; // the option whose reason is being read
  let where = null;  // 'question' | 'reason' | 'point'

  for (const line of raw.replace(/\r\n/g, '\n').split('\n')) {
    let m;
    if ((m = line.match(/^\?\s?(.*)$/))) {
      q = { question: m[1], options: [], point: '' };
      questions.push(q);
      option = null; where = 'question';
    } else if (!q) {
      if (line.trim()) throw new Error(`Quiz line before any "? " question: ${line}`);
    } else if ((m = line.match(/^([-*])\s(.*)$/))) {
      option = { text: m[2].trim(), right: m[1] === '*', reason: null };
      q.options.push(option);
      where = null;
    } else if ((m = line.match(/^\s+>\s?(.*)$/)) && option) {
      if (option.reason != null) throw new Error(`Option "${option.text}" has two reasons`);
      option.reason = m[1]; where = 'reason';
    } else if ((m = line.match(/^>\s?(.*)$/))) {
      q.point = m[1]; where = 'point';
    } else if (where === 'question') {
      q.question += `\n${line}`;
    } else if (where === 'reason' && (/^\s+\S/.test(line) || !line.trim())) {
      option.reason += `\n${line.trim()}`;
    } else if (where === 'point') {
      q.point += `\n${line}`;
    } else if (line.trim()) {
      throw new Error(`Quiz line not understood: ${line}`);
    }
  }

  if (!questions.length) throw new Error('A quiz needs at least one "? " question');
  const seen = new Map();
  for (const item of questions) {
    item.question = item.question.trim();
    item.point = item.point.trim();
    const label = item.question.split('\n')[0];
    if (!item.question) throw new Error('A quiz question is empty');
    if (item.options.length < 2) throw new Error(`Quiz "${label}" needs at least two options`);
    const right = item.options.filter((o) => o.right).length;
    if (right !== 1) throw new Error(`Quiz "${label}" needs exactly one right option (marked *), found ${right}`);
    for (const o of item.options) {
      o.reason = (o.reason ?? '').trim();
      if (!o.reason) throw new Error(`Quiz "${label}": option "${o.text}" needs a reason (an indented > line under it)`);
      if (seen.has(o.reason)) throw new Error(`Quiz "${label}": option "${o.text}" repeats the reason given for "${seen.get(o.reason)}"`);
      seen.set(o.reason, o.text);
    }
  }
  return { type: 'quiz', questions };
}

// The options in a shuffled order that's the same on every visit (seeded from the question), so
// the right answer isn't always where the author wrote it.
export function shuffledOptions(question) {
  let seed = 2166136261;
  for (const ch of question.question) seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619) >>> 0;
  const order = question.options.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    seed = Math.imul(seed ^ (seed >>> 15), 2246822507) >>> 0;
    const j = seed % (i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}
