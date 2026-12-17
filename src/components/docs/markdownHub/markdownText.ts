// Plain text work on a doc's Markdown: heading ids, the Terms and Objects
// sections, splitting into blocks, pages and sections, and LaTeX delimiters.

export type LabelPattern = { style: string; re: RegExp };
// A node of the HTML tree react-markdown hands to components (hast).
export type HastNode = { type: string; tagName?: string; value?: string; properties?: Record<string, unknown>; children?: HastNode[] };

import { findConceptDocPath } from "./docTree";

export function headingId(text: string): string {
  return String(text)
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .trim();
}

// Pulls a Header field's own body out as a standalone markdown fragment —
// e.g. everything under a lesson's Terms or Objects-and-methods label — so
// it can be rendered a second time in the Reference side panel, styled
// identically to its inline copy since it's re-parsed through the same
// MD_COMPONENTS/getMdCss pipeline. LESSON SCHEMA.md's own wording for these
// two fields has drifted across the life of this corpus, so a single fixed
// pattern misses most existing lessons; four label shapes are recognized
// (checked against the real corpus, 2026-08-19 — a plain regex census
// found only 37 files matching the current bulleted-list shape alone, vs.
// ~1,385 once all four were recognized):
//   "list"    — "- **Terms used in this lesson**" (current schema; body is
//               a nested list, indented 2sp under the bullet by CommonMark's
//               own list-continuation rule)
//   "flat"    — "**Terms introduced in this lesson:**" as its own bold
//               paragraph (colon inside or outside the closing **), body is
//               an ordinary top-level list right below it
//   "heading" — "## Terms used in this lesson" as a real heading
//   "plain"   — "Terms used in this lesson" with no markup at all
// Each style's body ends at a different boundary (see STYLE below), so the
// matched style — not just whether a label matched — has to drive where
// extraction stops. A style that produced no body (e.g. "**Terms
// introduced in this lesson:** none new — ...", content inline on the
// label's own line rather than a body underneath) returns null, same as
// finding no label at all — nothing to show is the honest result, not a
// guess at what "none new" might have meant structurally.
export const TERMS_LABEL_PATTERNS: LabelPattern[] = [
  { style: "list", re: /^- \*\*Terms (?:used|introduced) in this lesson\*\*\s*$/ },
  { style: "flat", re: /^\*\*Terms (?:used|introduced) in this lesson:?\*\*:?\s*$/ },
  { style: "heading", re: /^#{1,6}\s+Terms (?:used|introduced) in this lesson\s*$/ },
  { style: "plain", re: /^Terms (?:used|introduced) in this lesson:?\s*$/ },
];

export const OBJECTS_LABEL_PATTERNS: LabelPattern[] = [
  { style: "list", re: /^- \*\*Objects and methods used\*\*\s*$/ },
  { style: "flat", re: /^\*\*Objects and methods used:?\*\*:?\s*$/ },
  { style: "heading", re: /^#{1,6}\s+Objects and methods used\s*$/ },
  { style: "plain", re: /^Objects and methods used:?\s*$/ },
];

export const ALL_HEADER_LABEL_PATTERNS = [...TERMS_LABEL_PATTERNS, ...OBJECTS_LABEL_PATTERNS];

export function isHeaderLabelLine(line: string): boolean {
  return ALL_HEADER_LABEL_PATTERNS.some((p) => p.re.test(line));
}

export function extractHeaderListSection(content: string | null | undefined, patterns: LabelPattern[]) {
  if (!content) return null;
  const lines = content.split("\n");
  let startIdx = -1;
  let style = null;
  for (let i = 0; i < lines.length; i++) {
    const hit = patterns.find((p) => p.re.test(lines[i]));
    if (hit) {
      startIdx = i;
      style = hit.style;
      break;
    }
  }
  if (startIdx === -1) return null;
  let endIdx = lines.length;
  for (let i = startIdx + 1; i < lines.length; i++) {
    const line = lines[i];
    if (line.trim() === "") continue;
    // "list" content is always indented under its bullet, so any column-0
    // line — the next Header field, a heading, or the closing "---" — ends
    // it. The other three styles sit at column 0 themselves, so their own
    // boundary is only a real heading, an "---" rule, or the next known
    // Header label (an object's own bare-bold name paragraph, e.g.
    // "**`SQLiteOpenHelper`**", looks identical in shape but isn't one of
    // the four known labels, so it's correctly kept as section content).
    const structuralBoundary =
      /^#{1,6}\s/.test(line) || /^-{3,}\s*$/.test(line) || isHeaderLabelLine(line);
    const listBoundary = style === "list" && /^\S/.test(line);
    if (structuralBoundary || listBoundary) {
      endIdx = i;
      break;
    }
  }
  let body = lines.slice(startIdx + 1, endIdx);
  if (style === "list") {
    body = body.map((line: string) => (line.startsWith("  ") ? line.slice(2) : line));
  }
  const text = body.join("\n").trim();
  return text || null;
}

// Splits an extracted Terms/Objects section back into its individual
// entries — one per top-level (column-0) block — so the Reference panel's
// search can filter down to just the entries that actually match, rather
// than scrolling to one hit and leaving everything else in the way. Same
// "next column-0 line starts a new block" rule as extractHeaderListSection
// itself, applied one level down: after that function's own dedent, every
// entry (a term bullet, an object's name-plus-shape bullet, the trailing
// "Everything else..." label) starts flush left again.
//
// Each block keeps its own ORIGINAL trailing blank line(s) (if any) rather
// than being trimmed, and the caller rejoins surviving blocks with "" —
// not a fixed separator. This one broke the panel's styling once already:
// joining with a fixed "\n\n" inserted a blank line between every sibling
// term/object that previously had none, and in CommonMark a blank line
// between list items makes the whole list "loose" — which wraps every
// item's content in a <p>, breaking the exact `<strong>`-then-`<br>` (and
// `<strong><code>` / nested `<ul>`) shape the term-bullet and object-card
// CSS `:has()` selectors depend on. Preserving each block's real original
// gap (one "\n" for an originally-tight pair, "\n\n" for an
// originally-loose one, nothing if the block was last) keeps every
// surviving subset byte-identical to how that stretch of the real
// document was already formatted — including the unfiltered case, which
// must reproduce the source exactly.
export function splitTopLevelBlocks(text: string | null | undefined): string[] {
  if (!text) return [];
  const lines = text.split("\n");
  const blocks: string[] = [];
  let current: string[] = [];
  for (const line of lines) {
    if (/^\S/.test(line) && current.length) {
      blocks.push(current.join("\n") + "\n");
      current = [line];
    } else {
      current.push(line);
    }
  }
  if (current.length) blocks.push(current.join("\n"));
  return blocks.filter((b) => b.trim());
}

// Wraps every match of `query` in <mark> so rehypeRaw renders it as a real
// highlighted span, matching against the term/object's full text — name
// AND definition — not just its bolded name. Skips backtick code spans:
// text inside `` `...` `` isn't reparsed as markdown OR raw HTML, so a
// <mark> tag landing inside one would show up as literal, unrendered text
// instead of a highlight.
export function highlightMatches(text: string, query: string): string {
  if (!query) return text;
  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(escaped, "gi");
  return text
    .split(/(`[^`]*`)/g)
    .map((segment) =>
      segment.startsWith("`") ? segment : segment.replace(re, (m) => `<mark>${m}</mark>`),
    )
    .join("");
}

export function extractText(node: any): string {
  if (!node) return "";
  if (typeof node === "string") return node;
  if (Array.isArray(node)) return node.map(extractText).join("");
  if (node?.props?.children !== undefined)
    return extractText(node.props.children);
  return "";
}

// Whether this paragraph node contains an inline trigger that
// MdInlineCode/MdLink will turn into a <ConceptEmbedTrigger>. Historically
// this trigger expanded inline into a full markdown document — real
// block-level elements (h1, p, ul, ...) landing inside what's structurally
// a <p>, invalid per the HTML content model, which React's DOM renderer
// does not auto-correct: it built the broken tree exactly as instructed,
// and browsers laid it out unpredictably. That's fixed now for a more
// direct reason — the trigger no longer renders block content inline at
// all, it opens ConceptWindowProvider's own window instead (see
// ConceptEmbedTrigger, below) — but this check is left in place as a
// harmless no-op safeguard rather than removed, since a <button> trigger
// is valid inside a <p> either way.
export function paragraphContainsConceptEmbed(node: HastNode | null | undefined): boolean {
  if (!node) return false;

  function walk(n: HastNode | null | undefined): boolean {
    if (!n) return false;
    if (n.type === "element" && n.tagName === "code") {
      const text = (n.children || [])
        .filter((c) => c.type === "text")
        .map((c) => c.value)
        .join("");
      if (text.endsWith(".md")) {
        const filename = text.split("/").pop();
        if (findConceptDocPath(filename)) return true;
      }
    }
    if (n.type === "element" && n.tagName === "a") {
      const href = String(n.properties?.href || "");
      const hrefBase = href.split("#")[0];
      if (hrefBase.endsWith(".md") && hrefBase.includes("/concepts/")) {
        const filename = hrefBase.split("/").pop();
        if (findConceptDocPath(filename)) return true;
      }
    }
    return (n.children || []).some(walk);
  }

  return (node.children || []).some(walk);
}

// remark-math only recognizes $...$ / $$...$$. Content pasted from AI tools
// (ChatGPT, Claude, etc.) commonly uses \( ... \) / \[ ... \] instead — and
// worse, plain Markdown's backslash-escape rule silently drops the lone
// backslash before remark-math ever sees it, leaving bare brackets. Rewrite
// those delimiters to dollar form first, skipping inline code spans so code
// samples containing literal brackets aren't touched.
export function convertTexDelimiters(text: string): string {
  return text
    .split(/(`[^`\n]+`)/g)
    .map((part: string) =>
      part.startsWith("`")
        ? part
        : part
            .replace(/\\\[([\s\S]*?)\\\]/g, (_: string, inner: string) => `$$${inner}$$`)
            .replace(/\\\(([\s\S]*?)\\\)/g, (_: string, inner: string) => `$${inner}$`),
    )
    .join("");
}

// remark-math only treats $$...$$ as block/display math (the boxed "math
// well" styling) when the delimiters sit alone on their own line. A whole
// line that's just "$$<equation>$$" — common when content gets pasted or
// authored compactly — parses as inline math instead and silently loses the
// box. Promote any such line to a proper three-line block.
export function normalizeDisplayMath(text: string): string {
  return text
    .split("\n")
    .map((line: string) => {
      const m = line.match(/^(\s*)\$\$(.+)\$\$(\s*)$/);
      return m && m[2].trim() ? `${m[1]}$$\n${m[2].trim()}\n$$${m[3]}` : line;
    })
    .join("\n");
}

// Each returned page also carries startLine (1-indexed, in the ORIGINAL
// document) — SectionedMarkdown renders each page's title and body through
// their own separate <ReactMarkdown> calls, so headingId's line-based ids
// (see useHeadingId, above) need this to translate a slice-relative line
// back to a real document line.
export function splitIntoPages(markdown: string): { content: string; startLine: number }[] {
  const lines = markdown.split("\n");
  const pages: { content: string; startLine: number }[] = [];
  let currentPage: string[] = [];
  let currentStartLine = 1;
  let inCodeBlock = false;

  lines.forEach((line, idx) => {
    if (line.trim().startsWith("```")) {
      inCodeBlock = !inCodeBlock;
    }

    if (line.startsWith("## ") && !inCodeBlock) {
      if (currentPage.length > 0) {
        pages.push({ content: currentPage.join("\n"), startLine: currentStartLine });
      }
      currentPage = [line];
      currentStartLine = idx + 1;
    } else {
      currentPage.push(line);
    }
  });
  if (currentPage.length > 0) {
    pages.push({ content: currentPage.join("\n"), startLine: currentStartLine });
  }

  return pages;
}

// startLine is this markdown slice's own 1-indexed line number in the
// original document (see splitIntoPages above for why) — each returned
// section carries its own startLine, computed by counting newlines up to
// that point, so a heading buried in, say, the 4th prose chunk of a page
// still resolves to its true document line rather than restarting at 1.
export function splitMarkdownSections(markdown: string, startLine = 1) {
  const sections: { type: "prose" | "code"; content: string; startLine: number }[] = [];
  const fenceRe = /^```[^\n]*\n[\s\S]*?^```[ \t]*$/gm;
  const lineAt = (charIdx: number) =>
    startLine + (markdown.slice(0, charIdx).match(/\n/g) || []).length;
  let lastIdx = 0;
  let match;
  while ((match = fenceRe.exec(markdown)) !== null) {
    const before = markdown.slice(lastIdx, match.index);
    if (before.trim())
      sections.push({ type: "prose", content: before, startLine: lineAt(lastIdx) });
    sections.push({ type: "code", content: match[0], startLine: lineAt(match.index) });
    lastIdx = match.index + match[0].length;
  }
  const after = markdown.slice(lastIdx);
  if (after.trim())
    sections.push({ type: "prose", content: after, startLine: lineAt(lastIdx) });
  return sections;
}
