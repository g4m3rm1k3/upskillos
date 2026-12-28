// @vitest-environment happy-dom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ClassDiagram, SequenceDiagram } from './uml.jsx';
import { endShape, layout } from './umlModel.js';
import { sequenceLayout } from './umlSequenceModel.js';

const classes = [
  { name: 'IHandler', stereotype: 'interface', operations: ['+Handle(request)'], col: 1, row: 0 },
  { name: 'Router', fields: ['-otherwise'], col: 0, row: 1 },
  { name: 'HeadAsGet', col: 2, row: 1 },
  { name: 'Route', col: 0, row: 2 },
];
const lines = [
  { from: 'Router', to: 'IHandler', kind: 'implements', say: 'A Router is an IHandler.' },
  { from: 'Router', to: 'IHandler', kind: 'keeps', say: 'A Router keeps an IHandler.' },
  { from: 'HeadAsGet', to: 'IHandler', kind: 'implements', say: 'A HeadAsGet is an IHandler.' },
  { from: 'Router', to: 'Route', kind: 'owns', many: '0..*', say: 'A Router owns its Routes.' },
];

describe('layout', () => {
  const plan = layout(classes, lines);
  const box = name => plan.boxes.find(b => b.name === name);

  it('keeps boxes apart', () => {
    for (const a of plan.boxes) for (const b of plan.boxes) if (a !== b) {
      expect(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, `${a.name} and ${b.name}`).toBe(true);
    }
  });
  it('ends every line on the facing sides, and no two in one place', () => {
    const [up] = plan.lines;
    expect(up.a[1]).toBe(box('Router').y);
    expect(up.b[1]).toBe(box('IHandler').y + box('IHandler').h);
    expect(new Set(plan.lines.slice(0, 3).map(l => l.b[0])).size).toBe(3);
  });
  it('refuses a class or a line it does not know', () => {
    expect(() => layout(classes, [{ from: 'Router', to: 'Nobody', kind: 'uses' }])).toThrow(/Nobody/);
    expect(() => layout(classes, [{ from: 'Router', to: 'Route', kind: 'likes' }])).toThrow(/likes/);
  });
  it('puts the point of a mark where the line meets the box', () => {
    expect(endShape('hollow', [5, 5], [5, 50]).list[0]).toEqual([5, 5]);
    expect(endShape(null, [5, 5], [5, 50]).kind).toBeNull();
  });
});

describe('ClassDiagram', () => {
  let host, root;
  beforeEach(() => { globalThis.IS_REACT_ACT_ENVIRONMENT = true; host = document.createElement('div'); document.body.append(host); root = createRoot(host); });
  afterEach(() => { act(() => root.unmount()); host.remove(); });

  it('reads the line that is chosen, and lets go of it again', async () => {
    await act(async () => root.render(<ClassDiagram classes={classes} lines={lines} />));
    expect(host.textContent).toContain('«interface»');
    const button = [...host.querySelectorAll('button')].find(b => b.textContent.includes('◆'));
    await act(async () => button.click());
    expect(host.querySelector('.swe-say').textContent).toBe('Owns. A Router owns its Routes.');
    expect(host.querySelectorAll('.uml-box[data-active="true"]')).toHaveLength(2);
    await act(async () => button.click());
    expect(host.querySelector('.swe-say').textContent).toContain('Choose a line');
  });
});

const who = ['Host', 'CatchErrors', 'Page'];
const messages = [
  { from: 'Host', to: 'CatchErrors', kind: 'call', text: 'Handle(GET /a rather long address here)', say: 'The host asks.' },
  { from: 'CatchErrors', to: 'Page', kind: 'call', text: 'Handle', say: 'It asks on.' },
  { from: 'Page', to: 'Page', kind: 'call', text: 'reads the shelf', say: 'The page works.' },
  { from: 'Page', to: 'CatchErrors', kind: 'error', text: 'exception', say: 'The page throws.' },
];

describe('sequenceLayout', () => {
  const plan = sequenceLayout(who, messages);
  it('makes room for the names and for every text', () => {
    plan.boxes.slice(1).forEach((b, i) => expect(b.x - b.w / 2).toBeGreaterThan(plan.boxes[i].x + plan.boxes[i].w / 2));
    expect(plan.boxes[1].x - plan.boxes[0].x).toBeGreaterThan(messages[0].text.length * 6.5);
    expect(plan.width).toBeGreaterThan(plan.boxes[2].x + messages[2].text.length * 6.5);
  });
  it('goes down one row at a time', () => expect(new Set(plan.rows.slice(1).map((r, i) => r.y - plan.rows[i].y)).size).toBe(1));
  it('refuses a name or a kind it does not know', () => {
    expect(() => sequenceLayout(who, [{ ...messages[0], to: 'Nobody' }])).toThrow(/Nobody/);
    expect(() => sequenceLayout(who, [{ ...messages[0], kind: 'wish' }])).toThrow(/wish/);
  });
});

describe('SequenceDiagram', () => {
  let host, root;
  beforeEach(() => { globalThis.IS_REACT_ACT_ENVIRONMENT = true; host = document.createElement('div'); document.body.append(host); root = createRoot(host); });
  afterEach(() => { act(() => root.unmount()); host.remove(); });

  it('shows one message at a time, and all of them', async () => {
    await act(async () => root.render(<SequenceDiagram who={who} messages={messages} />));
    const press = async name => act(async () => [...host.querySelectorAll('button')].find(b => b.textContent === name).click());
    expect(host.querySelectorAll('.uml-line')).toHaveLength(0);
    await press('Next message');
    expect(host.querySelector('.swe-say').textContent).toBe('Call. The host asks.');
    await press('Show all');
    expect(host.querySelectorAll('.uml-line')).toHaveLength(4);
    expect(host.querySelector('.swe-say').textContent).toBe('Exception. The page throws.');
    await press('Back');
    expect(host.querySelectorAll('.uml-line')).toHaveLength(3);
  });
});
