// How react-markdown draws a doc's pieces: inline code, links (including
// concept embeds), maths, images and headings with ids.

import { useMemo, useContext } from "react";
import katex from "katex";
import Prism from "../../../utils/prism.js";
import "prismjs/components/prism-javascript";
import "prismjs/components/prism-typescript";
import "prismjs/components/prism-python";
import "prismjs/components/prism-java";
import "prismjs/components/prism-c";
import "prismjs/components/prism-cpp";
import "prismjs/components/prism-csharp";
import "prismjs/components/prism-go";
import "prismjs/components/prism-rust";
import "prismjs/components/prism-bash";
import "prismjs/components/prism-sql";
import "prismjs/components/prism-json";
import "prismjs/components/prism-css";
import "prismjs/components/prism-markup";
import "prismjs/components/prism-diff";
import { useConceptWindow, useConceptNav } from "../../desktop/ConceptWindowProvider.jsx";
import { findConceptDocPath, resolveDocPath, titleFromPath } from "./docTree";
import { headingId, extractText, paragraphContainsConceptEmbed } from "./markdownText";
import { MATH_FENCE_LANGS, PRISM_LANG_ALIAS } from "./languages.js";
import { TERM_REFS } from "./termRefs.js";
import { useIsDark } from "../../../utils/useIsDark.js";
import { DocsCtx, ChunkLineOffsetCtx } from "./hubContext.js";
import { MdCodeBlock } from "./MdCodeBlock.jsx";

export function MdInlineCode({ children }) {
  const text = String(children);

  if (text.endsWith(".md")) {
    const filename = text.split("/").pop();
    const docPath = findConceptDocPath(filename);
    if (docPath) {
      const title = filename.replace(".md", "").replace(/[-_]/g, " ");
      return <ConceptEmbedTrigger docPath={docPath} title={title} />;
    }
  }

  const ref = TERM_REFS[text];
  return (
    <>
      <code>{text}</code>
      {ref && (
        <span
          className={`md-ref-badge ${ref.src}`}
          title={ref.desc}
          role="link"
          tabIndex={0}
          style={{ cursor: "pointer" }}
          onClick={() => window.open(ref.url, "_blank", "noopener,noreferrer")}
          onKeyDown={(e) =>
            e.key === "Enter" &&
            window.open(ref.url, "_blank", "noopener,noreferrer")
          }
        >
          {ref.src}↗
        </span>
      )}
    </>
  );
}

// Concept references used to expand inline into an accordion that recursed
// into another copy of itself for a concept-in-a-concept reference — each
// level added its own border+padding, so nesting a few deep visibly shrank
// and indented every level in (measured: 885px -> 835px -> ... one real
// case, Lesson 05 giving-the-machine-a-memory's fold-vs-scan ->
// fold-reduce-pattern). Now it's just a trigger: first click opens the
// shared ConceptWindowProvider window; a concept reference found *inside*
// that window's own content (see useConceptNav, checked below) pushes onto
// that same window's breadcrumb instead of opening/nesting a second one.
export function ConceptEmbedTrigger({ docPath, title }) {
  const conceptWindow = useConceptWindow();
  const nav = useConceptNav();
  const { activeFile } = useContext(DocsCtx);

  return (
    <button
      onClick={(e) => {
        e.preventDefault();
        if (nav) {
          nav.push(docPath, title);
        } else {
          conceptWindow.openFromLesson(docPath, title, titleFromPath(activeFile));
        }
      }}
      className="inline-flex items-center gap-1.5 my-1 px-3 py-1.5 rounded-full font-bold text-sm transition-all duration-200 bg-white dark:bg-slate-800 border border-brand-200 dark:border-brand-500/30 text-brand-600 dark:text-brand-400 shadow-[0_2px_10px_-2px] shadow-brand-500/40 hover:shadow-[0_4px_18px_-2px] hover:shadow-brand-500/60 hover:-translate-y-0.5 hover:border-brand-400 dark:hover:border-brand-400"
    >
      <span className="text-[12px]">📚</span> Concept: {title}
    </button>
  );
}

export function MdLink({ href, children }) {
  const { activeFile, onDocLink, scrollToHeading } = useContext(DocsCtx);

  // Same-page anchor — scroll the content container instead of the window
  if (href?.startsWith("#")) {
    return (
      <a
        href={href}
        onClick={(e) => {
          e.preventDefault();
          scrollToHeading?.(href.slice(1));
        }}
      >
        {children}
      </a>
    );
  }

  // Relative .md link — always load in Studio, never navigate away
  const hrefBase = href?.split("#")[0] ?? "";
  const isRelativeMd =
    hrefBase.endsWith(".md") &&
    !href.startsWith("http") &&
    !href.startsWith("//");
  if (isRelativeMd) {
    const docPath = resolveDocPath(activeFile, href);

    // Concept references are addressed by filename, not by a correctly-
    // relative path (see findConceptDocPath) — a link is treated as a
    // concept reference if it's structurally pointing into *some*
    // `concepts/` folder, regardless of whether the written `../` depth
    // actually resolves against this doc's own location.
    if (hrefBase.includes("/concepts/")) {
      const conceptDocPath = findConceptDocPath(hrefBase.split("/").pop());
      if (conceptDocPath) {
        return (
          <ConceptEmbedTrigger docPath={conceptDocPath} title={extractText(children)} />
        );
      }
    }

    return (
      <a
        href="#"
        onClick={(e) => {
          e.preventDefault();
          if (docPath) onDocLink?.(docPath);
        }}
        style={{
          opacity: docPath ? 1 : 0.5,
          cursor: docPath ? "pointer" : "default",
        }}
        title={docPath ? undefined : "Linked document not found in this Studio"}
      >
        {children}
      </a>
    );
  }

  const isExternal =
    href &&
    (href.startsWith("http://") ||
      href.startsWith("https://") ||
      href.startsWith("//"));
  return (
    <a
      href={href}
      target={isExternal ? "_blank" : undefined}
      rel={isExternal ? "noopener noreferrer" : undefined}
    >
      {children}
    </a>
  );
}

// Unlanguaged fences are mostly plain-text/ASCII diagrams, equation systems,
// and terminal output (confirmed: 250+ existing docs rely on bare ``` for
// exactly that) — not real code, and not necessarily valid LaTeX either,
// so running them through KaTeX risks mangling them (e.g. unicode
// subscripts/arrows in an ASCII equation system get parsed as math symbols
// and garbled). Instead, give every bare fence the same boxed "math well"
// visual treatment as a display equation, but render it verbatim as plain
// text — no formatter touches the content, so it can't be misinterpreted.
export function MdPlainWell({ code }) {
  return (
    <div className="katex-display">
      <pre>{code}</pre>
    </div>
  );
}

export function MdMathBlock({ code }) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(code, {
        displayMode: true,
        throwOnError: false,
      });
    } catch (e) {
      return `<span class="katex-error">${e.message}</span>`;
    }
  }, [code]);
  return <div dangerouslySetInnerHTML={{ __html: html }} />;
}

export function MdImage({ src, alt, title }) {
  return (
    <img
      src={src}
      alt={alt || ""}
      title={title || undefined}
      loading="lazy"
      className="md-img"
      onError={(e) => {
        e.currentTarget.style.opacity = "0.3";
      }}
    />
  );
}

// A lesson repeats the same heading text constantly ("### The Problem",
// "### CS Lens" ...) across many Concept Units, so the visible text alone
// isn't a unique id. This used to be disambiguated with a shared counter
// that incremented on every h1-h4 render — but that counter mutated during
// render, inside components react-markdown mounts, which React 18
// StrictMode double-invokes in dev to catch exactly this kind of impurity:
// the counter advanced twice per heading, corrupting every id (even
// unique ones) and permanently desyncing it from the ToC's own single-pass
// computation (headings, below), so "On This Page" clicks silently found no
// matching element. A heading's source line number is unique with no
// counting at all — pure, StrictMode-proof, and computable identically by
// both this render-time id and the ToC's own text scan, PROVIDED it's
// translated back to a real document line via ChunkLineOffsetCtx (a document
// rendered as one single <ReactMarkdown> call needs no translation, hence
// the context's default of 0).
export function useHeadingId(node, children) {
  const offset = useContext(ChunkLineOffsetCtx);
  const base = headingId(extractText(children));
  const line = node?.position?.start?.line;
  return line != null ? `${base}-${offset + line - 1}` : base;
}

export const MD_COMPONENTS = {
  h1: ({ node, children }) => <h1 id={useHeadingId(node, children)}>{children}</h1>,
  h2: ({ node, children }) => <h2 id={useHeadingId(node, children)}>{children}</h2>,
  h3: ({ node, children }) => <h3 id={useHeadingId(node, children)}>{children}</h3>,
  h4: ({ node, children }) => <h4 id={useHeadingId(node, children)}>{children}</h4>,
  p({ node, children }) {
    if (paragraphContainsConceptEmbed(node)) {
      // See paragraphContainsConceptEmbed's own comment: this paragraph
      // will render a ConceptEmbed whose expanded content can include
      // real block-level elements, invalid inside a real <p>. A <div>
      // carries the identical `.md-body` paragraph margin (the
      // `.md-p-block` selector alongside `p` in getMdCss, below) without
      // that restriction.
      return <div className="md-p-block">{children}</div>;
    }
    return <p>{children}</p>;
  },
  pre({ node }) {
    // react-markdown re-renders `pre` in place at the same tree position when
    // the surrounding doc changes — with no key, React treats it as an update
    // to the SAME component instance rather than a new one. That's harmless
    // for plain elements, but MdCodeBlock's Monaco editor uses an uncontrolled
    // `defaultValue`, which @monaco-editor/react only applies on first mount;
    // reusing the instance across a file change left it showing the
    // previous file's code. Keying by (activeFile + this block's own
    // position) forces a real remount whenever the doc changes, so
    // `defaultValue` gets picked up fresh — the position half keeps the key
    // unique across sibling blocks within the SAME file, so two adjacent
    // code fences don't collide onto a single shared key.
    const { activeFile } = useContext(DocsCtx);
    const blockKey = `${activeFile ?? ""}::${node?.position?.start?.offset ?? node?.position?.start?.line ?? ""}`;

    // Read directly from the hast node to avoid losing className through custom `code` processing
    const codeNode = node?.children?.[0];
    const classNames = codeNode?.properties?.className ?? [];
    const langClass = (
      Array.isArray(classNames) ? classNames : [String(classNames)]
    ).find((c) => /^language-/.test(String(c)));
    const match = /language-(diff[-_][\w+#]+|\w+)/.exec(langClass || "");
    const rawCode = (codeNode?.children ?? [])
      .filter((n) => n.type === "text")
      .map((n) => n.value)
      .join("");
    const code = rawCode.replace(/\n$/, "");
    if (match) {
      const lang = match[1];
      if (MATH_FENCE_LANGS.has(lang))
        return <MdMathBlock key={blockKey} code={code} />;
      return <MdCodeBlock key={blockKey} language={lang} code={code} />;
    }
    // Unlanguaged fenced block — boxed plain text, see MdPlainWell above.
    return <MdPlainWell key={blockKey} code={code} />;
  },
  code({ children }) {
    // Only inline code reaches here; block code is handled entirely by `pre` via node prop
    return <MdInlineCode>{children}</MdInlineCode>;
  },
  li({ node, children }) {
    // Glossary-style bullets ("- **Term** — definition...") are one of this
    // corpus's most common list shapes (11k+ occurrences across every
    // curriculum), but list items with a leading bold run are NOT all
    // glossary terms — "- **Files affected:** ..." and plain mid-sentence
    // emphasis also start with `<strong>`. Matching on the hast node's
    // exact shape (strong, then a text node starting with " — ") targets
    // only the glossary convention itself, so every other list — in every
    // lesson, with no markdown edits — is untouched.
    //
    // A term that's *reappearing* from an earlier lesson carries a short
    // parenthetical first — "**static** (reappearing, Lesson 0) — a
    // member...", 309 of these across the corpus — which pushes the real
    // em dash a few children later instead of starting kids[1] directly,
    // and past instances have shown the annotation itself can contain
    // inline code ("(`{...}` syntax) — ..."). Gating the broadened scan on
    // kids[1] starting with "(" keeps this from also matching an unrelated
    // "**Label:** value — aside" bullet, since those start with a space or
    // inline code, never an opening paren, right after the bold run.
    const kids = node?.children ?? [];
    const isBoldLed =
      kids[0]?.type === "element" && kids[0].tagName === "strong";
    const second = kids[1];
    const simpleDash =
      isBoldLed && second?.type === "text" && /^\s*—\s+/.test(second.value ?? "");
    const hasAnnotation =
      isBoldLed && second?.type === "text" && /^\s*\(/.test(second.value ?? "");

    if (simpleDash || hasAnnotation) {
      let dashKidIdx = -1;
      let dashCharIdx = -1;
      for (let i = 1; i < kids.length; i++) {
        const k = kids[i];
        if (k.type === "text" && k.value.includes("—")) {
          dashKidIdx = i;
          dashCharIdx = k.value.indexOf("—");
          break;
        }
      }
      if (dashKidIdx !== -1) {
        const term = children[0];
        const annotation = children.slice(1, dashKidIdx);
        const dashText = children[dashKidIdx];
        const beforeDash = dashText.slice(0, dashCharIdx).replace(/\s+$/, "");
        const afterDash = dashText.slice(dashCharIdx + 1).replace(/^\s+/, "");
        const rest = children.slice(dashKidIdx + 1);
        return (
          <li>
            <strong>
              {term.props.children}
              {annotation}
              {beforeDash}
            </strong>
            <br />
            {afterDash}
            {rest}
          </li>
        );
      }
    }
    return <li>{children}</li>;
  },
  a({ href, children }) {
    return <MdLink href={href}>{children}</MdLink>;
  },
  img({ src, alt, title }) {
    return <MdImage src={src} alt={alt} title={title} />;
  },
};

export function PrismCodeBlock({ lang, code }) {
  const isDark = useIsDark();
  const grammar = Prism.languages[PRISM_LANG_ALIAS[lang] || lang];
  const highlighted = grammar
    ? Prism.highlight(code, grammar, PRISM_LANG_ALIAS[lang] || lang)
    : null;

  return (
    <>
      {/* Inject the appropriate Prism theme — light or dark */}
      <style>{isDark
        ? `/* prism-okaidia */
.token.comment,.token.prolog,.token.doctype,.token.cdata{color:#8b949e}
.token.punctuation{color:#c9d1d9}
.token.namespace{opacity:.7}
.token.property,.token.tag,.token.constant,.token.symbol,.token.deleted{color:#f97583}
.token.boolean,.token.number{color:#79b8ff}
.token.selector,.token.attr-name,.token.string,.token.char,.token.builtin,.token.inserted{color:#9ecbff}
.token.operator,.token.entity,.token.url,.language-css .token.string,.style .token.string{color:#79b8ff}
.token.atrule,.token.attr-value,.token.keyword{color:#b392f0}
.token.function,.token.class-name{color:#b392f0}
.token.regex,.token.important,.token.variable{color:#ffab70}
.token.important,.token.bold{font-weight:700}
.token.italic{font-style:italic}
pre[class*="language-"]{background:#161b22;color:#c9d1d9;border:1px solid #30363d}`
        : `/* prism-default (github-like) */
.token.comment,.token.prolog,.token.doctype,.token.cdata{color:#6a737d}
.token.punctuation{color:#24292e}
.token.namespace{opacity:.7}
.token.property,.token.tag,.token.constant,.token.symbol,.token.deleted{color:#d73a49}
.token.boolean,.token.number{color:#005cc5}
.token.selector,.token.attr-name,.token.string,.token.char,.token.builtin,.token.inserted{color:#032f62}
.token.operator,.token.entity,.token.url,.language-css .token.string,.style .token.string{color:#005cc5}
.token.atrule,.token.attr-value,.token.keyword{color:#d73a49}
.token.function,.token.class-name{color:#6f42c1}
.token.regex,.token.important,.token.variable{color:#e36209}
.token.important,.token.bold{font-weight:700}
.token.italic{font-style:italic}
pre[class*="language-"]{background:#f6f8fa;color:#24292e;border:1px solid #e1e4e8}`
      }</style>
      {/* ```diff: whole-line green/red, matching the Monaco blocks */}
      <style>{`.token.inserted-sign,.token.deleted-sign,.token.coord{display:inline-block;width:100%}
.token.inserted-sign{background:rgba(46,160,67,.18);color:#3fb950}
.token.deleted-sign{background:rgba(248,81,73,.18);color:#f85149}
.token.coord{background:rgba(56,139,253,.12);color:#58a6ff}`}</style>
      {highlighted ? (
        <pre className={lang ? `language-${lang}` : undefined}>
          <code
            className={lang ? `language-${lang}` : undefined}
            dangerouslySetInnerHTML={{ __html: highlighted }}
          />
        </pre>
      ) : (
        <pre>
          <code>{code}</code>
        </pre>
      )}
    </>
  );
}

export const BASIC_MD_COMPONENTS = {
  h1: ({ node, children }) => <h1 id={useHeadingId(node, children)}>{children}</h1>,
  h2: ({ node, children }) => <h2 id={useHeadingId(node, children)}>{children}</h2>,
  h3: ({ node, children }) => <h3 id={useHeadingId(node, children)}>{children}</h3>,
  h4: ({ node, children }) => <h4 id={useHeadingId(node, children)}>{children}</h4>,
  pre({ node }) {
    const codeNode = node?.children?.[0];
    const className = codeNode?.properties?.className?.[0] || '';
    const lang = className.replace('language-', '') || '';
    const code = codeNode?.children?.[0]?.value ?? '';
    return <PrismCodeBlock lang={lang} code={code.replace(/\n$/, '')} />;
  },
};
