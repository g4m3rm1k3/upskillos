import type { LabElement } from "./types";
import { B, blocksToCode } from "./behaviourBlocks";

export interface JsPreset {
  id: string;
  icon: string;
  label: string;
  description: string;
  template: LabElement[];
  /** Written by the Visual JS block generator, so it opens as blocks. */
  code: string;
  /** Classes the code switches on and off; added to the page's CSS. */
  css?: string;
}

function pe(
  id: string,
  tag: string,
  parentId: string | null,
  order: number,
  content: string,
  styles: Record<string, string>,
  cls?: string,
  extraAttrs?: Record<string, string>,
): LabElement {
  return {
    id, tag, parentId, order, content,
    attrs: {
      id: "",
      class: cls || "",
      ...(tag === "button" ? { type: "button" } : {}),
      ...(tag === "a" ? { href: "#", target: "" } : {}),
      ...(extraAttrs || {}),
    },
    styles,
    mediaQueries: [],
  };
}

// Shared with the opening example, which has its own modal.
export function MODAL_CODE(): string {
  return blocksToCode([
    B.when(".js-modal-open", "click", [B.removeClass(".js-modal-overlay", "is-hidden")]),
    B.when(".js-modal-close", "click", [B.addClass(".js-modal-overlay", "is-hidden")]),
    B.when(".js-modal-overlay", "click", [
      B.ifThen("event.target === event.currentTarget", [B.addClass(".js-modal-overlay", "is-hidden")]),
    ]),
  ]);
}

export const MODAL_CSS = `.js-modal-overlay {
  display: flex;
}

.js-modal-overlay.is-hidden {
  display: none;
}`;

/** Adds a preset's CSS to the page's CSS, once. */
export function withPresetCss(customCss: string, css?: string): string {
  if (!css) return customCss;
  const rules = css.split(/\n\n+/).filter(rule => !customCss.includes(rule.trim()));
  if (!rules.length) return customCss;
  const current = customCss.trimEnd();
  return `${current}${current ? "\n\n" : ""}${rules.join("\n\n")}`;
}

// Each preset changes the page by switching classes, and its CSS says what
// the classes look like, so the look stays in CSS and the code stays short.
// Element styles never set a property a class has to change: those are #id
// rules, which would win over any class.
const HIDDEN_CSS = `.is-hidden {
  display: none;
}`;

export const JS_PRESETS: JsPreset[] = [
  {
    id: "dark-mode",
    icon: "🌓",
    label: "Dark Mode",
    description: "A button that switches the page between light and dark. The dark look is the body.dark rule in your CSS.",
    template: [
      pe("root", "div", null, 0, "", { display: "flex", alignItems: "center", gap: "12px", padding: "20px 28px", borderRadius: "12px", border: "1px solid #94a3b8", width: "fit-content" }),
      pe("btn", "button", "root", 0, "🌓 Light / dark", { padding: "10px 24px", backgroundColor: "#1e293b", color: "#f8fafc", border: "none", borderRadius: "8px", fontSize: "14px", fontWeight: "600", cursor: "pointer", display: "inline-block" }, "js-theme-btn"),
    ],
    code: blocksToCode([
      B.when(".js-theme-btn", "click", [B.toggleClass("body", "dark")]),
    ]),
    css: `body.dark {
  background-color: #0f172a;
  color: #f8fafc;
}`,
  },

  {
    id: "counter",
    icon: "🔢",
    label: "Counter",
    description: "A number with + and − buttons. A variable remembers the count.",
    template: [
      pe("root", "div", null, 0, "", { display: "flex", flexDirection: "column", alignItems: "center", gap: "16px", padding: "32px", borderRadius: "16px", backgroundColor: "#ffffff", border: "1px solid #e2e8f0", boxShadow: "0 4px 6px -1px rgba(0,0,0,0.05)", width: "fit-content", textAlign: "center" }),
      pe("lbl", "p",  "root", 0, "COUNT", { fontSize: "11px", fontWeight: "600", color: "#94a3b8", margin: "0", lineHeight: "1", display: "block", letterSpacing: "0.1em" }),
      pe("num", "h2", "root", 1, "0",     { fontSize: "72px", fontWeight: "800", color: "#0f172a", margin: "0", lineHeight: "1", display: "block" }, "js-count"),
      pe("row", "div", "root", 2, "", { display: "flex", gap: "12px", alignItems: "center" }),
      pe("dec", "button", "row", 0, "−", { width: "48px", height: "48px", borderRadius: "50%", backgroundColor: "#f1f5f9", color: "#0f172a", border: "1px solid #e2e8f0", fontSize: "22px", cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center", lineHeight: "1" }, "js-dec"),
      pe("inc", "button", "row", 1, "+", { width: "48px", height: "48px", borderRadius: "50%", backgroundColor: "#3b82f6", color: "#ffffff", border: "none", fontSize: "22px", cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center", lineHeight: "1" }, "js-inc"),
    ],
    code: blocksToCode([
      B.variable("count", "0"),
      B.when(".js-inc", "click", [B.change("count", "count + 1"), B.showValue(".js-count", "count")]),
      B.when(".js-dec", "click", [B.change("count", "count - 1"), B.showValue(".js-count", "count")]),
    ]),
  },

  {
    id: "show-hide",
    icon: "👁",
    label: "Show / Hide",
    description: "A button that hides and shows a block of content by switching the class is-hidden.",
    template: [
      pe("root", "div", null, 0, "", { display: "block", padding: "24px", borderRadius: "12px", backgroundColor: "#ffffff", border: "1px solid #e2e8f0" }),
      pe("btn", "button", "root", 0, "Show / hide", { padding: "10px 20px", backgroundColor: "#f1f5f9", color: "#0f172a", border: "1px solid #e2e8f0", borderRadius: "8px", fontSize: "14px", fontWeight: "500", cursor: "pointer", display: "inline-block", marginBottom: "16px" }, "js-toggle-btn"),
      pe("content", "p", "root", 1, "This content can be shown or hidden. Click the button above.", { fontSize: "15px", color: "#475569", lineHeight: "1.6", margin: "0", padding: "16px", backgroundColor: "#f8fafc", borderRadius: "8px", border: "1px solid #e2e8f0" }, "js-toggle-target"),
    ],
    code: blocksToCode([
      B.when(".js-toggle-btn", "click", [B.toggleClass(".js-toggle-target", "is-hidden")]),
    ]),
    css: HIDDEN_CSS,
  },

  {
    id: "tabs",
    icon: "📑",
    label: "Tabs",
    description: "Two tabs, each showing its own panel. Clicking a tab moves the classes is-active and is-hidden.",
    template: [
      pe("root",   "div",    null,     0, "", { display: "block", borderRadius: "12px", overflow: "hidden", border: "1px solid #e2e8f0", backgroundColor: "#ffffff" }),
      pe("tabrow", "div",    "root",   0, "", { display: "flex", borderBottom: "1px solid #e2e8f0", backgroundColor: "#f8fafc" }),
      pe("tab1",   "button", "tabrow", 0, "Tab 1", { padding: "12px 24px", backgroundColor: "transparent", borderWidth: "0 0 2px", borderStyle: "solid", fontSize: "14px", fontWeight: "600", cursor: "pointer", display: "inline-block" }, "js-tab js-tab-1 is-active"),
      pe("tab2",   "button", "tabrow", 1, "Tab 2", { padding: "12px 24px", backgroundColor: "transparent", borderWidth: "0 0 2px", borderStyle: "solid", fontSize: "14px", fontWeight: "600", cursor: "pointer", display: "inline-block" }, "js-tab js-tab-2"),
      pe("panel1", "div",    "root",   1, "Content for Tab 1. Replace with anything: text, images, forms or other elements.", { padding: "24px", fontSize: "15px", color: "#475569", lineHeight: "1.6" }, "js-panel-1"),
      pe("panel2", "div",    "root",   2, "Content for Tab 2. This panel starts hidden until Tab 2 is clicked.", { padding: "24px", fontSize: "15px", color: "#475569", lineHeight: "1.6" }, "js-panel-2 is-hidden"),
    ],
    code: blocksToCode([
      B.when(".js-tab-1", "click", [
        B.addClass(".js-tab-1", "is-active"),
        B.removeClass(".js-tab-2", "is-active"),
        B.removeClass(".js-panel-1", "is-hidden"),
        B.addClass(".js-panel-2", "is-hidden"),
      ]),
      B.when(".js-tab-2", "click", [
        B.addClass(".js-tab-2", "is-active"),
        B.removeClass(".js-tab-1", "is-active"),
        B.removeClass(".js-panel-2", "is-hidden"),
        B.addClass(".js-panel-1", "is-hidden"),
      ]),
    ]),
    css: `.js-tab {
  color: #64748b;
  border-color: transparent;
}

.js-tab.is-active {
  color: #3b82f6;
  border-bottom-color: #3b82f6;
}

${HIDDEN_CSS}`,
  },

  {
    id: "modal",
    icon: "🪟",
    label: "Modal",
    description: "A button that opens a dialog over the page. Close, or a click outside the box, closes it.",
    template: [
      pe("trigger", "div",    null,      0, "", { display: "inline-block", padding: "24px" }),
      pe("openBtn", "button", "trigger", 0, "Open Modal", { padding: "12px 28px", backgroundColor: "#3b82f6", color: "#ffffff", border: "none", borderRadius: "8px", fontSize: "15px", fontWeight: "600", cursor: "pointer", display: "inline-block" }, "js-modal-open"),
      pe("overlay", "div",    null,      1, "", { position: "fixed", top: "0", left: "0", width: "100%", height: "100%", backgroundColor: "rgba(0,0,0,0.5)", alignItems: "center", justifyContent: "center", zIndex: "1000" }, "js-modal-overlay is-hidden"),
      pe("box",     "div",    "overlay", 0, "", { backgroundColor: "#ffffff", borderRadius: "16px", padding: "40px", maxWidth: "480px", width: "90%", boxShadow: "0 25px 50px -12px rgba(0,0,0,0.25)" }),
      pe("title",   "h3",     "box",     0, "Modal Title",  { fontSize: "22px", fontWeight: "700", color: "#0f172a", margin: "0 0 12px", display: "block" }),
      pe("body",    "p",      "box",     1, "This is the modal content. Add forms, details, confirmations, or anything else here.", { fontSize: "15px", color: "#475569", lineHeight: "1.6", margin: "0 0 28px", display: "block" }),
      pe("closeBtn","button", "box",     2, "× Close", { padding: "10px 24px", backgroundColor: "#f1f5f9", color: "#0f172a", border: "1px solid #e2e8f0", borderRadius: "8px", fontSize: "14px", fontWeight: "500", cursor: "pointer", display: "inline-block" }, "js-modal-close"),
    ],
    code: MODAL_CODE(),
    css: MODAL_CSS,
  },

  {
    id: "toast",
    icon: "🔔",
    label: "Toast",
    description: "A button that shows a small notice in the corner; Dismiss hides it.",
    template: [
      pe("trigger",  "div",    null,      0, "", { display: "inline-block", padding: "24px" }),
      pe("toastBtn", "button", "trigger", 0, "🔔 Notify", { padding: "10px 22px", backgroundColor: "#0f172a", color: "#f8fafc", border: "none", borderRadius: "8px", fontSize: "14px", fontWeight: "600", cursor: "pointer", display: "inline-block" }, "js-toast-btn"),
      pe("toast",    "div",    null,      1, "", { position: "fixed", bottom: "24px", right: "24px", backgroundColor: "#1e293b", color: "#f8fafc", borderRadius: "10px", padding: "16px 20px", boxShadow: "0 8px 30px rgba(0,0,0,0.25)", zIndex: "1000", maxWidth: "320px", width: "auto" }, "js-toast is-hidden"),
      pe("msg",      "p",      "toast",   0, "✅ Done! Your action was successful.", { margin: "0 0 10px", display: "block", fontWeight: "500", fontSize: "14px", lineHeight: "1.4" }),
      pe("dismiss",  "button", "toast",   1, "Dismiss", { padding: "4px 12px", backgroundColor: "rgba(255,255,255,0.15)", color: "#f8fafc", border: "1px solid rgba(255,255,255,0.2)", borderRadius: "6px", fontSize: "12px", cursor: "pointer", display: "inline-block" }, "js-toast-close"),
    ],
    code: blocksToCode([
      B.when(".js-toast-btn", "click", [B.removeClass(".js-toast", "is-hidden")]),
      B.when(".js-toast-close", "click", [B.addClass(".js-toast", "is-hidden")]),
    ]),
    css: HIDDEN_CSS,
  },
];
