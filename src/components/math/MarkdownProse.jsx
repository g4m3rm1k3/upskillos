/**
 * MarkdownProse — renders lesson prose strings with full Markdown + LaTeX support.
 *
 * Uses the same pipeline as StickyNote:
 *   ReactMarkdown  →  remark-gfm (GFM: tables, strikethrough, etc.)
 *                  →  remark-math ($…$ inline, $$…$$ block)
 *                  →  rehype-katex (KaTeX rendering)
 *
 * Preprocessing converts the lesson-content notation to remark-math notation:
 *   \[…\]  →  $$…$$   (display / block math)
 *   \(…\)  →  $…$     (inline math)
 *   {{algebra:id|text}}  →  **text**  (bold label; preserves readability)
 */

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import rehypeRaw from "rehype-raw";
import { preprocess } from "./latexPreprocess.js";
import { CodeBlockPre, CodeBlockCode } from "./CodeBlock.jsx";
import { remarkLineBreaks, separateBlocks } from "./lineBreaks.js";

// ─── Tailwind class maps for ReactMarkdown elements ───────────────────────────

// One reading style for every lesson. The text is one colour (the theme's), so a heading stands out
// by size and weight and a bold word by weight alone: when headings and key terms shared a colour,
// everything on the page looked equally important. Lines stay near 68 characters, an easy measure.
const BODY = "text-[length:calc(17px*var(--reading-scale))] sm:text-[length:calc(18px*var(--reading-scale))] leading-[1.75] text-app-text font-[family-name:var(--reading-font)] max-w-[72ch]";

const PROSE_COMPONENTS = {
  // Headings
  h1: ({ children }) => (
    <h1 className="text-3xl sm:text-[34px] font-[family-name:var(--reading-font)] font-bold tracking-tight text-app-heading mt-12 mb-5 max-w-[72ch]">
      {children}
    </h1>
  ),
  h2: ({ children }) => (
    <h2 className="text-2xl sm:text-[28px] font-[family-name:var(--reading-font)] font-bold tracking-tight text-app-heading mt-12 mb-4 max-w-[72ch]">
      {children}
    </h2>
  ),
  h3: ({ children }) => (
    <h3 className="text-[20px] sm:text-[22px] font-[family-name:var(--reading-font)] font-bold tracking-tight text-app-heading mt-10 mb-3 max-w-[72ch]">
      {children}
    </h3>
  ),
  h4: ({ children }) => (
    <h4 className="text-[12px] font-sans font-bold uppercase tracking-[0.16em] text-app-muted mt-6 mb-2 max-w-[72ch]">
      {children}
    </h4>
  ),
  // Paragraphs
  p: ({ children }) => (
    <p className={`mb-5 last:mb-0 ${BODY}`}>
      {children}
    </p>
  ),
  // Bold: weight, not colour
  strong: ({ children }) => (
    <strong className="font-bold text-app-strong">
      {children}
    </strong>
  ),
  // Italic
  em: ({ children }) => (
    <em className="italic">{children}</em>
  ),
  // Fenced code blocks get the shared pre wrapper + Prism highlighting;
  // inline code (single backtick) keeps its own pill styling.
  pre: CodeBlockPre,
  code: ({ className, children }) => (
    <CodeBlockCode
      className={className}
      inlineClassName="px-1.5 py-0.5 rounded-md bg-app-sunk font-mono text-[0.85em] text-app-text border border-app-line"
    >
      {children}
    </CodeBlockCode>
  ),
  // Unordered list
  ul: ({ children }) => (
    <ul className={`list-disc pl-7 space-y-2 mb-5 ${BODY} marker:text-app-muted`}>
      {children}
    </ul>
  ),
  // Ordered list
  // A list that goes on after a table or some code keeps its number.
  ol: ({ children, start }) => (
    <ol start={start} className={`list-decimal pl-7 space-y-2 mb-5 ${BODY} marker:text-app-muted marker:font-sans marker:font-semibold`}>
      {children}
    </ol>
  ),
  li: ({ children }) => <li className="pl-2">{children}</li>,
  // Block quote
  blockquote: ({ children }) => (
    <blockquote className="border-l-4 border-app-accent pl-6 pr-4 py-3 my-8 text-app-text font-[family-name:var(--reading-font)] text-[length:calc(17px*var(--reading-scale))] sm:text-[length:calc(18px*var(--reading-scale))] leading-[1.75] bg-app-sunk rounded-r-xl max-w-[72ch]">
      {children}
    </blockquote>
  ),
  // Horizontal rule
  hr: () => <hr className="my-10 border-t border-app-line max-w-[72ch]" />,
  // Tables
  table: ({ children }) => (
    <div className="overflow-x-auto my-8 rounded-xl border border-app-line">
      <table className="w-full text-[15px] border-collapse font-sans">{children}</table>
    </div>
  ),
  thead: ({ children }) => (
    <thead className="bg-app-sunk">{children}</thead>
  ),
  tbody: ({ children }) => <tbody>{children}</tbody>,
  tr: ({ children }) => (
    <tr className="border-b border-app-line">
      {children}
    </tr>
  ),
  th: ({ children }) => (
    <th className="px-3 py-2 text-left font-semibold text-app-text border border-app-line">
      {children}
    </th>
  ),
  td: ({ children }) => (
    <td className="px-3 py-2 text-app-text border border-app-line">
      {children}
    </td>
  ),
  // Links. An in-app link (#/lab/..., #/chapter/...) stays in this tab, where
  // the HashRouter follows it; anything else opens in a new tab.
  a: ({ href, children }) => (
    <a
      href={href}
      {...(href?.startsWith("#/") ? {} : { target: "_blank", rel: "noopener noreferrer" })}
      className="text-brand-600 dark:text-brand-400 underline hover:text-brand-700 dark:hover:text-brand-300"
    >
      {children}
    </a>
  ),
};

// ─── Component ────────────────────────────────────────────────────────────────

/**
 * Render a single prose string (one item from lesson.intuition.prose etc.)
 * as a block with full markdown + math support. `components` adds or replaces element
 * renderers (Project Studio uses it for its key hints). `breaks` keeps the line breaks inside
 * a paragraph, which Markdown would otherwise join.
 */
export default function MarkdownProse({ text, className = "", components, breaks = false }) {
  if (!text) return null;
  return (
    <div className={className}>
      <ReactMarkdown
        remarkPlugins={breaks ? [remarkGfm, remarkMath, remarkLineBreaks] : [remarkGfm, remarkMath]}
        rehypePlugins={[rehypeRaw, rehypeKatex]}
        components={components ? { ...PROSE_COMPONENTS, ...components } : PROSE_COMPONENTS}
      >
        {preprocess(breaks ? separateBlocks(text) : text)}
      </ReactMarkdown>
    </div>
  );
}
