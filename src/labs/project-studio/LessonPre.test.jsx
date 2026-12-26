// @vitest-environment happy-dom
import React from 'react';
import { render } from '@testing-library/react';
import { expect, it } from 'vitest';
import MarkdownProse from '../../components/math/MarkdownProse.jsx';
import LessonPre from './LessonPre.jsx';

const drawings = (text) => render(<MarkdownProse text={text} components={{ pre: LessonPre }} />).container.querySelectorAll('.ps-drawing').length;

it('keeps the lines of drawings and columns together, and lets code and messages wrap', () => {
  expect(drawings('```text\nsrc/\n ├── grid.ts\n └── main.ts\n```')).toBe(1);
  expect(drawings('```text\nA1     flour\nA2     eggs\n```')).toBe(1);
  expect(drawings('```\n  +\n 2   3\n```')).toBe(1);
  expect(drawings('```text\nError: a long message that may wrap\n  at line 3\n```')).toBe(0);
  expect(drawings('```javascript\nconst a = 1;  // one\n```')).toBe(0);
});
