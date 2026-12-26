import { describe, expect, it } from 'vitest';
import classNames from './tailwind-extract.mjs';

describe('classNames', () => {
  it.each([
    ['<p className="mt-2 dark:bg-black/30 !p-0.5 -ml-1">', ['mt-2', 'dark:bg-black/30', '!p-0.5', '-ml-1']],
    ["const tone = on ? 'bg-app-panel':'text-app-muted';", ['bg-app-panel', 'text-app-muted']],
    ['`${wide}px-4 flex`', ['px-4', 'flex']],
    ['Add `flex`, then grid.', ['flex', 'grid']],
    ['<i className="w-[37px] flex">', ['w-[37px]', 'flex']],
    ['<i className="[&>p]:mt-2 grid-cols-[1fr_auto]">', ['[&>p]:mt-2', 'grid-cols-[1fr_auto]']],
    ['<i className="hover:bg-black/[0.03] [mask-type:luminance]">', ['hover:bg-black/[0.03]', '[mask-type:luminance]']],
    ['<i className="group-data-[open=true]:rotate-90">', ['group-data-[open=true]:rotate-90']],
  ])('finds the classes in %s', (line, expected) => {
    expect(classNames(line)).toEqual(expect.arrayContaining(expected));
  });

  it('takes a long list of numbers in its stride', () => {
    const numbers = `[[[${Array.from({ length: 9000 }, (_, i) => (i % 3 ? i : -i)).join(',')}]]]`;
    const start = performance.now();
    expect(classNames(numbers)).toEqual([]);
    expect(performance.now() - start).toBeLessThan(200);
  });
});
