// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
vi.mock('react-router-dom', () => ({ useNavigate: () => () => {} }));
vi.mock('../../hooks/useThemeColors', () => ({ useThemeColors: () => ({}) }));
vi.mock('../../context/ThemeContext.jsx', () => ({ useGlobalTheme: () => ({ themeStyles: {} }) }));
vi.mock('./EditorPane.jsx', () => ({ default: () => null }));
vi.mock('./TerminalPanel.jsx', () => ({ default: () => null }));
vi.mock('../../components/math/MarkdownProse.jsx', () => ({ default: ({ text }) => <p>{text}</p> }));
import ProjectStudio from './index.jsx';
import { TRACKS } from './trackLoader.js';

// Steps 2 to 6 of the first lesson are only read: no check could ever turn them green.
it('marks a reading step when the learner moves on, and a step with checks only when they pass', async () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const lesson = TRACKS['swe-s01-ignition'].find(l => l.id.includes('01-01-01'));
  const reading = lesson.steps.findIndex(s => !s.checks?.length), checked = lesson.steps.findIndex(s => s.checks?.length);
  localStorage.setItem('project-studio-progress-v1', JSON.stringify({ position: { trackKey: 'swe-s01-ignition', lessonId: lesson.id, stepIndex: reading } }));
  const host = document.body.appendChild(document.createElement('div')); const root = createRoot(host);
  try {
    await act(async () => root.render(<ProjectStudio />));
    const mark = i => host.querySelectorAll('.ps-step')[i].hasAttribute('data-done');
    const next = () => act(async () => [...host.querySelectorAll('button')].find(b => b.textContent.startsWith('Next step')).click());
    expect(mark(reading)).toBe(false);
    await next();
    expect(mark(reading)).toBe(true);
    await act(async () => host.querySelectorAll('.ps-step')[checked].click());
    await next();
    expect(mark(checked)).toBe(false);
  } finally { await act(async () => root.unmount()); host.remove(); localStorage.clear(); }
});
