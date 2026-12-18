import React from "react";
import Prism from "../../utils/prism.js";
import "prismjs/components/prism-javascript";

export default function PrismInlineCode({ children, className = "language-js" }) {
  const code = String(children).trim();
  const html = Prism.highlight(code, Prism.languages.javascript, "javascript");
  return (
    <code
      className={className}
      style={{ fontFamily: "monospace", color: "var(--app-text)", padding: 0, borderRadius: 0, fontSize: 14, display: "inline", background: "none" }}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
