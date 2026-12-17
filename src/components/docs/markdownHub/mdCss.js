// The CSS for rendered docs, built from the current theme's colours.

export function getMdCss(md, basicWebpage = false) {
  if (basicWebpage) {
    return `
.md-body { line-height: 1.75; font-size: 15px; color: ${md.text}; }
.md-body h1 { font-size: 2em; font-weight: 700; margin: 0.67em 0; border-bottom: 1px solid ${md.hr}; padding-bottom: 0.3em; }
.md-body h2 { font-size: 1.5em; font-weight: 700; margin: 1em 0 0.5em; border-bottom: 1px solid ${md.hr}; padding-bottom: 0.2em; }
.md-body h3 { font-size: 1.25em; font-weight: 600; margin: 1em 0 0.4em; }
.md-body h4 { font-size: 1em; font-weight: 600; margin: 1em 0 0.3em; }
.md-body h5 { font-size: 0.875em; font-weight: 600; margin: 1em 0 0.3em; }
.md-body h6 { font-size: 0.85em; font-weight: 600; margin: 1em 0 0.3em; color: ${md.quoteText}; }
.md-body p { margin: 0 0 1em; }
.md-body strong, .md-body b { font-weight: 700; }
.md-body em, .md-body i { font-style: italic; }
.md-body a { color: ${md.a}; text-decoration: underline; }
.md-body a:hover { text-decoration: none; }
.md-body code { background: ${md.codeBg}; border-radius: 3px; padding: 2px 5px; font-size: 0.875em; font-family: 'Consolas', 'Courier New', monospace; }
.md-body pre { background: ${md.preBg}; border: 1px solid ${md.preBorder}; border-radius: 4px; padding: 14px 18px; overflow-x: auto; margin: 0 0 1.2em; }
.md-body pre code { background: none; border: none; padding: 0; font-size: 0.875em; font-family: 'Consolas', 'Courier New', monospace; }
.md-body blockquote { border-left: 4px solid ${md.quoteBorder}; margin: 0 0 1em 0; padding: 6px 16px; color: ${md.quoteText}; }
.md-body ul { margin: 0 0 1em 1.5em; list-style: disc; }
.md-body ol { margin: 0 0 1em 1.5em; list-style: decimal; }
.md-body li { margin-bottom: 0.25em; }
.md-body ul ul { list-style: circle; margin-bottom: 0; }
.md-body ul ul ul { list-style: square; }
.md-body table { border-collapse: collapse; width: 100%; margin: 0 0 1.2em; font-size: 0.9em; }
.md-body th { background: ${md.thBg}; border: 1px solid ${md.tdBorder}; padding: 8px 12px; text-align: left; font-weight: 600; }
.md-body td { border: 1px solid ${md.tdBorder}; padding: 7px 12px; }
.md-body tr:nth-child(even) td { background: ${md.trEven}; }
.md-body hr { border: none; border-top: 1px solid ${md.hr}; margin: 1.5em 0; }
.md-body img { max-width: 100%; }
.md-code-monaco { overflow: hidden; }
`;
  }
  return `
.md-body { line-height: 1.75; font-size: 15px; color: ${md.text}; --card-glow: 0 4px 20px -5px color-mix(in srgb, ${md.strong} 30%, transparent), inset 0 0 0 1px color-mix(in srgb, ${md.strong} 15%, transparent); }
.md-body h1 { font-size: 2em; font-weight: 700; margin: 0 0 0.5em; color: ${md.h1}; border-bottom: 1px solid ${md.hr}; padding-bottom: 0.3em; }
.md-body h2 { font-size: 1.4em; font-weight: 700; margin: 1.8em 0 0.5em; color: ${md.h2}; border-bottom: 1px solid ${md.hr}; padding-bottom: 0.2em; }
.md-body h3 { font-size: 1.15em; font-weight: 600; margin: 1.4em 0 0.4em; color: ${md.h3}; }
.md-body h4 { font-size: 1em; font-weight: 600; margin: 1.2em 0 0.3em; color: ${md.h4}; }
.md-body p, .md-body .md-p-block { margin: 0 0 1em; }
.md-body strong, .md-body b { color: ${md.strong}; font-weight: 700; }
.md-body em, .md-body i { color: ${md.em}; }
.md-body li::marker { color: ${md.listMarker}; font-weight: 700; }
.md-body a { color: ${md.a}; text-decoration: underline; }
.md-body mark { background: color-mix(in srgb, ${md.strong} 45%, transparent); color: inherit; border-radius: 3px; padding: 0 2px; }
.md-body code { background: ${md.codeBg}; border: 1px solid ${md.tdBorder}; border-radius: 4px; padding: 2px 6px; font-size: 0.85em; font-family: 'JetBrains Mono', monospace; color: ${md.codeText}; }
.md-body pre { background: ${md.preBg}; border: 1px solid ${md.preBorder}; border-radius: 8px; padding: 16px 20px; overflow-x: auto; margin: 0 0 1.2em; }
.md-body pre code { background: none; border: none; padding: 0; color: ${md.text}; }
.md-body blockquote { border-left: 3px solid ${md.quoteBorder}; margin: 0 0 1em; padding: 8px 16px; background: ${md.quoteBg}; border-radius: 0 4px 4px 0; color: ${md.quoteText}; }
.md-body ul, .md-body ol { margin: 0 0 1em 1.4em; list-style-type: disc; }
.md-body li { margin-bottom: 0.3em; }
.md-body ul:has(> li > strong + br) { margin-left: 0; }
.md-body li:has(> strong + br) { list-style: none; border: 1px solid ${md.tdBorder}; border-radius: 10px; padding: 14px 18px; margin: 0 0 1em; box-shadow: var(--card-glow); }
.md-body li > strong:has(+ br) { display: inline-block; font-size: 1.08em; padding: 3px 10px; border-radius: 6px; background: color-mix(in srgb, ${md.strong} 16%, transparent); border: 1px solid color-mix(in srgb, ${md.strong} 35%, transparent); margin-bottom: 4px; }
.md-body p:has(> strong:only-child):has(> strong code):has(+ ul) { border: 1px solid ${md.tdBorder}; border-bottom: none; border-radius: 10px 10px 0 0; background: color-mix(in srgb, ${md.strong} 8%, ${md.codeBg}); padding: 10px 16px; margin: 1.6em 0 0; box-shadow: var(--card-glow); }
.md-body p:has(> strong:only-child):has(> strong code):has(+ ul) > strong > code { font-size: 1.05em; background: none; border: none; padding: 0; color: ${md.strong}; }
.md-body p:has(> strong:only-child):has(> strong code) + ul { border: 1px solid ${md.tdBorder}; border-top: none; border-radius: 0 0 10px 10px; margin: 0 0 1.4em; padding: 10px 18px 12px 36px; box-shadow: var(--card-glow); }
/* Same "object/method used" convention, written as one bullet with its
   What-it-is/Implementation/Its-use breakdown nested inside it instead of
   as a sibling list after a standalone paragraph — actually the more
   common of the two shapes across the corpus (1.2k+ vs ~200), so it gets
   the same card, just built from one <li> instead of a p+ul pair. */
.md-body ul:has(> li > strong code):has(> li > ul > li > em:first-child) { margin-left: 0; }
.md-body li:has(> strong code):has(> ul > li > em:first-child) { list-style: none; border: 1px solid ${md.tdBorder}; border-radius: 10px; padding: 14px 18px; margin: 0 0 1em; box-shadow: var(--card-glow); }
.md-body li:has(> strong code):has(> ul > li > em:first-child) > strong > code { font-size: 1.05em; background: none; border: none; padding: 0; color: ${md.strong}; }
.md-body li:has(> strong code):has(> ul > li > em:first-child) > ul { margin: 10px 0 0 1.2em; }
.md-body table { border-collapse: collapse; width: 100%; margin: 0 0 1.2em; font-size: 0.9em; }
.md-body th { background: ${md.thBg}; border: 1px solid ${md.tdBorder}; padding: 8px 12px; text-align: left; color: ${md.quoteText}; font-weight: 600; }
.md-body td { border: 1px solid ${md.tdBorder}; padding: 7px 12px; }
.md-body tr:nth-child(even) td { background: ${md.trEven}; }
.md-body hr { border: none; border-top: 1px solid ${md.hr}; margin: 1.5em 0; }
.md-body img { max-width: 100%; border-radius: 8px; border: 1px solid ${md.imgBorder}; }
.md-body .katex-display { overflow-x: auto; overflow-y: hidden; }
.md-body .katex-display pre { display: inline-block; text-align: left; background: none; border: none; margin: 0; padding: 0; font-size: 0.9em; color: ${md.text}; }
.md-code-block { margin: 0 0 1.2em; border-radius: 8px; border: 1px solid ${md.codeHeaderBorder}; box-shadow: 0 4px 20px -5px rgba(99,102,241,0.3), inset 0 0 0 1px rgba(99,102,241,0.15); transition: all 0.3s ease; }
.md-code-block:hover { box-shadow: 0 8px 30px -5px rgba(99,102,241,0.4), inset 0 0 0 1px rgba(99,102,241,0.25), 0 0 15px rgba(99,102,241,0.2); }
.md-code-header { border-top-left-radius: 8px; border-top-right-radius: 8px; background: linear-gradient(135deg, ${md.codeHeaderBg} 0%, rgba(99,102,241,0.15) 50%, rgba(14,165,233,0.1) 100%); padding: 10px 16px; display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid rgba(99,102,241,0.3); border-top: 1px solid rgba(99,102,241,0.4); position: relative; }
.md-code-lang { font-size: 12px; font-weight: 900; text-transform: uppercase; letter-spacing: 0.15em; background: linear-gradient(to right, #818cf8, #38bdf8); -webkit-background-clip: text; -webkit-text-fill-color: transparent; font-family: 'JetBrains Mono', monospace; text-shadow: 0 0 10px rgba(129,140,248,0.2); }
.md-code-actions { display: flex; gap: 8px; align-items: center; }
.md-code-btn { font-size: 11px; font-weight: 600; padding: 5px 12px; border-radius: 6px; border: 1px solid ${md.codeBtnBorder}; background: ${md.codeBtnBg}; color: ${md.codeBtnText}; cursor: pointer; transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1); display: flex; align-items: center; justify-content: center; gap: 6px; font-family: system-ui; box-shadow: 0 1px 2px rgba(0,0,0,0.1); }
.md-code-btn:hover { background: rgba(99,102,241,0.1); border-color: rgba(99,102,241,0.4); color: #818cf8; box-shadow: 0 2px 10px rgba(99,102,241,0.2); transform: translateY(-1px); }
.md-code-btn:active { transform: translateY(0); }
.md-code-btn.run { background: linear-gradient(135deg, #6366f1, #0ea5e9); color: white; border: none; box-shadow: 0 2px 10px rgba(99,102,241,0.4); }
.md-code-btn.run:hover { opacity: 0.9; box-shadow: 0 4px 15px rgba(99,102,241,0.6); color: white; }
.md-code-monaco { overflow: hidden; }
.md-code-monaco .monaco-editor .overflow-guard { border-radius: 0; }
.md-resize-handle { height: 6px; cursor: row-resize; background: ${md.resizeHandleBg}; display: flex; align-items: center; justify-content: center; transition: background 0.15s; border-radius: 0 0 8px 8px; }
.md-resize-handle:hover, .md-resize-handle.dragging { background: ${md.resizeHandleHover}; }
.md-resize-handle::after { content: ''; width: 28px; height: 2px; border-radius: 2px; background: ${md.quoteText}; }
.md-cell-output { border-top: 1px solid ${md.preBorder}; background: ${md.preBg}; border-radius: 0 0 8px 8px; }
.md-cell-output-header { display: flex; align-items: center; justify-content: space-between; padding: 3px 14px; }
.md-cell-output-header span { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: ${md.quoteText}; }
.md-cell-output-clear { background: none; border: none; cursor: pointer; font-size: 10px; color: ${md.quoteText}; padding: 0 2px; line-height: 1; }
.md-cell-output-clear:hover { color: #ef4444; }
.md-cell-output-pre { margin: 0; padding: 6px 14px 10px; font-size: 12px; font-family: 'JetBrains Mono', Consolas, monospace; white-space: pre-wrap; word-break: break-word; }
.md-cell-line { line-height: 1.55; }
.md-cell-line--output { color: ${md.text}; }
.md-cell-line--error { color: #dc2626; }
.md-cell-line--dim { color: ${md.quoteText}; font-style: italic; }
.md-cell-plot { display: block; max-width: 100%; height: auto; border-radius: 4px; margin: 6px 0; background: #fff; }
.md-splitter { width: 5px; cursor: col-resize; flex-shrink: 0; background: transparent; transition: background 0.15s; position: relative; z-index: 10; }
.md-splitter:hover, .md-splitter.dragging { background: ${md.resizeHandleHover}; }
.md-ref-badge { font-size: 8px; font-weight: 700; vertical-align: super; margin-left: 2px; padding: 1px 4px; border-radius: 3px; text-decoration: none; line-height: 1; white-space: nowrap; }
.md-ref-badge.mdn { background: #dbeafe; color: #1d4ed8; border: 1px solid #bfdbfe; }
.md-ref-badge.py { background: #fef3c7; color: #92400e; border: 1px solid #fde68a; }
.md-ref-badge:hover { opacity: 0.75; }
`;
}
