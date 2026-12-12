// @vitest-environment happy-dom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../components/math/MarkdownProse.jsx', () => ({ default: ({ text }) => <p>{text}</p> }));
vi.mock('./DiffBlock.jsx', () => ({ default: () => <pre>reference source</pre> }));
import LessonPanel from './LessonPanel.jsx';
import { parseLesson } from './parseTrack.js';
import { extractBlocks, parseCard } from './blocks.js';
import { parseQuiz, shuffledOptions } from './quiz.js';
import { moveItem, parseMatch, parseOrder, seededShuffle } from './arrange.js';

describe('order and match', () => {
  it('reads items in the right order, and term = meaning pairs, with the point', () => {
    expect(parseOrder('Steps', 'Read\nCheck\nSave\n> Because.')).toEqual({ type: 'order', title: 'Steps', items: ['Read', 'Check', 'Save'], point: 'Because.' });
    const m = parseMatch('Codes', '`200` = it worked\n`404` = nothing matches = really');
    expect(m.pairs).toEqual([{ term: '`200`', meaning: 'it worked' }, { term: '`404`', meaning: 'nothing matches = really' }]);
  });

  it('refuses blocks that would be broken to use', () => {
    expect(() => parseOrder('', 'a\nb')).toThrow(/needs a title/);
    expect(() => parseOrder('T', 'a')).toThrow(/at least two/);
    expect(() => parseOrder('T', 'a\na')).toThrow(/twice/);
    expect(() => parseMatch('T', 'a = 1\nb')).toThrow(/term = meaning/);
    expect(() => parseMatch('T', 'a = 1\nb = 1')).toThrow(/twice/);
    expect(() => parseOrder('T', 'a\n> p\nb')).toThrow(/after the/);
  });

  it('never starts with the answer already in place', () => {
    for (const n of [2, 3, 4, 5]) {
      for (const seed of ['a', 'b', 'c', 'Steps']) {
        const s = seededShuffle(n, seed);
        expect([...s].sort()).toEqual([...Array(n).keys()]);
        expect(s.every((v, i) => v === i)).toBe(false);
      }
    }
    expect(moveItem(['a', 'b', 'c'], 0, 2)).toEqual(['b', 'c', 'a']);
  });
});

const QUIZ = [
  '? Which collection keeps operations in order?',
  '~~~csharp',
  'var ops = new ___<Operation>();',
  '~~~',
  '- HashSet',
  '  > A set has no order you can rely on.',
  '* List',
  '  > A list keeps the order you add things in,',
  '    and allows repeats.',
  '- Dictionary',
  '  > A dictionary is looked up by key, not walked in order.',
  '> Operations run in sequence, so order matters.',
  '',
  '? Second question?',
  '* Yes',
  '  > Because.',
  '- No',
  '  > Because not.',
].join('\n');

describe('quiz', () => {
  it('reads questions, options, reasons that run over lines, and the point', () => {
    const { questions } = parseQuiz(QUIZ);
    expect(questions).toHaveLength(2);
    expect(questions[0].question).toContain('new ___<Operation>()');
    expect(questions[0].options.map((o) => [o.text, o.right])).toEqual([['HashSet', false], ['List', true], ['Dictionary', false]]);
    expect(questions[0].options[1].reason).toBe('A list keeps the order you add things in,\nand allows repeats.');
    expect(questions[0].point).toBe('Operations run in sequence, so order matters.');
    expect(questions[1].point).toBe('');
  });

  it('refuses a question that could teach by accident', () => {
    expect(() => parseQuiz('? Q\n* A\n  > a')).toThrow(/at least two/);
    expect(() => parseQuiz('? Q\n- A\n  > a\n- B\n  > b')).toThrow(/exactly one right/);
    expect(() => parseQuiz('? Q\n* A\n  > a\n* B\n  > b')).toThrow(/exactly one right/);
    expect(() => parseQuiz('? Q\n* A\n- B\n  > b')).toThrow(/"A" needs a reason/);
    expect(() => parseQuiz('? Q\n* A\n  > same\n- B\n  > same')).toThrow(/repeats the reason/);
    expect(() => parseQuiz('stray\n? Q')).toThrow(/before any/);
  });

  it('shuffles the same way every time, and keeps every option', () => {
    const q = parseQuiz(QUIZ).questions[0];
    expect(shuffledOptions(q)).toEqual(shuffledOptions(q));
    expect([...shuffledOptions(q)].sort()).toEqual([0, 1, 2]);
  });
});

describe('cards', () => {
  it('reads the kind, an optional title and the body, and leaves a marker where each was', () => {
    const { body, blocks } = extractBlocks('Before.\n\n```why\nBecause now.\n```\n\n```idea Interfaces\nA list of abilities.\n~~~csharp\ninterface IMastercam {}\n~~~\n```\nAfter.\n');
    expect(blocks).toEqual([
      { type: 'card', kind: 'why', title: '', text: 'Because now.' },
      { type: 'card', kind: 'idea', title: 'Interfaces', text: 'A list of abilities.\n~~~csharp\ninterface IMastercam {}\n~~~' },
    ]);
    expect(body).toContain('@@block-0@@');
    expect(body).toContain('@@block-1@@');
    expect(body).toContain('Before.');
    expect(body).toContain('After.');
  });

  it('leaves code fences that only start with a card name alone, and rejects empty cards', () => {
    expect(extractBlocks('```whyever\nx\n```\n').blocks).toEqual([]);
    expect(() => parseCard('why', '', '  \n')).toThrow(/empty/);
  });
});

describe('cards in a lesson step', () => {
  let root, host;
  beforeEach(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    host = document.createElement('div'); document.body.appendChild(host);
    root = createRoot(host);
  });
  afterEach(async () => {
    await act(async () => root.unmount()); host.remove();
    delete globalThis.IS_REACT_ACT_ENVIRONMENT;
  });

  const LESSON = parseLesson([
    '---', 'title: Cards', '---', '',
    '## Read the report',
    '',
    '```why', 'The report has every operation.', '```',
    '',
    'Open the file.',
    '',
    '```turn Parse it', 'Read each operation into a list.', '```',
    '',
    '```deeper How XML readers stream', 'They read one element at a time.', '```',
    '',
    '```python file=report.py',
    'print(1)',
    '```',
    '',
    '```expected', 'A list of 12 operations.', '```',
  ].join('\n'), 'cards');

  it('keeps the step\'s target file and puts each card where it was written', async () => {
    const step = LESSON.steps[0];
    expect(step.file).toBe('report.py');
    expect(step.blocks.map((b) => b.kind)).toEqual(['why', 'turn', 'deeper', 'expected']);
    await act(async () => root.render(
      <LessonPanel C={{}} lesson={LESSON} lessons={[LESSON]} step={step} stepIndex={0} />,
    ));
    const cards = [...host.querySelectorAll('[data-card]')].map((el) => el.getAttribute('data-card'));
    expect(cards).toEqual(['why', 'turn', 'deeper', 'expected']);
    const text = host.textContent;
    expect(text.indexOf('The report has every operation.')).toBeLessThan(text.indexOf('Open the file.'));
    expect(text).toContain('Your turn');
    expect(text).toContain('Parse it');
    // "Go deeper" starts collapsed
    expect(host.querySelector('details[data-card="deeper"]').open).toBe(false);
  });

  const QUIZ_LESSON = parseLesson(['---', 'title: Quiz', '---', '', '## Check', '', '```quiz', QUIZ, '```'].join('\n'), 'quizzy');
  const renderQuiz = async () => {
    const step = QUIZ_LESSON.steps[0];
    await act(async () => root.render(<LessonPanel C={{}} lesson={QUIZ_LESSON} lessons={[QUIZ_LESSON]} step={step} stepIndex={0} />));
  };
  const first = () => host.querySelector('[data-quiz-question="1"]');
  const option = (text) => [...first().querySelectorAll('button')].find((b) => b.textContent.includes(text));

  it('a wrong pick shows only its reason and allows another try; the right pick shows every reason', async () => {
    localStorage.clear();
    await renderQuiz();
    expect(first().querySelectorAll('[data-reason]')).toHaveLength(0);

    await act(async () => option('HashSet').click());
    expect(first().textContent).toContain('A set has no order you can rely on.');
    expect(first().textContent).not.toContain('A dictionary is looked up by key');
    expect(first().textContent).toContain('Not that one');
    expect(option('List').disabled).toBe(false);
    expect(first().textContent).not.toContain('Operations run in sequence');

    await act(async () => option('List').click());
    expect(first().querySelectorAll('[data-reason]')).toHaveLength(3);
    expect(first().textContent).toContain('Right, after 2 tries.');
    expect(first().textContent).toContain('Operations run in sequence');
    expect(option('Dictionary').disabled).toBe(true);
  });

  const ARRANGE_LESSON = parseLesson(['---', 'title: Arrange', '---', '', '## Practise', '',
    '```order The pipeline', 'Read', 'Check', 'Save', '> Read before you check.', '```', '',
    '```match Codes', '`200` = it worked', '`404` = nothing matches', '`500` = the server broke', '> Codes tell the client what happened.', '```',
  ].join('\n'), 'arrange');
  const renderArrange = async () => {
    const step = ARRANGE_LESSON.steps[0];
    await act(async () => root.render(<LessonPanel C={{}} lesson={ARRANGE_LESSON} lessons={[ARRANGE_LESSON]} step={step} stepIndex={0} />));
  };
  const btn = (scope, text) => [...scope.querySelectorAll('button')].find((b) => b.textContent.trim() === text || b.getAttribute('aria-label') === text);

  it('order: the arrows move items, Check marks the wrong ones, and all right shows the point', async () => {
    localStorage.removeItem('project-studio-arrange-v1'); // the quiz tests' saved picks stay
    await renderArrange();
    const box = host.querySelector('[data-arrange="order"]');
    const items = () => [...box.querySelectorAll('li')].map((li) => Number(li.getAttribute('data-item')));
    await act(async () => btn(box, 'Check').click());
    expect(box.textContent).toMatch(/not in the right place yet/);
    expect(box.textContent).not.toContain('Read before you check.');
    // sort with the arrows: move each item up until it's at its index
    for (let want = 0; want < 3; want++) {
      while (items().indexOf(want) > want) {
        const label = `Move up: ${['Read', 'Check', 'Save'][want]}`;
        await act(async () => btn(box, label).click());
      }
    }
    expect(items()).toEqual([0, 1, 2]);
    await act(async () => btn(box, 'Check').click());
    expect(box.textContent).toContain('All right, after 2 checks.');
    expect(box.textContent).toContain('Read before you check.');
  });

  it('match: click a meaning, then a term; a wrong match is marked; solved is remembered', async () => {
    await renderArrange();
    const box = () => host.querySelector('[data-arrange="match"]');
    const placeOn = async (meaning, term) => {
      await act(async () => box().querySelector(`[data-meaning="${meaning}"]`).click());
      await act(async () => box().querySelector(`[data-slot="${term}"]`).click());
    };
    expect(btn(box(), 'Check').disabled).toBe(true);
    await placeOn(1, 0); await placeOn(0, 1); await placeOn(2, 2);
    await act(async () => btn(box(), 'Check').click());
    expect(box().textContent).toContain('2 not in the right place yet');
    // take the two wrong ones back and swap them
    await act(async () => box().querySelector('[data-slot="0"]').click());
    await act(async () => box().querySelector('[data-slot="1"]').click());
    await placeOn(0, 0); await placeOn(1, 1);
    await act(async () => btn(box(), 'Check').click());
    expect(box().textContent).toContain('All right, after 2 checks.');
    expect(box().textContent).toContain('Codes tell the client what happened.');

    await act(async () => root.unmount());
    root = createRoot(host);
    await renderArrange();
    expect(box().textContent).toContain('All right, after 2 checks.');
    expect(host.querySelector('[data-arrange="order"]').textContent).toContain('All right');
  });

  it('remembers the picks, and starts over on request', async () => {
    await renderQuiz();
    expect(first().textContent).toContain('Right, after 2 tries.');
    const again = [...first().querySelectorAll('button')].find((b) => b.textContent === 'Try this question again');
    await act(async () => again.click());
    expect(first().querySelectorAll('[data-reason]')).toHaveLength(0);
    await act(async () => option('List').click());
    expect(first().textContent).toContain('Right, first try.');
  });
});
