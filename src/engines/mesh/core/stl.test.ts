import { describe, expect, it } from 'vitest';
import { EditMesh } from './EditMesh';
import { parseSTL } from './formats';

// A unit cube as 12 triangles, corners listed per triangle (as an STL stores them).
const C = [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]];
const QUADS = [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]];
const TRIS = QUADS.flatMap(([a, b, c, d]) => [[a, b, c], [a, c, d]]);

function binary(tris: number[][], extra = 0): ArrayBuffer {
  const buf = new ArrayBuffer(84 + 50 * tris.length + extra);
  const v = new DataView(buf);
  v.setUint32(80, tris.length, true);
  tris.forEach((t, i) => t.forEach((c, k) => C[c].forEach((x, j) => v.setFloat32(84 + 50 * i + 12 + 12 * k + 4 * j, x, true))));
  return buf;
}
const text = (s: string) => new TextEncoder().encode(s).buffer as ArrayBuffer;

describe('STL import', () => {
  it('reads a binary STL cube, and welding makes it one closed solid', () => {
    const pos = parseSTL(binary(TRIS));
    expect(pos.length).toBe(12 * 9);
    const s = EditMesh.fromTriangles(pos).weld(1e-6).compact().stats();
    expect(s.verts).toBe(8);
    expect(s.faces).toBe(12);
    expect(s.closed).toBe(true);
    expect(s.components).toBe(1);
  });

  it('reads a text STL', () => {
    const body = TRIS.map((t) => `facet normal 0 0 0\n outer loop\n${t.map((c) => `  vertex ${C[c].join(' ')}`).join('\n')}\n endloop\nendfacet`).join('\n');
    const pos = parseSTL(text(`solid cube\n${body}\nendsolid cube\n`));
    expect(EditMesh.fromTriangles(pos).weld(1e-6).compact().stats().verts).toBe(8);
  });

  it('refuses a file that is neither, with a reason', () => {
    expect(() => parseSTL(binary(TRIS, 7))).toThrow(/not an STL/);
    expect(() => parseSTL(text('solid broken\nvertex 1 2\nendsolid'))).toThrow(/whole triangles/);
  });
});
