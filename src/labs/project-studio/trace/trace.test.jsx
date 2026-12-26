// @vitest-environment happy-dom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const navigate = vi.fn();
vi.mock('react-router-dom', () => ({ useNavigate: () => navigate }));
vi.mock('../../../components/math/MarkdownProse.jsx', () => ({ default: ({ text }) => <p>{text}</p> }));
import TraceBlock from './TraceBlock.jsx';
import { changedNames, parseTrace, runTrace } from './trace.js';
import { parseLesson } from '../parseTrack.js';

describe('trace fences', () => {
  it('reads the language, title, code and things to try, in a lesson step', () => {
    const lesson = parseLesson('## One\n\nBefore.\n\n```trace python Two bytes\nn = 1\n\nprint(n)\n> Change `n`.\n> Then this.\n```\n\nAfter.', 'x');
    expect(lesson.steps[0].blocks).toEqual([{ type: 'trace', lang: 'python', title: 'Two bytes', code: 'n = 1\n\nprint(n)', tries: ['Change `n`.', 'Then this.'] }]);
    expect(lesson.steps[0].prose).toMatch(/Before\.[\s\S]*@@block-0@@[\s\S]*After\./);
  });
  it('refuses a language it cannot run and an empty example', () => {
    expect(() => parseTrace('ruby Hello', 'puts 1')).toThrow(/python or javascript/);
    expect(() => parseTrace('js Hello', '> Only this')).toThrow(/no code/);
  });
});

describe('stepping through JavaScript', () => {
  it('shows each line before it runs, with the names and output so far', async () => {
    const { steps, output, error } = await runTrace('javascript', 'let total = 0\nfor (const n of [1, 2]) {\n  total += n\n}\nconst word = "hi"\nconsole.log(total, word)');
    expect(error).toBe(null);
    expect(output).toBe('3 hi\n');
    expect(steps[0]).toEqual({ line: 1, frames: [{ name: '', vars: {} }], out: 0 });
    expect(steps.filter(s => s.line === 3).map(s => s.frames[0].vars)).toEqual([{ total: '0', n: '1' }, { total: '1', n: '2' }]);
    expect(steps.at(-1)).toEqual({ line: null, frames: [{ name: '', vars: { total: '3', word: '"hi"' } }], out: 5 });
  });
  it('shows the running function first and says which names changed', async () => {
    const { steps } = await runTrace('javascript', 'function add(a, b) {\n  const c = a + b\n  return c\n}\nconst x = add(1, 2)');
    expect(steps.some((step) => step.frames.some((frame) => 'this' in frame.vars))).toBe(false); // an empty this says nothing
    const inside = steps.findIndex(s => s.line === 3);
    expect(steps[inside].frames.map(f => f.name)).toEqual(['add', '']);
    expect([...changedNames(steps, inside)[0]]).toEqual(['c']);
    expect([...changedNames(steps, steps.length - 1)[0]]).toEqual(['x']);
  });
  it('reports an error with its line, and stops an endless loop', async () => {
    expect((await runTrace('javascript', 'let a = 1\nmissing()')).error).toEqual({ message: 'ReferenceError: missing is not defined', line: 2 });
    expect((await runTrace('javascript', 'let n = 0\nwhile (true) { n += 1 }')).error.message).toMatch(/too many steps/);
    expect((await runTrace('javascript', 'let = = 1')).error.message).toMatch(/SyntaxError/);
  });
});

describe('the block', () => {
  let host, root;
  const block = parseTrace('js Count', 'let n = 1\nn = n + 1\nconsole.log(n)');
  const button = name => [...host.querySelectorAll('button')].find(b => b.textContent === name);
  const click = name => act(async () => { button(name).click(); await new Promise(r => setTimeout(r, 20)); });
  beforeEach(async () => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true; localStorage.clear(); sessionStorage.clear(); navigate.mockClear();
    host = document.body.appendChild(document.createElement('div')); root = createRoot(host);
    await act(async () => root.render(<TraceBlock id="lesson-block-0" block={block} />));
    await runTrace('javascript', '1');
  });
  afterEach(async () => { await act(async () => root.unmount()); host.remove(); delete globalThis.IS_REACT_ACT_ENVIRONMENT; });

  it('runs, steps forwards and back, and marks what changed', async () => {
    await click('Run');
    expect(host.querySelector('.ps-trace-output pre').textContent).toBe('2\n');
    await click('Step through it');
    expect(host.textContent).toContain('About to run line 1');
    expect(host.querySelector('.ps-trace-output pre').textContent).toContain('Nothing printed yet');
    await click('Next line'); await click('Next line');
    expect(host.querySelector('[data-changed="true"]').textContent).toBe('n2');
    await click('Next line');
    expect(host.textContent).toContain('The program has finished.');
    expect(button('Next line').disabled).toBe(true);
    await click('Back');
    expect(host.textContent).toContain('About to run line 3');
  });
  it('keeps an edited example, opens it in CodeLens with a way back, and puts the original back', async () => {
    const area = host.querySelector('textarea');
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(area, 'console.log(7)');
      area.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await click('Run');
    expect(host.querySelector('.ps-trace-output pre').textContent).toBe('7\n');
    await click('CodeLens');
    expect(JSON.parse(localStorage.getItem('codelens-handoff'))).toMatchObject({ code: 'console.log(7)', lang: 'js' });
    expect(sessionStorage.getItem('codelens_return_path')).toBe('#/lab/project-studio');
    expect(navigate).toHaveBeenCalledWith('/codelens');
    expect(localStorage.getItem('project-studio-trace:lesson-block-0')).toBe('console.log(7)');
    await click('Reset');
    expect(host.querySelector('textarea').value).toBe(block.code);
    expect(localStorage.getItem('project-studio-trace:lesson-block-0')).toBe(null);
  });
});
