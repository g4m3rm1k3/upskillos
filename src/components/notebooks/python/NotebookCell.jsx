// One Python notebook cell: its prose, editor, buttons and output. Memoised,
// so typing in one cell does not redraw the others.
import React, { useState, useEffect, useRef, useMemo } from "react";
import Editor from "@monaco-editor/react";
import { parseProse } from "../../math/parseProse.jsx";
import { proseItems } from "../../../tools/notebook-lab/lessonFormat.js";
import { setupOpenCalcMonaco, applyPythonIndentRules } from "../../../utils/monacoThemes.js";
import { withAlpha } from "../../../hooks/useThemeColors";
import { ranWithoutError, difficultyStyle } from "./notebookText";
import { ExpectedOutput, CellOutput } from "./CellOutput.jsx";
import { ReferenceCodeBlock, ProseTable, ProseCodeBlock, EmbeddedOpenMat, MathBox, NB_PROSE_CSS } from "./NotebookProse.jsx";

const CellComponent = React.memo(
  ({
    cell,
    C,
    monacoTheme,
    onRun,
    onClear,
    onRemove,
    onUpdate,
    isExecuting,
    isOnlyCell,
    typingHelp,
    registerEditor,
    focusAfter,
  }) => {
    const [copied, setCopied] = useState(false);
    const [hintOpen, setHintOpen] = useState(false);
    const [contentHeight, setContentHeight] = useState(null);
    // Shift+Enter is wired up once, when the editor mounts, but must run the cell with the
    // notebook as it is now (Python loaded, the code just typed), so it calls through a ref.
    const runRef = useRef((code) => onRun(cell.id, code));
    runRef.current = (code) => onRun(cell.id, code);
    useEffect(() => () => registerEditor(cell.id, null), [cell.id, registerEditor]);
    const editorOptions = useMemo(() => ({
      minimap: { enabled: false },
      scrollBeyondLastLine: false,
      fontSize: 13,
      lineNumbers: "on",
      padding: { top: 10, bottom: 10 },
      automaticLayout: true,
      // Enter must always insert a newline, never silently accept a
      // suggestion — confirmed live: typing a fresh multi-line
      // function (typeIt cells) hit the word-based suggestion widget
      // mid-line, and it ate an Enter meant as a newline, dropping a
      // line without any visible error. Tab still accepts suggestions.
      acceptSuggestionOnEnter: "off",
      // "Autocomplete" in the toolbar, off by default: a learner typing code out wants exactly
      // the keys they press. Off means no suggestion list, no parameter hints and no
      // automatically added closing brackets or quotes. Both states are spelled out:
      // Monaco's updateOptions merges, so a key left out keeps its previous value.
      quickSuggestions: typingHelp,
      suggestOnTriggerCharacters: typingHelp,
      wordBasedSuggestions: typingHelp ? "matchingDocuments" : "off",
      parameterHints: { enabled: typingHelp },
      acceptSuggestionOnCommitCharacter: typingHelp,
      snippetSuggestions: typingHelp ? "inline" : "none",
      autoClosingBrackets: typingHelp ? "languageDefined" : "never",
      autoClosingQuotes: typingHelp ? "languageDefined" : "never",
      autoSurround: typingHelp ? "languageDefined" : "never",
      scrollbar: {
        vertical: "hidden",
        alwaysConsumeMouseWheel: false,
      },
    }), [typingHelp]);

    const isChallenge = !!cell.challengeType;
    // Ran without an error: drawn green, so after Run all the first cell that isn't green is
    // where the learner left off.
    const ranOk = ranWithoutError(cell);
    const isFillIn = cell.challengeType === "fill-in";
    const dc = difficultyStyle(cell.difficulty, C);

    const handleCopy = () => {
      navigator.clipboard.writeText(cell.starterBlock || "").then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      });
    };

    // The editor is as tall as its code, with no cap, so a cell never scrolls inside itself (its
    // vertical scrollbar is hidden). Until Monaco reports its real content height, which counts
    // wrapped lines too, an estimate from the line count stands in.
    const lineCount = (cell.code || "").split("\n").length;
    const editorHeight = `${Math.max(80, contentHeight ?? lineCount * 19 + 20)}px`;

    return (
      <div
        style={{
          background: `${withAlpha(C.surface, "dd")}`,
          border: `1.5px solid ${cell.status === "error" ? C.redBd : cell.status === "running" ? C.tealBd : ranOk ? C.greenBd : isChallenge ? C.purpleBd : withAlpha(C.blueBd, "55")}`,
          borderRadius: 12,
          overflow: "hidden",
          transition: "border-color .2s, box-shadow .2s",
          boxShadow:
            cell.status === "error"
              ? `0 6px 28px ${withAlpha(C.redBd, "33")}, 0 2px 8px ${withAlpha(C.redBd, "18")}`
              : cell.status === "running"
                ? `0 6px 28px ${withAlpha(C.tealBd, "33")}, 0 2px 8px ${withAlpha(C.tealBd, "18")}`
                : ranOk
                  ? `0 6px 24px ${withAlpha(C.greenBd, "28")}, 0 2px 6px #0003`
                  : isChallenge
                  ? `0 6px 28px ${withAlpha(C.purpleBd, "28")}, 0 2px 8px ${withAlpha(C.purpleBd, "14")}, 0 1px 3px #0004`
                  : `0 6px 24px ${withAlpha(C.blueBd, "18")}, 0 2px 6px #0003`,
        }}
      >
        {/* ── Challenge header ────────────────────────────────────────────── */}
        {isChallenge && (
          <div
            style={{
              padding: "12px 16px",
              background: `linear-gradient(135deg, ${C.purpleBg} 0%, ${C.blueBg} 100%)`,
              borderBottom: `1px solid ${C.purpleBd}`,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                marginBottom: cell.prompt ? 8 : 0,
              }}
            >
              {/* Number badge */}
              {cell.challengeNumber != null && (
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: 24,
                    height: 24,
                    borderRadius: "50%",
                    background: C.purple,
                    color: "var(--app-on-accent)",
                    fontSize: 11,
                    fontWeight: 700,
                    flexShrink: 0,
                  }}
                >
                  {cell.challengeNumber}
                </span>
              )}
              <span
                style={{
                  fontSize: 13,
                  fontWeight: 600,
                  color: C.text,
                  flex: 1,
                }}
              >
                {cell.challengeTitle || "Challenge"}
              </span>
              {/* Type badge */}
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  letterSpacing: "0.06em",
                  textTransform: "uppercase",
                  padding: "2px 7px",
                  borderRadius: 5,
                  background: isFillIn ? C.blueBg : C.tealBg,
                  border: `1px solid ${isFillIn ? C.blueBd : C.tealBd}`,
                  color: isFillIn ? C.blue : C.teal,
                }}
              >
                {isFillIn ? "Fill In" : "Write"}
              </span>
              {/* Difficulty badge */}
              {cell.difficulty && (
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 600,
                    padding: "2px 7px",
                    borderRadius: 5,
                    background: dc.bg,
                    border: `1px solid ${dc.border}`,
                    color: dc.text,
                  }}
                >
                  {cell.difficulty}
                </span>
              )}
            </div>
            {/* Prompt */}
            {cell.prompt && (
              <p
                style={{
                  margin: 0,
                  fontSize: 14,
                  color: C.muted,
                  lineHeight: 1.7,
                }}
              >
                {cell.prompt}
              </p>
            )}
          </div>
        )}

        {/* ── Demo prose / instructions box ── */}
        {(cell.prose ||
          cell.instructions ||
          (!isChallenge && cell.cellTitle)) && (
          <div style={{ borderBottom: `1px solid ${C.border}` }}>
            {/* Title bar (only for non-challenges, challenges have their own header) */}
            {!isChallenge && cell.cellTitle && (
              <div
                style={{
                  padding: "7px 16px",
                  fontSize: 11,
                  fontWeight: 700,
                  letterSpacing: "0.07em",
                  textTransform: "uppercase",
                  color: C.blue,
                  background: `linear-gradient(90deg, ${C.blueBg} 0%, ${C.surface2} 60%, ${C.surface} 100%)`,
                  borderBottom: `1px solid ${withAlpha(C.blueBd, "44")}`,
                  borderLeft: `3px solid ${C.blue}`,
                }}
              >
                {cell.cellTitle}
              </div>
            )}
            {/* Prose */}
            {cell.prose && (
              <div
                style={{
                  padding:
                    !isChallenge && cell.cellTitle
                      ? "8px 22px 16px"
                      : "16px 22px 16px",
                  maxWidth: 860,
                  "--nb-accent": C.blue,
                  "--nb-strong": C.text,
                  "--nb-code": C.purple,
                  "--nb-code-bg": C.purpleBg,
                }}
                className="nb-prose"
              >
                <style>{NB_PROSE_CSS}</style>
                {(Array.isArray(cell.prose) ? cell.prose : proseItems((cell.prose || '').split('\n'))).map(
                  (p, i, all) => {
                    // ::: math box — the concept's mathematics before its code
                    if (typeof p === "string" && p.startsWith("::: math")) {
                      return <MathBox key={i} text={p} C={C} first={i === 0} />;
                    }
                    // ### (and deeper) header: a smaller heading inside a section
                    if (typeof p === "string" && /^#{3,6}\s/.test(p)) {
                      return (
                        <h4 key={i} style={{ margin: i === 0 ? "2px 0 8px" : "22px 0 8px", fontSize: 16, fontWeight: 650, color: C.text, lineHeight: 1.4 }}>
                          {parseProse(p.replace(/^#+\s+/, ""))}
                        </h4>
                      );
                    }
                    // | table | rows |
                    if (typeof p === "string" && p.startsWith("|")) {
                      return <ProseTable key={i} text={p} C={C} first={i === 0} />;
                    }
                    // # and ## header line (a notebook's "# Part A" is a section too)
                    if (typeof p === "string" && /^#{1,2}\s/.test(p)) {
                      p = "## " + p.replace(/^#+\s+/, "");
                      return (
                        (() => {
                          const learned = /^what you learned/i.test(p.slice(3));
                          const fg = learned ? C.green : C.blue;
                          const bg = learned ? C.greenBg : C.blueBg;
                          return (
                            <h3
                              key={i}
                              style={{
                                margin: i === 0 ? "2px 0 12px" : "30px 0 12px",
                                fontSize: 19,
                                fontWeight: 650,
                                color: fg,
                                lineHeight: 1.35,
                                padding: "8px 14px",
                                borderRadius: 8,
                                borderLeft: `4px solid ${fg}`,
                                background: `linear-gradient(90deg, ${bg} 0%, transparent 85%)`,
                              }}
                            >
                              {p.slice(3)}
                            </h3>
                          );
                        })()
                      );
                    }
                    // ``` fenced code block
                    if (
                      typeof p === "string" &&
                      p.trimStart().startsWith("```")
                    ) {
                      const lines = p.split("\n");
                      // strip opening fence (```lang) and closing fence (```)
                      const inner = lines
                        .slice(
                          1,
                          lines[lines.length - 1].trimStart().startsWith("```")
                            ? -1
                            : undefined,
                        )
                        .join("\n");
                      const lang =
                        lines[0].replace(/^```/, "").trim() || "bash";
                      return <ProseCodeBlock key={i} index={i} lang={lang} code={inner} C={C} />;
                    }
                    // - Bullet list: string with lines starting with "- "
                    if (
                      typeof p === "string" &&
                      p.trimStart().startsWith("- ")
                    ) {
                      const items = p
                        .split("\n")
                        .filter((l) => l.trim().startsWith("- "));
                      const covers = i > 0 && typeof all[i - 1] === "string" && /lesson covers:?$/i.test(all[i - 1].trim());
                      return (
                        <ul
                          key={i}
                          style={{
                            margin: i === 0 ? 0 : covers ? "8px 0 0" : "12px 0 0",
                            ...(covers ? { padding: "12px 16px 12px 36px", borderRadius: 10, background: C.tealBg, border: `1px solid ${withAlpha(C.tealBd, "55")}` } : {}),
                            paddingLeft: covers ? 36 : 24,
                            fontSize: 15,
                            color: C.text,
                            lineHeight: 1.7,
                            listStyleType: "disc",
                          }}
                        >
                          {items.map((item, j) => (
                            <li
                              key={j}
                              style={{
                                marginBottom: j < items.length - 1 ? 7 : 0,
                                paddingLeft: 2,
                              }}
                            >
                              {parseProse(item.replace(/^[\s]*-\s*/, ""))}
                            </li>
                          ))}
                        </ul>
                      );
                    }
                    // 1. Numbered list: every line starts with "N. "
                    if (
                      typeof p === "string" &&
                      p.split("\n").every((l) => /^\s*\d+\.\s/.test(l))
                    ) {
                      const items = p.split("\n");
                      return (
                        <ol
                          key={i}
                          start={parseInt(items[0], 10)}
                          style={{
                            margin: i === 0 ? 0 : "12px 0 0",
                            paddingLeft: 26,
                            fontSize: 15,
                            color: C.text,
                            lineHeight: 1.7,
                            listStyleType: "decimal",
                          }}
                        >
                          {items.map((item, j) => (
                            <li key={j} style={{ marginBottom: j < items.length - 1 ? 7 : 0, paddingLeft: 2 }}>
                              {parseProse(item.replace(/^\s*\d+\.\s*/, ""))}
                            </li>
                          ))}
                        </ol>
                      );
                    }
                    // "This lesson covers:" label
                    if (typeof p === "string" && /^this lesson covers:?$/i.test(p.trim())) {
                      return (
                        <p key={i} style={{ margin: "18px 0 0", fontSize: 13, fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", color: C.teal }}>
                          {p.replace(/:$/, "")}
                        </p>
                      );
                    }
                    // "Predict before running: ..." becomes its own callout
                    if (typeof p === "string" && p.includes("Predict before running:")) {
                      const at = p.indexOf("Predict before running:");
                      const before = p.slice(0, at).trim();
                      const rest = p.slice(at + "Predict before running:".length).trim();
                      const question = rest.charAt(0).toUpperCase() + rest.slice(1);
                      return (
                        <div key={i}>
                          {before && (
                            <p style={{ margin: i === 0 ? 0 : "14px 0 0", fontSize: 15, color: C.text, lineHeight: 1.75 }}>
                              {parseProse(before)}
                            </p>
                          )}
                          <div
                            style={{
                              margin: "14px 0 0",
                              padding: "10px 14px",
                              borderRadius: 8,
                              background: C.amberBg,
                              borderLeft: `4px solid ${C.amber}`,
                              fontSize: 15,
                              lineHeight: 1.7,
                              color: C.text,
                            }}
                          >
                            <span style={{ display: "block", marginBottom: 2, fontSize: 11, fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase", color: C.amber }}>
                              Predict before running
                            </span>
                            {parseProse(question)}
                          </div>
                        </div>
                      );
                    }
                    // Default: paragraph
                    return (
                      <p
                        key={i}
                        style={{
                          margin: i === 0 ? 0 : "14px 0 0",
                          fontSize: 15,
                          color: C.text,
                          lineHeight: 1.75,
                        }}
                      >
                        {parseProse(p)}
                      </p>
                    );
                  },
                )}
              </div>
            )}
            {/* Instructions highlight (amber) */}
            {cell.instructions && (
              <div
                style={{
                  margin: "0 22px 14px",
                  padding: "10px 14px",
                  borderRadius: 8,
                  background: C.amberBg,
                  border: `1px solid ${C.amberBd}`,
                  fontSize: 14,
                  color: C.amber,
                  lineHeight: 1.75,
                }}
                className="notebook-instructions"
              >
                {parseProse(cell.instructions)}
              </div>
            )}
          </div>
        )}

        {/* ── typeIt: read-only reference code, editor starts empty ──────── */}
        {cell.typeIt && cell.solution && (
          <ReferenceCodeBlock code={cell.solution} C={C} />
        )}

        {/* ── Fill-in: copyable starter block ─────────────────────────────── */}
        {isFillIn && cell.starterBlock && (
          <div
            style={{
              padding: "10px 16px",
              background: C.blueBg,
              borderBottom: `0.5px solid ${C.blueBd}`,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 6,
              }}
            >
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                  color: C.blue,
                }}
              >
                Starter — copy &amp; paste into the cell, then fill in the ___
              </span>
              <button
                onClick={handleCopy}
                style={{
                  fontSize: 11,
                  padding: "2px 10px",
                  borderRadius: 6,
                  cursor: "pointer",
                  border: `1px solid ${C.blueBd}`,
                  background: copied ? C.blue : "transparent",
                  color: copied ? "var(--app-on-accent)" : C.blue,
                  transition: "all 0.2s",
                }}
              >
                {copied ? "✓ Copied" : "Copy"}
              </button>
            </div>
            <pre
              style={{
                margin: 0,
                fontFamily: "monospace",
                fontSize: 12.5,
                color: C.blue,
                lineHeight: 1.6,
                whiteSpace: "pre-wrap",
                wordBreak: "break-all",
              }}
            >
              {cell.starterBlock}
            </pre>
          </div>
        )}

        {/* An OpenMAT cell is shown as an embedded OpenMAT (MATLAB-style) notebook. */}
        {cell.lang === "openmat" && !cell.proseOnly && (
          <div style={{ padding: "4px 16px 16px" }}>
            <EmbeddedOpenMat code={cell.code} C={C} />
          </div>
        )}

        {/* A prose-only cell is lesson text: no editor, run button or output. */}
        {!cell.proseOnly && cell.lang !== "openmat" && (<>
        {/* ── Cell header (In [n] label + buttons) ────────────────────────── */}
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 4,
            padding: "5px 10px",
            background: C.surface2,
            borderBottom: `0.5px solid ${C.border}`,
          }}
        >
          <span
            style={{ fontFamily: "monospace", fontSize: 11, color: C.hint }}
          >
            {cell.status === "running" ? (
              <span>
                In [<span style={{ color: C.teal }}>*</span>]
              </span>
            ) : (
              <span>In [{cell.executionCount ?? " "}]</span>
            )}
          </span>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
            <button
              onClick={() => onRun(cell.id)}
              disabled={isExecuting}
              style={{
                fontSize: 11,
                padding: "3px 10px",
                borderRadius: 6,
                cursor: isExecuting ? "default" : "pointer",
                border: "none",
                background: C.teal,
                color: "var(--app-on-accent)",
                opacity: isExecuting ? 0.5 : 1,
              }}
            >
              {cell.status === "running" ? "..." : "▶ Run"}
            </button>
            <button
              onClick={() => onClear(cell.id)}
              style={{
                fontSize: 11,
                padding: "3px 8px",
                borderRadius: 6,
                cursor: "pointer",
                border: `0.5px solid ${C.border}`,
                background: "transparent",
                color: C.hint,
              }}
            >
              Clear
            </button>
            <button
              onClick={() => onRemove(cell.id)}
              disabled={isOnlyCell}
              style={{
                fontSize: 11,
                padding: "3px 8px",
                borderRadius: 6,
                cursor: isOnlyCell ? "default" : "pointer",
                border: `0.5px solid ${C.border}`,
                background: "transparent",
                color: C.hint,
                opacity: isOnlyCell ? 0.3 : 1,
              }}
            >
              ✕
            </button>
          </div>
        </div>

        {/* Monaco Editor */}
        <Editor
          height={editorHeight}
          beforeMount={setupOpenCalcMonaco}
          defaultLanguage="python"
          theme={monacoTheme || (C.dark ? "open-calc-dark" : "open-calc-light")}
          // The editor owns its text: defaultValue, not value. With value={cell.code}, a
          // re-render that lands a keystroke behind makes @monaco-editor/react replace the
          // whole text with the older copy, which drops the letters typed since and moves
          // the cursor to the end ("print" became "prit"; measured in a 17-cell lesson
          // typing 10 ms per key). Nothing else changes a mounted cell's code: resetting or
          // opening another lesson remounts the notebook.
          defaultValue={cell.code}
          onChange={(val) => onUpdate(cell.id, val || "")}
          options={editorOptions}
          onMount={(editor, monacoInstance) => {
            registerEditor(cell.id, editor);
            setContentHeight(editor.getContentHeight());
            editor.onDidContentSizeChange((e) => {
              if (e.contentHeightChanged) setContentHeight(e.contentHeight);
            });
            // Shift+Enter runs this cell. Not editor.addCommand: Monaco keeps those in one
            // registry for every editor on the page, so the last cell mounted would win; and
            // its handler would keep the onRun from mount time, from before Python loaded.
            editor.onKeyDown((e) => {
              if (e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey && e.keyCode === monacoInstance.KeyCode.Enter) {
                e.preventDefault();
                e.stopPropagation();
                // The code straight from the editor: the notebook's copy of it can still be a
                // keystroke or two behind when Shift+Enter follows the typing at once.
                const code = editor.getValue();
                onUpdate(cell.id, code);
                const run = runRef.current(code);
                // As in Jupyter: run, then carry on typing in the next cell. It's scrolled to the
                // bottom of the screen, so the output just made stays in view above it; again once
                // the run finishes, because that output pushes the next cell down.
                const next = focusAfter(cell.id);
                const reveal = () => {
                  const node = next?.getDomNode();
                  if (!node) return;
                  node.style.scrollMarginBottom = "24px";
                  node.scrollIntoView({ block: "end" });
                };
                reveal();
                Promise.resolve(run).finally(() => requestAnimationFrame(reveal));
              }
            });
            // Re-apply after mount — see applyPythonIndentRules's comment for
            // why the beforeMount attempt alone loses a race with Monaco's
            // own lazily-loaded Python config.
            applyPythonIndentRules(monacoInstance);
          }}
        />

        {/* Output */}
        <CellOutput cell={cell} C={C} />
        <ExpectedOutput cell={cell} C={C} />

        {/* Hint toggle (challenge cells only) */}
        {isChallenge && cell.hint && (
          <div style={{ borderTop: `0.5px solid ${C.border}` }}>
            <button
              onClick={() => setHintOpen((h) => !h)}
              style={{
                width: "100%",
                padding: "8px 16px",
                background: "transparent",
                border: "none",
                cursor: "pointer",
                textAlign: "left",
                fontSize: 12,
                color: C.amber,
                display: "flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <span>{hintOpen ? "▾" : "▸"}</span>
              {hintOpen ? "Hide hint" : "Show hint"}
            </button>
            {hintOpen && (
              <div
                style={{
                  padding: "8px 16px 12px",
                  background: C.amberBg,
                  borderTop: `0.5px solid ${C.amberBd}`,
                  fontSize: 13,
                  color: C.amber,
                  lineHeight: 1.6,
                }}
              >
                {parseProse(cell.hint)}
              </div>
            )}
          </div>
        )}
        </>)}
      </div>
    );
  },
);

export default CellComponent;
