import { describe, expect, it } from 'vitest';
import { autoCards } from './autoCards.js';
import { TRACKS } from './trackLoader.js';

const run = (text) => {
  const cards = [];
  const marked = autoCards(text, cards, (i) => `@@auto-${i}@@`);
  return { marked, cards };
};

describe('cards from a lesson\'s own words', () => {
  it('a task line is one paragraph; the explanation after it stays outside', () => {
    const { marked, cards } = run('**Build:** write `score()`.\n\nThe score is the sum of the dice.');
    expect(cards).toEqual([{ type: 'card', kind: 'turn', label: 'Build', title: '', text: 'write `score()`.', auto: true }]);
    expect(marked).toContain('@@auto-0@@');
    expect(marked).toContain('The score is the sum of the dice.');
  });

  it('an explanation section runs to the next lead-in, taking its code and tables, and keeps a title', () => {
    const { marked, cards } = run([
      '**Understand: your own exception.** It **is a** `ValueError`.',
      '',
      '```text',
      '**Build:** inside code is not a lead-in',
      '```',
      '',
      '| a | b |',
      '|---|---|',
      '',
      '**Build:** next task.',
    ].join('\n'));
    expect(cards.map((c) => [c.label, c.kind, c.title])).toEqual([['Understand', 'idea', 'your own exception'], ['Build', 'turn', '']]);
    expect(cards[0].text).toContain('inside code is not a lead-in');
    expect(cards[0].text).toContain('| a | b |');
    expect(marked).not.toContain('next task');
  });

  it('stops before a target file, an interactive block, or a heading', () => {
    const { marked, cards } = run('**Understand:** first.\n\nmore.\n\n```python file=a.py\nx = 1\n```');
    expect(cards[0].text).toBe('first.\n\nmore.');
    expect(marked).toContain('```python file=a.py');
    expect(run('### The story so far\n\nBefore.\n\n@@predict-0@@\n\nAfter.').cards[0].text).toBe('Before.');
    expect(run('**What else, and why not.**\n\n| x |\n\n## Next step').cards[0].text).toBe('| x |');
  });

  it('leaves text alone that only looks similar', () => {
    for (const text of ['Some **Build:** in the middle of a line.', '**Building** is fun.', 'Line\n**Build:** right after a line, not a new paragraph.']) {
      expect(run(text).cards).toEqual([]);
    }
  });

  // Every word of every lesson is still on the page, exactly once: in the prose or in a card.
  it('loses and repeats nothing in any lesson', () => {
    const words = (s) => s.replace(/@@auto-\d+@@/g, ' ').split(/\s+/).map((w) => w.replace(/[^\p{L}\p{N}]/gu, '')).filter(Boolean).sort();
    let checked = 0;
    let carded = 0;
    for (const lessons of Object.values(TRACKS)) {
      for (const lesson of lessons) {
        const texts = [lesson.intro, ...lesson.steps.flatMap((s) => [s.prose, s.explain])].filter(Boolean);
        for (const text of texts) {
          const { marked, cards } = run(text);
          const after = [marked, ...cards.flatMap((c) => [c.label, c.title, c.text])].join('\n');
          expect(words(after), `${lesson.id}`).toEqual(words(text));
          checked++;
          carded += cards.length;
        }
      }
    }
    expect(checked).toBeGreaterThan(1000);
    expect(carded).toBeGreaterThan(1000);
  }, 60000); // reads all 900+ lessons: over the 5-second default when the whole suite runs at once
});
