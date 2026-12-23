import { parse as parseCss } from "postcss";
import type { LabElement, BodyStyles } from "./types";
import type { CdnTag } from "./cdnLibraries";
import { withReadableIds } from "./readableIds";

// ─── elements → editable source parts ─────────────────────────────────────────
export const HTML_HEAD_LINES = [
  `<!DOCTYPE html>`,
  `<html lang="en">`,
  `<head>`,
  `  <meta charset="UTF-8" />`,
  `  <link rel="stylesheet" href="styles.css" />`,
  `  <script src="script.js" defer></script>`,
  `</head>`,
  `<body>`,
];

export function elementsToHtml(elements: LabElement[]): string {
  return elementsToHtmlWithRanges(elements).text;
}

/** The HTML tab's text, and which lines (1-based) each element occupies. */
export function elementsToHtmlWithRanges(elements: LabElement[]): { text: string; ranges: Map<string, { start: number; end: number }> } {
  const body = renderBody(elements, { indent: 1 });
  const offset = HTML_HEAD_LINES.length;
  const ranges = new Map<string, { start: number; end: number }>();
  for (const [id, r] of body.ranges) ranges.set(id, { start: r.start + offset + 1, end: r.end + offset + 1 });
  return { text: [...HTML_HEAD_LINES, ...body.lines, `</body>`, `</html>`].join("\n"), ranges };
}

const CSS_RESET = `/* Reset */
*, *::before, *::after {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

img, video, svg {
  display: block;
  max-width: 100%;
}

input, button, textarea, select {
  font: inherit;
}`;

// Custom properties (CSS variables) are conventionally declared at the very
// top of a stylesheet, before anything that might use them — the position a
// user typing `:root { --accent: ... }` above the reset comment clearly
// intended. elementsToCss otherwise always rebuilds custom CSS at the very
// end (see below), which silently relocated a hand-typed :root block behind
// the reset and every generated rule on the next round-trip. Variables still
// resolve correctly wherever the block ends up (the CSS cascade doesn't
// require "declare before use" the way JS does) — this is purely about not
// surprising a user by moving code they placed on purpose, not a functional
// fix. Only :root is hoisted; every other custom rule keeps acting as an
// override, applied after the generated rules it may be overriding.
function extractRootBlock(customCss: string): { rootBlock: string | null; rest: string } {
  try {
    const root = parseCss(customCss);
    const first = root.nodes.find(node => node.type === 'rule' && node.selector === ':root');
    if (!first) return { rootBlock: null, rest: customCss };
    const rootBlock = first.toString();
    first.remove();
    return { rootBlock, rest: root.toString().trim() };
  } catch { return { rootBlock: null, rest: customCss }; }

}

export function elementsToCss(
  elements: LabElement[],
  customCss = "",
  bodyStyles: BodyStyles = {},
): string {
  const named = withReadableIds(elements);
  const bodyRules = stylesToString(bodyStyles, "  ");
  const { rootBlock, rest: customCssWithoutRoot } = extractRootBlock(customCss.trim());
  const blocks: string[] = [
    ...(rootBlock ? [rootBlock, ``] : []),
    CSS_RESET,
    ``,
    `body {\n${bodyRules || "  margin: 0;\n  padding: 16px;\n  font-family: sans-serif;"}\n}`,
    ``,
    ...named
      .filter((el) => Object.keys(el.styles || {}).length > 0)
      .flatMap((el) => [`${idSelector(el)} {\n${stylesToString(el.styles, "  ")}\n}`, ``]),
  ];
  if (blocks[blocks.length - 1] === ``) blocks.pop();

  const mqByBreakpoint = new Map<string, { id: string; prop: string; value: string }[]>();
  for (const el of named) {
    for (const mq of el.mediaQueries || []) {
      const bp = mq.breakpoint;
      if (!mqByBreakpoint.has(bp)) mqByBreakpoint.set(bp, []);
      mqByBreakpoint.get(bp)!.push({ id: el.id, prop: mq.prop, value: mq.value });
    }
  }
  if (mqByBreakpoint.size > 0) {
    blocks.push("");
    for (const [bp, rules] of mqByBreakpoint) {
      const grouped = new Map<string, { prop: string; value: string }[]>();
      for (const r of rules) {
        if (!grouped.has(r.id)) grouped.set(r.id, []);
        grouped.get(r.id)!.push({ prop: r.prop, value: r.value });
      }
      const inner = [...grouped.entries()]
        .map(([id, propRules]) => {
          const propLines = propRules
            .map(({ prop, value }) => `    ${prop.replace(/([A-Z])/g, "-$1").toLowerCase()}: ${value};`)
            .join("\n");
          const el = named.find((e) => e.id === id)!;
          return `  ${idSelector(el)} {\n${propLines}\n  }`;
        })
        .join("\n");
      blocks.push(`@media (min-width: ${bp}) {\n${inner}\n}`);
    }
  }

  const trimmedCustom = customCssWithoutRoot.trim();
  if (trimmedCustom) blocks.push("", "/* Custom CSS */", trimmedCustom);
  return blocks.join("\n");
}

// ─── HTML string → elements ───────────────────────────────────────────────────
export function htmlToElements(
  code: string,
  existingElements: LabElement[] = [],
  javascript = "",
): LabElement[] | null {
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(code, "text/html");
    const body = doc.body;
    const SKIP = new Set(["script", "style", "meta", "link"]);
    const usedIds = new Set<string>();
    const existingById = new Map<string, LabElement>(existingElements.map((el) => [el.id, el]));
    const existingByHtmlId = new Map<string, LabElement>(
      existingElements
        .filter((el) => el.attrs?.id)
        .map((el) => [el.attrs.id, el]),
    );
    const existingByPath = new Map<string, LabElement>();
    const jsRefs = extractJavascriptRefs(javascript);

    function buildExistingPaths(parentId: string | null, prefix = ""): void {
      existingElements
        .filter((el) => (el.parentId ?? null) === parentId)
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
        .forEach((el, index) => {
          const path = prefix ? `${prefix}.${index}` : `${index}`;
          existingByPath.set(path, el);
          buildExistingPaths(el.id, path);
        });
    }
    buildExistingPaths(null);

    let counter = Date.now();
    function nextId(): string {
      let id = "el" + counter++;
      while (existingById.has(id) || usedIds.has(id)) id = "el" + counter++;
      return id;
    }

    function stableIdFor(node: Element, path: string): string {
      const explicitId = node.getAttribute("data-lab-id");
      const typedId = node.getAttribute("id")?.trim();
      const priorWithId = typedId ? existingByHtmlId.get(typedId) : undefined;
      if (!explicitId && priorWithId && !usedIds.has(priorWithId.id)) {
        usedIds.add(priorWithId.id);
        return priorWithId.id;
      }
      if (explicitId && !usedIds.has(explicitId)) {
        usedIds.add(explicitId);
        return explicitId;
      }
      const htmlId = node.getAttribute("id");
      const idMatchedByJs = htmlId && jsRefs.htmlIds.has(htmlId);
      const priorByHtmlId = htmlId ? existingByHtmlId.get(htmlId) : null;
      if (idMatchedByJs && priorByHtmlId && !usedIds.has(priorByHtmlId.id)) {
        usedIds.add(priorByHtmlId.id);
        return priorByHtmlId.id;
      }
      const prior = existingByPath.get(path);
      if (prior && !usedIds.has(prior.id)) {
        usedIds.add(prior.id);
        return prior.id;
      }
      const id = nextId();
      usedIds.add(id);
      return id;
    }

    function parseNode(node: Element, parentId: string | null, order: number, path: string): LabElement[] {
      const tag = node.tagName.toLowerCase();
      if (SKIP.has(tag)) return [];

      const styleStr = node.getAttribute("style") || "";
      const labIdAttr = node.getAttribute("data-lab-id");
      const typedHtmlId = node.getAttribute("id")?.trim();
      const byPath = existingByPath.get(path);
      // Styles belong to the id they were written under: an element that took
      // another's place in the code doesn't inherit its look.
      const existing =
        (labIdAttr ? existingById.get(labIdAttr) : undefined) ??
        (typedHtmlId ? existingByHtmlId.get(typedHtmlId) : undefined) ??
        (byPath && !byPath.attrs?.id?.trim() ? byPath : undefined);
      const inlineStyles = parseStyleString(styleStr);
      const styles = Object.keys(inlineStyles).length
        ? inlineStyles
        : { ...(existing?.styles || {}) };
      const attrs: Record<string, string> = {
        ...attrsFromNode(node),
      };

      const childEls = Array.from(node.children).filter(
        (c) => !SKIP.has(c.tagName.toLowerCase()),
      );
      // Text before and between child elements belongs to the document too.
      let content = "";
      for (const child of Array.from(node.childNodes)) {
        if (child.nodeType === Node.ELEMENT_NODE) break;
        if (child.nodeType === Node.TEXT_NODE) content += child.textContent || "";
      }
      let trailingText = "";
      for (let sibling = node.nextSibling; sibling && sibling.nodeType !== Node.ELEMENT_NODE; sibling = sibling.nextSibling) {
        if (sibling.nodeType === Node.TEXT_NODE) trailingText += sibling.textContent || "";
      }
      // Line breaks and indentation are layout of the code, not page text.
      if (!RAW_TEXT.has(tag)) {
        content = dropLayoutWhitespace(content);
        trailingText = dropLayoutWhitespace(trailingText);
      }

      const el: LabElement = {
        id: stableIdFor(node, path),
        tag,
        attrs,
        styles,
        content,
        preserveText: true,
        trailingText,
        parentId: parentId || null,
        order,
        mediaQueries: existing?.mediaQueries || [],
      };

      const descendants: LabElement[] = [];
      childEls.forEach((child, i) => {
        descendants.push(...parseNode(child, el.id, i, `${path}.${i}`));
      });

      return [el, ...descendants];
    }

    const rootNodes = Array.from(body.children).filter(
      (c) => !SKIP.has(c.tagName.toLowerCase()),
    );
    if (rootNodes.length === 0) return null;

    const result: LabElement[] = [];
    rootNodes.forEach((node, i) => result.push(...parseNode(node, null, i, `${i}`)));
    return result;
  } catch (err) {
    console.warn("htmlToElements parse error:", err);
    return null;
  }
}

export function extractJavascriptRefs(javascript = ""): { labIds: Set<string>; htmlIds: Set<string> } {
  const labIds = new Set<string>();
  const htmlIds = new Set<string>();
  const labIdPattern = /data-lab-id\s*=\s*(?:"([^"]+)"|'([^']+)')/g;
  const getElementPattern = /getElementById\(\s*(?:"([^"]+)"|'([^']+)')\s*\)/g;
  const queryIdPattern = /querySelector(?:All)?\(\s*(?:"#([^"]+)"|'#([^']+)')\s*\)/g;

  for (const match of javascript.matchAll(labIdPattern)) labIds.add(match[1] || match[2]);
  for (const match of javascript.matchAll(getElementPattern)) htmlIds.add(match[1] || match[2]);
  for (const match of javascript.matchAll(queryIdPattern)) htmlIds.add(match[1] || match[2]);

  return { labIds, htmlIds };
}

// ─── Shared element renderer ──────────────────────────────────────────────────
const VOID_TAGS = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"]);
// Inline elements stay on their parent's line, the way people write them.
const INLINE_TAGS = new Set(["a", "abbr", "b", "br", "button", "cite", "code", "em", "i", "img", "input", "kbd", "label", "mark", "q", "s", "select", "small", "span", "strong", "sub", "sup", "textarea", "time", "u"]);
const RAW_TEXT = new Set(["pre", "textarea", "code", "script", "style"]);

function dropLayoutWhitespace(text: string): string {
  if (!text.includes("\n")) return text;
  if (!text.trim()) return "";
  return text.replace(/^\s*\n\s*/, "").replace(/\s*\n\s*$/, "");
}

export interface RenderOptions {
  /** Preview only: tag each element with its bookkeeping id so a click can find it. */
  labIds?: boolean;
  /** Indent level of the outermost elements; omit for one unbroken line. */
  indent?: number;
}

function idSelector(el: LabElement): string {
  const id = el.attrs?.id?.trim() || el.id;
  return `#${/^[a-zA-Z_][\w-]*$/.test(id) ? id : id.replace(/[^\w-]/g, (ch) => `\\${ch}`)}`;
}

function renderBody(elements: LabElement[], options: RenderOptions = {}): { lines: string[]; ranges: Map<string, { start: number; end: number }> } {
  const named = withReadableIds(elements);
  const text = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const childrenOf = (id: string | null) => named
    .filter(c => (c.parentId ?? null) === id)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const open = (el: LabElement) => `<${el.tag}${renderAttrs(el.attrs)}${options.labIds ? ` data-lab-id="${escapeAttr(el.id)}"` : ""}`;
  function inline(el: LabElement): string {
    const tail = text(el.trailingText || "");
    if (VOID_TAGS.has(el.tag)) return `${open(el)} />${tail}`;
    const content = el.preserveText ? text(el.content || "") : el.content || "";
    return `${open(el)}>${content}${childrenOf(el.id).map(inline).join("")}</${el.tag}>${tail}`;
  }
  const lines: string[] = [];
  const ranges = new Map<string, { start: number; end: number }>();
  function block(el: LabElement, depth: number): void {
    const pad = "  ".repeat(depth);
    const start = lines.length;
    const kids = childrenOf(el.id);
    // Stack children on their own lines when there is no loose text to
    // disturb. Runs of inline children share a line, so no space appears
    // between them that the page didn't have.
    const stacked = kids.length > 0
      && !RAW_TEXT.has(el.tag)
      && !(el.content || "").trim()
      && kids.some(k => !INLINE_TAGS.has(k.tag))
      && kids.every(k => !(k.trailingText || "").trim());
    if (stacked) {
      lines.push(`${pad}${open(el)}>`);
      stackChildren(kids, depth + 1);
      lines.push(`${pad}</${el.tag}>`);
    } else {
      // Its own trailing text is written by the parent's line, if any.
      lines.push(`${pad}${inline({ ...el, trailingText: "" })}`);
      markInline(el);
    }
    ranges.set(el.id, { start, end: lines.length - 1 });
  }
  function markInline(el: LabElement): void {
    for (const c of childrenOf(el.id)) {
      ranges.set(c.id, { start: lines.length - 1, end: lines.length - 1 });
      markInline(c);
    }
  }
  function stackChildren(kids: LabElement[], depth: number): void {
    let run: LabElement[] = [];
    const flush = () => {
      if (!run.length) return;
      lines.push(`${"  ".repeat(depth)}${run.map((k, i) => inline(i === run.length - 1 ? { ...k, trailingText: "" } : k)).join("")}`);
      for (const k of run) { ranges.set(k.id, { start: lines.length - 1, end: lines.length - 1 }); markInline(k); }
      run = [];
    };
    for (const k of kids) {
      if (INLINE_TAGS.has(k.tag)) { run.push(k); continue; }
      flush();
      block(k, depth);
    }
    flush();
  }
  const roots = childrenOf(null);
  if (options.indent === undefined) return { lines: [roots.map(inline).join("")], ranges };
  const rootsStack = roots.every(r => !(r.trailingText || "").trim());
  if (rootsStack) stackChildren(roots, options.indent);
  else lines.push(`${"  ".repeat(options.indent)}${roots.map(inline).join("")}`);
  return { lines, ranges };
}

export function buildHtmlBody(elements: LabElement[], options: RenderOptions = {}): string {
  return renderBody(elements, options).lines.join("\n");
}

// ─── Export: standalone HTML ──────────────────────────────────────────────────
export function generateExportHtml(
  elements: LabElement[],
  bodyStyles: BodyStyles,
  customCss: string,
  javascript: string,
  cdnTags: CdnTag[] = [],
  pageTitle = "My Page",
  faviconUrl = "",
  options: { labIds?: boolean } = {},
): string {
  const htmlBody = buildHtmlBody(elements, { labIds: options.labIds, indent: 0 });
  const css = elementsToCss(elements, customCss, bodyStyles);

  const cdnHeadTags = cdnTags.map(({ url, type }) =>
    type === "stylesheet"
      ? `  <link rel="stylesheet" href="${url}" />`
      : `  <script src="${url}"></script>`,
  ).join("\n");

  const lines: (string | null)[] = [
    `<!DOCTYPE html>`,
    `<html lang="en">`,
    `<head>`,
    `  <meta charset="UTF-8" />`,
    `  <meta name="viewport" content="width=device-width, initial-scale=1.0" />`,
    `  <title>${pageTitle || "My Page"}</title>`,
    faviconUrl ? `  <link rel="icon" href="${faviconUrl}" />` : null,
    cdnHeadTags || null,
    `  <style>`,
    css.split("\n").map(l => `    ${l}`).join("\n"),
    `  </style>`,
    `</head>`,
    `<body>`,
    ``,
    htmlBody,
    ``,
    javascript?.trim() ? `<script>\n${javascript}\n</script>` : "",
    `</body>`,
    `</html>`,
  ];
  return lines.filter((l): l is string => l !== null && l !== "").join("\n");
}

// ─── Export: linked to separate files ────────────────────────────────────────
// `jsFileNames` are written in order — one `<script>` per real file (each
// downloads as itself, real editable source, not a merged/transpiled bundle;
// see HtmlLab.tsx's exportSplit). Defaults to a single "script.js" for any
// caller that hasn't been updated to pass real names.
export function generateLinkedHtml(elements: LabElement[], cdnTags: CdnTag[] = [], jsFileNames: string[] = ["script.js"], pageTitle = "My Page", faviconUrl = ""): string {
  const htmlBody = buildHtmlBody(elements, { indent: 0 });
  const cdnHeadTags = cdnTags.map(({ url, type }) =>
    type === "stylesheet"
      ? `  <link rel="stylesheet" href="${url}" />`
      : `  <script src="${url}"></script>`,
  ).join("\n");
  const jsTags = jsFileNames.map((name) => `  <script src="${name}" defer></script>`).join("\n");

  const lines: (string | null)[] = [
    `<!DOCTYPE html>`,
    `<html lang="en">`,
    `<head>`,
    `  <meta charset="UTF-8" />`,
    `  <meta name="viewport" content="width=device-width, initial-scale=1.0" />`,
    `  <title>${pageTitle || "My Page"}</title>`,
    faviconUrl ? `  <link rel="icon" href="${faviconUrl}" />` : null,
    cdnHeadTags || null,
    `  <link rel="stylesheet" href="styles.css" />`,
    `</head>`,
    `<body>`,
    ``,
    htmlBody,
    ``,
    jsTags || null,
    `</body>`,
    `</html>`,
  ];
  return lines.filter((l): l is string => l !== null).join("\n");
}

export function applyCssToElements(
  css: string,
  elements: LabElement[],
  javascript = "",
): { elements: LabElement[]; customCss: string; bodyStyles?: BodyStyles } {
  // The CSS being read was written with these names; use the same ones.
  elements = withReadableIds(elements);
  // Only the lab's own top-level rules are editable element styles. User
  // selectors, at-rules and their order remain CSS for the browser to apply.
  const styleById = new Map<string, Record<string, string>>();
  let bodyStyles: Record<string, string> | undefined;
  const mediaById = new Map<string, LabElement["mediaQueries"]>();
  const resetBlock = /\/\*\s*Reset\s*\*\/\s*\*,\s*\*::before,\s*\*::after\s*\{[^}]*\}\s*img,\s*video,\s*svg\s*\{[^}]*\}\s*input,\s*button,\s*textarea,\s*select\s*\{[^}]*\}/gi;
  const cleaned = css.replace(resetBlock, "").replace(/\/\*\s*Custom CSS\s*\*\//gi, "");
  try {
    const root = parseCss(cleaned);
    for (const node of [...root.nodes]) {
      if (node.type !== "rule") continue;
      const managedId = managedRuleId(node.selector, elements);
      if (!managedId && node.selector !== "body") continue;
      const values: Record<string, string> = {};
      node.nodes.forEach(decl => {
        if (decl.type === "decl") {
          const key = decl.prop.startsWith("--") ? decl.prop : decl.prop.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());
          values[key] = decl.value + (decl.important ? " !important" : "");
        }
      });
      if (managedId) styleById.set(managedId, { ...styleById.get(managedId), ...values });
      else bodyStyles = { ...bodyStyles, ...values };
      node.remove();
    }
    // Responsive rules created by Properties have a precise representable shape.
    // Re-import those instead of accumulating another copy on every keystroke.
    for (const node of [...root.nodes]) {
      if (node.type !== 'atrule' || node.name !== 'media') continue;
      const breakpoint = node.params.match(/^\(min-width:\s*([^()]+)\)$/)?.[1];
      if (!breakpoint) continue;
      for (const child of [...(node.nodes || [])]) {
        if (child.type !== 'rule') continue;
        const id = managedRuleId(child.selector, elements);
        if (!id) continue;
        const entries = mediaById.get(id) || [];
        child.nodes.forEach(decl => {
          if (decl.type === 'decl') entries.push({ breakpoint: breakpoint.trim(), prop: decl.prop.startsWith('--') ? decl.prop : decl.prop.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase()), value: decl.value + (decl.important ? ' !important' : '') });
        });
        mediaById.set(id, entries); child.remove();
      }
      if (!node.nodes?.length) node.remove();
    }
    return {
      elements: elements.map(el => ({ ...el, styles: styleById.get(el.id) ?? {}, mediaQueries: mediaById.get(el.id) ?? [] })),
      customCss: root.toString().trim(),
      ...(bodyStyles !== undefined ? { bodyStyles } : {}),
    };
  } catch {
    // Incomplete CSS is normal while typing; never flatten a half-written rule.
    return { elements, customCss: cleaned };
  }
}


// A rule the lab keeps as one element's own styles: `#heading-1 { … }` for an
// element with that id (or the older `[data-lab-id="el3"]` form).
function managedRuleId(selector: string, elements: LabElement[]): string | null {
  const legacy = selector.match(/^\[data-lab-id=(?:"([^"]+)"|'([^']+)')\]$/);
  if (legacy) {
    const id = legacy[1] || legacy[2];
    return elements.some(el => el.id === id) ? id : null;
  }
  const byId = selector.match(/^#([a-zA-Z_][\w-]*)$/);
  if (!byId) return null;
  return elements.find(el => el.attrs?.id?.trim() === byId[1])?.id ?? null;
}

export function stylesToString(styles: Record<string, string>, linePrefix = ""): string {
  return Object.entries(styles)
    .map(([k, v]) => {
      const prop = k.replace(/([A-Z])/g, "-$1").toLowerCase();
      return `${linePrefix}${prop}: ${v};`;
    })
    .join("\n");
}

function renderAttrs(attrs: Record<string, string> = {}): string {
  return Object.entries(attrs)
    .filter(([, value]) => value !== undefined && value !== null && String(value).trim() !== "")
    .map(([key, value]) => ` ${key}="${escapeAttr(value)}"`)
    .join("");
}

function escapeAttr(value: string): string {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function attrsFromNode(node: Element): Record<string, string> {
  const attrs: Record<string, string> = {};
  Array.from(node.attributes).forEach((attr) => {
    if (attr.name === "data-lab-id" || attr.name === "style") return;
    attrs[attr.name] = attr.value;
  });
  if (!("id" in attrs)) attrs.id = "";
  if (!("class" in attrs)) attrs.class = "";
  return attrs;
}

// ─── Full HTML document → lab state ──────────────────────────────────────────
export function parseHtmlDocument(htmlString: string): {
  elements: LabElement[];
  bodyStyles: BodyStyles;
  javascript: string;
  css: string;
} {
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(htmlString, "text/html");

    const styleEls = Array.from(doc.querySelectorAll("style"));
    const rawCss = styleEls.map((s) => s.textContent ?? "").join("\n\n");

    const scriptEls = Array.from(doc.querySelectorAll("script"));
    const javascript = scriptEls.map((s) => s.textContent).filter(Boolean).join("\n\n");

    const customCss = rawCss;

    const bodyStyleStr = doc.body?.getAttribute("style") || "";
    const bodyStyles: BodyStyles = parseStyleString(bodyStyleStr);

    const elements = htmlToElements(doc.body?.innerHTML || "", [], javascript) || [];

    return { elements, bodyStyles, javascript, css: customCss };
  } catch (err) {
    console.warn("parseHtmlDocument error:", err);
    return { elements: [], bodyStyles: {}, javascript: "", css: "" };
  }
}

export function parseStyleString(str: string): Record<string, string> {
  const result: Record<string, string> = {};
  if (!str) return result;
  try {
    const rule = parseCss(`a { ${str} }`).first;
    if (rule?.type !== 'rule') return result;
    rule.nodes.forEach(node => {
      if (node.type !== 'decl') return;
      const key = node.prop.startsWith('--') ? node.prop : node.prop.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());
      result[key] = node.value + (node.important ? ' !important' : '');
    });
  } catch { /* An incomplete declaration is retained in the source editor. */ }
  return result;
}
