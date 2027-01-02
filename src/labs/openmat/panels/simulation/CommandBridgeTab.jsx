import { Play } from "lucide-react";
import { useStudio } from "../../state/studioContext.js";

export default function CommandBridgeTab() {
  const {
    C, commandInput, consoleInputRef, insertLastCommandIntoScript, lastConsoleCommand, output,
    runConsoleCommand, setCommandHistoryIndex, setCommandInput,
  } = useStudio();

  return (
    <div className="flex h-full min-h-[420px] flex-col gap-3">
      <div className="rounded-2xl border p-3" style={{ borderColor: C.border, background: C.surface }}>
        <div className="mb-2 flex items-center justify-between gap-3">
          <div className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: C.hint }}>
            Command bridge
          </div>
          <button
            type="button"
            onClick={insertLastCommandIntoScript}
            disabled={!lastConsoleCommand}
            className="rounded-lg border px-3 py-1.5 text-xs font-semibold"
            style={{ borderColor: C.border, background: C.surface2, color: lastConsoleCommand ? C.text : C.hint, opacity: lastConsoleCommand ? 1 : 0.55 }}
          >
            Promote to Script
          </button>
        </div>
        <pre className="max-h-[220px] overflow-auto whitespace-pre-wrap text-xs leading-6" style={{ color: C.text }}>
          {output || "Run the lab or issue a console command to inspect the current workspace."}
        </pre>
      </div>
      <div className="mt-auto flex items-center gap-2">
        <input
          ref={consoleInputRef}
          value={commandInput}
          onChange={(event) => {
            setCommandInput(event.target.value);
            setCommandHistoryIndex(-1);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              runConsoleCommand();
            }
          }}
          placeholder="Type a one-line command, for example: theta"
          className="flex-1 rounded-xl border px-3 py-2 text-sm outline-none"
          style={{ borderColor: C.border, background: C.surface, color: C.text }}
        />
        <button
          type="button"
          onClick={runConsoleCommand}
          className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-white"
          style={{ background: "linear-gradient(135deg, #0f8d85, #1769d1)" }}
        >
          <Play className="h-4 w-4" />
          Run
        </button>
      </div>
    </div>
  );
}
