// @vitest-environment happy-dom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { autoColumns, boxAcross, cascade, contrast, flexLine, fluid, justify, specificity } from './webModel.js';
import { Box, Cascade, Contrast, Flex, Fluid, Grid } from './web.jsx';

// The expected numbers are what Chromium gave for the same CSS (1,490 random cases were compared
// with it when this was written).
describe('what a browser works out', () => {
  it('counts padding and border outside or inside the width', () => {
    expect(boxAcross({ width: 300, padding: 20, border: 2, sizing: 'content-box' }).outside).toBe(344);
    expect(boxAcross({ width: 300, padding: 20, border: 2, sizing: 'border-box' })).toMatchObject({ outside: 300, content: 256 });
    expect(boxAcross({ width: 20, padding: 20, border: 2, sizing: 'border-box' }).outside).toBe(44);
  });
  it('shares the space that is left, and the space that is missing', () => {
    const three = [{ basis: 100, grow: 1 }, { basis: 100, grow: 2 }, { basis: 100 }];
    expect(flexLine(three, 600).sizes).toEqual([200, 300, 100]);
    expect(flexLine([{ basis: 300 }, { basis: 100 }], 200).sizes).toEqual([150, 50]);
    expect(flexLine([{ basis: 300 }, { basis: 100, min: 80 }], 200).sizes).toEqual([120, 80]);
    expect(flexLine([{ basis: 166 }, { basis: 96, grow: 2, shrink: 0, min: 26 }, { basis: 30, shrink: 0, min: 34 }, { basis: 180, min: 22 }], 367, 13).sizes.map(Math.round)).toEqual([95, 96, 34, 103]);
    expect(justify('space-around', 560, 2)).toEqual({ before: 140, between: 280, after: 140 });
  });
  it('fits as many columns as there is room for', () => {
    const at = width => autoColumns({ width, min: 256, gap: 24, items: 3 }).columns;
    expect([368, 535, 536, 815, 816, 1200].map(at)).toEqual([1, 1, 2, 2, 3, 3]);
    expect(autoColumns({ width: 1200, min: 256, gap: 24, items: 3, mode: 'auto-fill' }).columns).toBe(4);
  });
  it('holds a fluid size between its ends, and measures contrast', () => {
    const rule = { min: 32, base: 24, percent: 2.5, max: 48 };
    expect([280, 640, 1280].map(w => fluid(rule, w).size)).toEqual([32, 40, 48]);
    expect(contrast('#9aa5b1', '#ffffff').toFixed(2)).toBe('2.50');
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21);
  });
  it('prefers the more specific rule, then the later one', () => {
    expect(specificity('#box nav a.name')).toEqual([1, 1, 2]);
    expect(specificity('a:hover')).toBe(null);
    const path = [{ name: 'main' }, { name: 'p', id: 'first', classes: ['note'] }];
    const order = selectors => cascade(selectors.map(selector => ({ selector })), path).map(r => r.selector);
    expect(order(['p', '#first', '.note', 'nav p'])).toEqual(['#first', '.note', 'p', 'nav p']);
    expect(cascade([{ selector: 'p' }, { selector: 'p' }], path)[0].order).toBe(2);
  });
});

describe('the web figures', () => {
  let host; let root;
  beforeEach(() => { globalThis.IS_REACT_ACT_ENVIRONMENT = true; host = document.body.appendChild(document.createElement('div')); root = createRoot(host); });
  afterEach(() => { act(() => root.unmount()); host.remove(); });
  const show = element => { act(() => root.render(element)); return host.querySelector('.swe-say').textContent; };

  it('draw with their defaults and say the sum', () => {
    expect(show(<Box />)).toContain('300 + 44 = 344px');
    expect(show(<Flex />)).toContain('shared in 1 part');
    expect(show(<Grid width={400} />)).toContain('1 fits');
    expect(show(<Contrast />)).toContain('2.50 : 1');
    expect(show(<Fluid />)).toContain('= 40');
    expect(show(<Cascade rules={[{ selector: 'p', value: 'green' }, { selector: 'p', value: 'red' }]} elements={[{ label: '<p>', path: [{ name: 'p' }] }]} />)).toContain('The later one wins');
  });
});
