// A fenced code block in a doc: highlighted, copyable, editable and runnable
// in place, with "open with" for OpenMAT and CodeLens.

import { useState, useEffect, useCallback, useRef, useContext } from "react";
import Editor from "@monaco-editor/react";
import { setupOpenCalcMonaco } from "../../../utils/monacoThemes.js";
import { parseDiffLang, applyDiffDecorations } from "../../../utils/monacoDiff.js";
import { LANG_LABEL } from "../../markdown/codeDisplay.jsx";
import { Download, Settings } from "lucide-react";
import { RUNNABLE_LANGS, runJSInline, runTSInline, runPythonInline, runOpenMATInline, runShellInline, runSQLInline, runJSONInline, runLuaInline, runRubyInline, runCInline, runBrainfuckInline, runSchemeInline } from "../../../utils/inlineRunner.js";
import { useGlobalTheme } from "../../../context/ThemeContext.jsx";
import CodeSettingsModal, { getCodeFontFamily, getCodeFontSize } from "../../ui/CodeSettingsModal.jsx";
import { LANG_EXT, MONACO_LANG, CODELENS_LANG_MAP } from "./languages.js";
import { openInOpenMat, openInCodeLens } from "./openWith.js";
import { DocsCtx } from "./hubContext.js";

export function MdCodeBlock({ language, code }) {
  const { isDarkGlobal, themeStyles, codeTypography } = useGlobalTheme();
  const isDark = isDarkGlobal;

  const [settingsOpen, setSettingsOpen] = useState(false);
  const { monacoTheme, onRun, codeAlongOpen, onNavigate } = useContext(DocsCtx);
  const [copied, setCopied] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [editorHeight, setEditorHeight] = useState(() =>
    Math.min(Math.max(code.split("\n").length * 19 + 24, 72), 540),
  );
  const [output, setOutput] = useState(null); // null = never run
  const [running, setRunning] = useState(false);
  const editorRef = useRef(null); // holds live Monaco instance so we run edited code
  const outputRef = useRef(null); // scroll target when output appears
  const didScrollRef = useRef(false); // only scroll once per output session

  // Scroll into view once when output first appears; reset when output is cleared
  useEffect(() => {
    if (output !== null && !didScrollRef.current) {
      didScrollRef.current = true;
      outputRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });
    }
    if (output === null) didScrollRef.current = false;
  }, [output !== null]); // eslint-disable-line react-hooks/exhaustive-deps

  const { monacoLang, isDiff, baseLang } = parseDiffLang(language, MONACO_LANG);
  const displayLang = isDiff
    ? `diff${baseLang ? ` · ${LANG_LABEL[baseLang] || monacoLang}` : ""}`
    : LANG_LABEL[language] || monacoLang;
  const runnable = RUNNABLE_LANGS.has(language);

  const onResizeStart = useCallback(
    (e) => {
      e.preventDefault();
      const startY = e.clientY;
      const startH = editorHeight;
      setDragging(true);
      const onMove = (ev) =>
        setEditorHeight(Math.max(80, startH + ev.clientY - startY));
      const onUp = () => {
        setDragging(false);
        window.removeEventListener("mousemove", onMove);
        window.removeEventListener("mouseup", onUp);
      };
      window.addEventListener("mousemove", onMove);
      window.addEventListener("mouseup", onUp);
    },
    [editorHeight],
  );

  const handleCopy = useCallback(() => {
    navigator.clipboard
      .writeText(editorRef.current?.getValue() ?? code)
      .catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [code]);

  const handleDownload = useCallback(() => {
    const ext = LANG_EXT[language] || "txt";
    const blob = new Blob([editorRef.current?.getValue() ?? code], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `snippet.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  }, [code, language]);

  const handleRunInline = useCallback(async () => {
    const src = editorRef.current?.getValue() ?? code;
    setRunning(true);
    setOutput(null);
    try {
      const lang = language;

      const streamLines = [];
      const onLine = (item) => {
        streamLines.push(item);
        setOutput([...streamLines]);
      };

      if (lang === "python" || lang === "py") {
        const { error } = await runPythonInline(src, onLine);
        if (error) streamLines.push({ text: error, type: "error" });
        setOutput(
          streamLines.length
            ? [...streamLines]
            : [{ text: "(no output)", type: "dim" }],
        );
      } else if (lang === "typescript" || lang === "ts") {
        const { output: out, error } = await runTSInline(src);
        setOutput(
          error
            ? [{ text: error, type: "error" }]
            : [{ text: out, type: "output" }],
        );
      } else if (lang === "matlab" || lang === "openmat") {
        const { output: out, error } = runOpenMATInline(src);
        setOutput(
          error
            ? [{ text: error, type: "error" }]
            : [{ text: out, type: "output" }],
        );
      } else if (
        lang === "shell" ||
        lang === "bash" ||
        lang === "sh" ||
        lang === "zsh"
      ) {
        const { output: out, error } = runShellInline(src);
        setOutput(
          error
            ? [
                { text: out || "", type: "output" },
                { text: error, type: "error" },
              ].filter((l) => l.text)
            : [{ text: out, type: "output" }],
        );
      } else if (lang === "json") {
        const { output: out, error } = runJSONInline(src);
        setOutput(
          error
            ? [{ text: error, type: "error" }]
            : [{ text: out, type: "output" }],
        );
      } else if (lang === "sql" || lang === "sqlite") {
        await runSQLInline(src, onLine);
        if (!streamLines.some((l) => l.type !== "dim"))
          streamLines.push({ text: "(no output)", type: "dim" });
        setOutput([...streamLines]);
      } else if (lang === "lua") {
        await runLuaInline(src, onLine);
        if (!streamLines.some((l) => l.type === "output"))
          streamLines.push({ text: "(no output)", type: "dim" });
        setOutput([...streamLines]);
      } else if (lang === "ruby" || lang === "rb") {
        await runRubyInline(src, onLine);
        setOutput([...streamLines]);
      } else if (lang === "c" || lang === "cpp" || lang === "c++") {
        await runCInline(src, onLine);
        setOutput([...streamLines]);
      } else if (lang === "brainfuck" || lang === "bf") {
        const { output: out, error } = runBrainfuckInline(src);
        setOutput(
          error
            ? [{ text: error, type: "error" }]
            : [{ text: out, type: "output" }],
        );
      } else if (lang === "scheme" || lang === "scm") {
        runSchemeInline(src, onLine);
        setOutput(
          streamLines.length
            ? [...streamLines]
            : [{ text: "(no output)", type: "dim" }],
        );
      } else {
        // javascript / js (fallback)
        const { output: out, error } = await runJSInline(src);
        setOutput(
          error
            ? [
                { text: out || "", type: "output" },
                { text: error, type: "error" },
              ].filter((l) => l.text)
            : [{ text: out, type: "output" }],
        );
      }
    } catch (e) {
      setOutput([{ text: e.message, type: "error" }]);
    } finally {
      setRunning(false);
    }
  }, [code, language]);

  const handleSendToWorkspace = useCallback(() => {
    if (onRun) onRun(editorRef.current?.getValue() ?? code, monacoLang);
  }, [code, monacoLang, onRun]);

  const isOpenMat = language === "matlab" || language === "openmat";
  const isCodeLens = CODELENS_LANG_MAP[language] != null && !isOpenMat;

  const handleOpenInOpenMat = useCallback(() => {
    openInOpenMat(editorRef.current?.getValue() ?? code, `snippet.m`);
  }, [code]);

  const handleOpenInCodeLens = useCallback(() => {
    if (!onNavigate) return;
    openInCodeLens(editorRef.current?.getValue() ?? code, language, onNavigate);
  }, [code, language, onNavigate]);

  return (
    <div className="md-code-block">
      <div className="md-code-header">
        <span className="md-code-lang">{displayLang}</span>
        <div className="md-code-actions">
          {runnable && (
            <button
              onClick={handleRunInline}
              disabled={running}
              className="md-code-btn run"
              title="Run this code here"
            >
              {running ? "⏳" : "▶"} Run
            </button>
          )}
          {isOpenMat && (
            <button
              onClick={handleOpenInOpenMat}
              className="md-code-btn"
              title="Open in OpenMAT Studio"
              style={{
                color: "#c2410c",
                borderColor: "#fed7aa",
                background: "#fff7ed",
              }}
            >
              ↗ OpenMAT
            </button>
          )}
          {isCodeLens && onNavigate && (
            <button
              onClick={handleOpenInCodeLens}
              className="md-code-btn"
              title="Open in CodeLens visualizer"
              style={{
                color: "#4338ca",
                borderColor: "#c7d2fe",
                background: "#eef2ff",
              }}
            >
              ↗ CodeLens
            </button>
          )}
          {onRun && (
            <button
              onClick={handleSendToWorkspace}
              className="md-code-btn"
              title="Send to Code Along workspace"
            >
              {codeAlongOpen ? "→ Workspace" : "Code Along →"}
            </button>
          )}
          <div className="relative">
            <button
              onClick={() => setSettingsOpen(!settingsOpen)}
              className="md-code-btn"
              title="Code Settings"
            >
              <Settings className="w-3.5 h-3.5" />
            </button>
            <CodeSettingsModal
              isOpen={settingsOpen}
              onClose={() => setSettingsOpen(false)}
            />
          </div>
          <button
            onClick={handleDownload}
            className="md-code-btn"
            title="Download snippet"
          >
            <Download className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={handleCopy}
            className={`md-code-btn${copied ? " copied" : ""}`}
            title="Copy to clipboard"
          >
            {copied ? "✓ Copied" : "Copy"}
          </button>
        </div>
      </div>
      <div className="md-code-monaco">
        <Editor
          height={editorHeight}
          language={monacoLang}
          defaultValue={code}
          theme={monacoTheme || (isDark ? "open-calc-dark" : "open-calc-light")}
          beforeMount={setupOpenCalcMonaco}
          onMount={(editor, monaco) => {
            editorRef.current = editor;
            if (isDiff) applyDiffDecorations(editor, monaco, { colourText: !baseLang });
          }}
          options={{
            readOnly: !runnable,
            minimap: { enabled: false },
            scrollBeyondLastLine: false,
            lineNumbers: "on",
            lineDecorationsWidth: 4,
            lineNumbersMinChars: 3,
            folding: false,
            wordWrap: "off",
            fontSize: parseInt(getCodeFontSize(codeTypography.fontSize)),
            fontFamily: getCodeFontFamily(codeTypography.font),
            fontLigatures: codeTypography.ligatures,
            renderLineHighlight: runnable ? "line" : "none",
            overviewRulerLanes: 0,
            hideCursorInOverviewRuler: true,
            scrollbar: {
              vertical: "auto",
              horizontal: "auto",
              alwaysConsumeMouseWheel: false,
              verticalScrollbarSize: 6,
              horizontalScrollbarSize: 6,
            },
            padding: { top: 10, bottom: 10 },
            contextmenu: false,
            automaticLayout: true,
            glyphMargin: false,
          }}
        />
      </div>
      <div
        className={`md-resize-handle${dragging ? " dragging" : ""}`}
        onMouseDown={onResizeStart}
        title="Drag to resize"
      />
      {output !== null && (
        <div className="md-cell-output" ref={outputRef}>
          <div className="md-cell-output-header">
            <span>Output</span>
            <button
              onClick={() => setOutput(null)}
              className="md-cell-output-clear"
              title="Clear output"
            >
              ✕
            </button>
          </div>
          <pre className="md-cell-output-pre">
            {output.map((item, i) =>
              item.type === "image" ? (
                <img
                  key={i}
                  className="md-cell-plot"
                  src={`data:image/png;base64,${item.src}`}
                  alt="plot"
                />
              ) : (
                <div
                  key={i}
                  className={`md-cell-line md-cell-line--${item.type}`}
                >
                  {item.text}
                </div>
              ),
            )}
          </pre>
        </div>
      )}
    </div>
  );
}
