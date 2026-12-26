// @vitest-environment happy-dom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { orderFrames, reachFrames } from './sheetModel.js';
import { Order, Reach } from './sheet.jsx';

const reads = { B1: ['A1'], C1: ['B1', 'A1'], D1: ['Z9'] };
const at = { A1: [0, 0], B1: [1, 0], C1: [2, 0], D1: [1, 1], Z9: [0, 1] };
const last = frames => frames[frames.length - 1];

describe('following the arrows', () => {
  it('finds everything downstream, everything upstream, and stops in a circle', () => {
    expect(last(reachFrames(reads, 'A1')).found.sort()).toEqual(['B1', 'C1']);
    expect(last(reachFrames(reads, 'C1', 'reads')).found.sort()).toEqual(['A1', 'B1']);
    expect(last(reachFrames({ A1: ['B1'], B1: ['A1'] }, 'A1')).found.sort()).toEqual(['A1', 'B1']);
  });
  it('orders cells after what they read, and leaves a circle out', () => {
    expect(last(orderFrames(reads, ['C1', 'B1', 'A1'])).found).toEqual(['A1', 'B1', 'C1']);
    const stuck = last(orderFrames({ A1: ['B1'], B1: ['A1'], C1: ['B1'], D1: [] }));
    expect(stuck.found).toEqual(['D1']);
    expect(stuck.note).toContain('A1, B1, C1 never got to 0');
  });
});

describe('the sheet figures', () => {
  let host; let root;
  beforeEach(() => { globalThis.IS_REACT_ACT_ENVIRONMENT = true; host = document.body.appendChild(document.createElement('div')); root = createRoot(host); });
  afterEach(() => { act(() => root.unmount()); host.remove(); });
  const next = () => act(() => [...host.querySelectorAll('button')].find(b => b.textContent === 'Next').click());

  it('step through a visit and a placing', () => {
    act(() => root.render(<Reach at={at} reads={reads} start="A1" />));
    next();
    expect(host.querySelector('.swe-say').textContent).toContain('Visit A1. New: B1, C1.');
    act(() => root.render(<Order at={at} reads={reads} />));
    next();
    expect(host.querySelector('.swe-say').textContent).toContain('Place');
  });
});
