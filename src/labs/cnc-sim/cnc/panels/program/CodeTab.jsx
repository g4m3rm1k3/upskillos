import { C } from "../../sim/palette.js";
import { useSim } from "../../state/simContext.js";
import CodeSnippets from "./CodeSnippets.jsx";
import CodeToolbar from "./CodeToolbar.jsx";

export default function CodeTab() {
  const { code, editorReloadRef, reload, replaceCurrentFileContent } = useSim();

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        flex: 1,
      }}
    >
      <CodeToolbar />
      <CodeSnippets />
      <textarea
        id="ced"
        value={code}
        spellCheck={false}
        onChange={(e) => {
          replaceCurrentFileContent(e.target.value);
          clearTimeout(editorReloadRef.current);
          editorReloadRef.current = setTimeout(() => reload(), 900);
        }}
        style={{
          flex: 1,
          resize: "none",
          background: C.codeBg,
          color: C.green,
          fontFamily: "'JetBrains Mono',monospace",
          fontSize: 11,
          border: "none",
          outline: "none",
          lineHeight: 1.7,
          padding: 8,
          width: "100%",
        }}
      />
    </div>
  );
}
