// @vitest-environment happy-dom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import MarkdownProse from './MarkdownProse.jsx';

describe('numbered lists', () => {
  it('go on with their number after something else came between', () => {
    render(<MarkdownProse text={'1. one\n2. two\n\nA paragraph.\n\n3. three'} />);
    expect(screen.getAllByRole('list').map((list) => list.getAttribute('start'))).toEqual([null, '3']);
  });
});
