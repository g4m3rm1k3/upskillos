// @vitest-environment happy-dom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it } from 'vitest';
import { Rerender } from './react.jsx';

it('describes the owner of a state again, and everything inside it, but nothing beside or above it', () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  const tree = { name: 'App', children: [{ name: 'Bar' }, { name: 'Grid', children: [{ name: 'cell', times: 2600 }] }] };
  const press = label => act(() => [...host.querySelectorAll('button')].find(b => b.textContent === label).click());
  const states = () => [...host.querySelectorAll('.react-part')].map(part => part.dataset.state).join(' ');
  act(() => root.render(<Rerender tree={tree} owners={['App', 'Bar']} />));
  expect(states()).toBe('still still still still');
  press('Type a letter'); press('Type a letter');
  expect(states()).toBe('owner called called called');
  expect(host.querySelector('.swe-say').textContent).toContain('2,603 parts. In all so far: 5,206 parts');
  act(() => { const select = host.querySelector('select'); select.value = 'Bar'; select.dispatchEvent(new Event('change', { bubbles: true })); });
  press('Type a letter');
  expect(states()).toBe('still owner still still');
  act(() => root.unmount());
  host.remove();
});
