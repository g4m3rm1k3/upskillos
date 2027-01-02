import { useStudio } from "../../state/studioContext.js";

export default function ConsoleTab() {
  const {
    C, commandHistory, commandHistoryIndex, commandInput, consoleInputRef, hasWorkspaceContext,
    insertLastCommandIntoScript, lastConsoleCommand, lastRunReport, output, outputRef, runConsoleCommand,
    running, sessionSummary, setCommandHistoryIndex, setCommandInput,
  } = useStudio();

  return (
    <div
      ref={outputRef}
      className="grid min-h-[220px] gap-3 rounded-2xl border p-4"
      style={{ borderColor: C.border, background: C.surface }}
    >
      <div className="flex items-center justify-between gap-3">
        <div
          className="text-xs font-semibold uppercase tracking-[0.18em]"
          style={{ color: C.hint }}
        >
          Command Window
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={insertLastCommandIntoScript}
            disabled={!lastConsoleCommand}
            className="rounded-md border px-2.5 py-1 text-[11px] font-semibold"
            style={{
              borderColor: C.border,
              background: C.surface2,
              color: lastConsoleCommand ? C.text : C.hint,
              opacity: lastConsoleCommand ? 1 : 0.55,
            }}
            title="Append the last console command to the active script"
          >
            Promote to Script
          </button>
          <button
            type="button"
            onClick={() => {
              setCommandInput("");
              setCommandHistoryIndex(-1);
              consoleInputRef.current?.focus();
            }}
            className="rounded-md border px-2.5 py-1 text-[11px] font-semibold"
            style={{ borderColor: C.border, background: C.surface2, color: C.text }}
          >
            Clear Input
          </button>
        </div>
      </div>
      <div
        className="rounded-xl border px-3 py-3"
        style={{ borderColor: C.border, background: C.surface3 }}
      >
        <label
          htmlFor="openmat-command-input"
          className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.18em]"
          style={{ color: C.hint }}
        >
          Command
        </label>
        <div className="flex items-center gap-2">
          <span
            className="shrink-0 text-sm font-semibold"
            style={{ color: C.blue }}
          >
            &gt;&gt;
          </span>
          <input
            id="openmat-command-input"
            ref={consoleInputRef}
            type="text"
            value={commandInput}
            onChange={(event) => {
              setCommandInput(event.target.value);
              setCommandHistoryIndex(-1);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                runConsoleCommand();
                return;
              }
              if (event.key === "ArrowUp") {
                if (!commandHistory.length) return;
                event.preventDefault();
                const nextIndex =
                  commandHistoryIndex < 0
                    ? commandHistory.length - 1
                    : Math.max(0, commandHistoryIndex - 1);
                setCommandHistoryIndex(nextIndex);
                setCommandInput(commandHistory[nextIndex] || "");
                return;
              }
              if (event.key === "ArrowDown") {
                if (!commandHistory.length) return;
                event.preventDefault();
                if (commandHistoryIndex < 0) return;
                const nextIndex = commandHistoryIndex + 1;
                if (nextIndex >= commandHistory.length) {
                  setCommandHistoryIndex(-1);
                  setCommandInput("");
                  return;
                }
                setCommandHistoryIndex(nextIndex);
                setCommandInput(commandHistory[nextIndex] || "");
              }
            }}
            placeholder="Try: x = 0:0.1:10"
            className="min-w-0 flex-1 bg-transparent text-sm outline-none"
            style={{ color: C.text }}
          />
          <button
            type="button"
            onClick={runConsoleCommand}
            disabled={running || !commandInput.trim()}
            className="rounded-md px-3 py-1.5 text-xs font-semibold"
            style={{
              background: running || !commandInput.trim() ? C.surface2 : C.blue,
              color: running || !commandInput.trim() ? C.hint : "#06121f",
              opacity: running || !commandInput.trim() ? 0.7 : 1,
            }}
          >
            Run
          </button>
        </div>
        <div className="mt-2 text-[11px]" style={{ color: C.muted }}>
          Up/Down recalls command history. Commands run against the current workspace without changing the file.
        </div>
      </div>
      <div
        className="rounded-xl border p-3"
        style={{ borderColor: C.border, background: C.surface2 }}
      >
        <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
          Session State
        </div>
        <div className="grid gap-1 text-xs" style={{ color: C.muted }}>
          {sessionSummary.map((item) => (
            <div key={item}>{item}</div>
          ))}
          <div>
            Workspace context: {hasWorkspaceContext ? "ready for console commands" : "run a script first"}
          </div>
        </div>
      </div>
      <div
        className="rounded-xl border p-3"
        style={{ borderColor: C.border, background: C.surface2 }}
      >
        <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
          Last Run
        </div>
        {lastRunReport ? (
          <div className="grid gap-1 text-xs" style={{ color: C.muted }}>
            <div>Status: <span style={{ color: lastRunReport.status === "ok" ? C.green : C.red, fontWeight: 700 }}>{lastRunReport.status === "ok" ? "ok" : "error"}</span></div>
            <div>Source: {lastRunReport.source}</div>
            <div>Figure: {lastRunReport.figureKind}</div>
            <div>Workspace vars: {lastRunReport.variableCount}</div>
            <div>Interactive controls: {lastRunReport.controlCount}</div>
            {lastRunReport.compatibilityWarnings?.length > 0 && (
              <div className="rounded-lg border px-3 py-2 leading-5" style={{ borderColor: C.amber, background: "rgba(245, 158, 11, 0.12)", color: C.text }}>
                <div className="mb-1 text-[11px] font-semibold uppercase tracking-[0.12em]" style={{ color: C.amber }}>
                  MATLAB compatibility notes
                </div>
                <div className="grid gap-1">
                  {lastRunReport.compatibilityWarnings.map((warning) => (
                    <div key={warning}>{warning}</div>
                  ))}
                </div>
              </div>
            )}
            <div className="rounded-lg border px-3 py-2 leading-5" style={{ borderColor: C.border, background: C.surface, color: C.text }}>
              {lastRunReport.outputPreview}
            </div>
          </div>
        ) : (
          <div className="text-xs" style={{ color: C.muted }}>
            Run a script or console command to capture diagnostics here.
          </div>
        )}
      </div>
      {commandHistory.length > 0 && (
        <div
          className="rounded-xl border p-3"
          style={{ borderColor: C.border, background: C.surface2 }}
        >
          <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
            Recent Commands
          </div>
          <div className="flex flex-wrap gap-2">
            {commandHistory.slice(-8).reverse().map((entry, index) => (
              <button
                key={`${entry}-${index}`}
                type="button"
                onClick={() => {
                  setCommandInput(entry);
                  setCommandHistoryIndex(-1);
                  consoleInputRef.current?.focus();
                }}
                className="rounded-md border px-2.5 py-1 text-left text-[11px] font-mono"
                style={{ borderColor: C.border, background: C.surface, color: C.text }}
                title={entry}
              >
                {entry.length > 36 ? `${entry.slice(0, 33)}...` : entry}
              </button>
            ))}
          </div>
        </div>
      )}
      <pre
        className="whitespace-pre-wrap break-words text-sm leading-6"
        style={{ color: output.startsWith("Error:") ? C.red : C.text }}
      >
        {output || "Run a script to see matrix output, variables, or plots here."}
      </pre>
    </div>
  );
}
