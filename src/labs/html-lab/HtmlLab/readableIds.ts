import type { LabElement } from "./types";

// The lab keeps its own bookkeeping id on every element (`el12`), but that id
// never appears in the learner's code. When the code has to point at one
// element (a style set in Properties, a script that changes it), the element
// gets an ordinary HTML id instead, named after what it is: `heading-1`,
// `button-2`. That is what a person writing the page by hand would do.

const BASE_NAMES: Record<string, string> = {
  h1: "heading", h2: "heading", h3: "heading", h4: "heading", h5: "heading", h6: "heading",
  p: "text", span: "text", strong: "text", em: "text", small: "text",
  a: "link", img: "image", button: "button", input: "input", textarea: "input",
  select: "choice", label: "label", form: "form",
  ul: "list", ol: "list", li: "item",
  div: "box", section: "section", article: "article", aside: "aside",
  header: "header", footer: "footer", nav: "nav", main: "main",
  table: "table", tr: "row", td: "cell", th: "cell",
  video: "video", audio: "audio", canvas: "canvas",
};

export function baseNameFor(tag: string): string {
  return BASE_NAMES[tag] ?? (/^[a-z][a-z0-9-]*$/.test(tag) ? tag : "element");
}

/** Does this element need an HTML id so its styles can be written as CSS? */
export function needsId(el: LabElement): boolean {
  if (el.attrs?.id?.trim()) return false;
  return Object.keys(el.styles || {}).length > 0 || (el.mediaQueries?.length ?? 0) > 0;
}

/**
 * Gives an HTML id to every element in `wanted` (bookkeeping ids) and every
 * element whose styles need one. Existing ids are kept; new ones are the
 * first free `<name>-<n>`. Returns the same array when nothing changes.
 */
export function withReadableIds(elements: LabElement[], wanted: Iterable<string> = []): LabElement[] {
  const want = new Set(wanted);
  const missing = elements.filter(el => !el.attrs?.id?.trim() && (want.has(el.id) || needsId(el)));
  if (missing.length === 0) return elements;
  const taken = new Set(elements.map(el => el.attrs?.id?.trim()).filter(Boolean) as string[]);
  const named = new Map<string, string>();
  for (const el of missing) {
    const base = baseNameFor(el.tag);
    let n = 1;
    while (taken.has(`${base}-${n}`)) n++;
    const id = `${base}-${n}`;
    taken.add(id);
    named.set(el.id, id);
  }
  return elements.map(el => named.has(el.id) ? { ...el, attrs: { ...el.attrs, id: named.get(el.id)! } } : el);
}

/** The CSS selector a learner would write for this element. */
export function selectorFor(el: LabElement, elements: LabElement[] = [el]): string {
  const named = withReadableIds(elements.some(e => e.id === el.id) ? elements : [...elements, el], [el.id]);
  const id = named.find(e => e.id === el.id)?.attrs.id ?? baseNameFor(el.tag);
  return `#${cssIdent(id)}`;
}

function cssIdent(value: string): string {
  if (typeof CSS !== "undefined" && CSS.escape) return CSS.escape(value);
  return value.replace(/[^a-zA-Z0-9_-]/g, ch => `\\${ch}`);
}
