import type { LabElement, SinglePageData } from "./types";
import { B, blocksToCode } from "./behaviourBlocks";

// Small first projects. Their look is a few class rules in the CSS tab, so
// the HTML stays plain, and any behaviour is built from the same Visual JS
// blocks a learner would use, so it opens as sentences there.

let seq = 0;
function el(tag: string, parentId: string | null, order: number, content = "", attrs: Record<string, string> = {}, trailingText = ""): LabElement {
  return {
    id: `beg${++seq}`, tag, parentId, order, content, trailingText, preserveText: true,
    attrs: { id: "", class: "", ...attrs }, styles: {}, mediaQueries: [],
  };
}

const BODY = {
  fontFamily: "system-ui, -apple-system, sans-serif",
  margin: "0",
  padding: "40px 24px",
  backgroundColor: "#f8fafc",
  color: "#0f172a",
  lineHeight: "1.6",
};

export function generateFirstPage(): SinglePageData {
  const main = el("main", null, 0, "", { class: "page" });
  const ul = el("ul", main.id, 3);
  const p2 = el("p", main.id, 4, "Find out more about HTML on ");
  const elements = [
    main,
    el("h1", main.id, 0, "Hi, I'm Sam 👋"),
    el("p", main.id, 1, "This is my first web page. I made it in the HTML Lab.", { class: "intro" }),
    el("h2", main.id, 2, "Three things I like"),
    ul,
    p2,
  ];
  elements.push(
    el("li", ul.id, 0, "Drawing"),
    el("li", ul.id, 1, "Football"),
    el("li", ul.id, 2, "Cooking pasta"),
    el("a", p2.id, 0, "MDN, the web's manual", { href: "https://developer.mozilla.org/" }, "."),
  );
  return {
    bodyStyles: BODY,
    elements,
    jsFiles: [{ id: "js-first", name: "script.js", code: "" }],
    customCss: `.page {
  max-width: 560px;
  margin: 0 auto;
}

h1 {
  color: #4f46e5;
}

.intro {
  font-size: 18px;
  color: #475569;
}

li {
  margin-bottom: 4px;
}

a {
  color: #4f46e5;
}`,
  };
}

export function generateSayHello(): SinglePageData {
  const card = el("main", null, 0, "", { class: "card" });
  const elements = [
    card,
    el("h1", card.id, 0, "Say hello"),
    el("label", card.id, 1, "Your name", { for: "name" }),
    el("input", card.id, 2, "", { id: "name", type: "text", placeholder: "Type your name" }),
    el("button", card.id, 3, "Say hello", { id: "greet", type: "button" }),
    el("p", card.id, 4, "Type your name, then press the button.", { id: "greeting", class: "greeting" }),
  ];
  return {
    bodyStyles: BODY,
    elements,
    jsFiles: [{
      id: "js-hello", name: "script.js",
      code: blocksToCode([
        B.when("#greet", "click", [
          B.readValue("name", "#name"),
          B.showValue("#greeting", "`Hello, ${name}! Nice to meet you.`"),
        ]),
      ]),
    }],
    customCss: `.card {
  max-width: 420px;
  margin: 0 auto;
  padding: 28px;
  border-radius: 16px;
  background: #ffffff;
  box-shadow: 0 10px 30px rgba(15, 23, 42, 0.08);
}

label {
  display: block;
  font-weight: 600;
  margin-bottom: 6px;
}

input {
  padding: 10px 12px;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  margin-right: 8px;
}

button {
  padding: 10px 16px;
  border: 0;
  border-radius: 8px;
  background: #4f46e5;
  color: #ffffff;
  font-weight: 600;
  cursor: pointer;
}

.greeting {
  margin-top: 18px;
  font-size: 18px;
}`,
  };
}

export function generateLightSwitch(): SinglePageData {
  const room = el("main", null, 0, "", { class: "room" });
  const hint = el("p", room.id, 2, "The button switches the class ", { class: "hint" });
  const elements = [
    room,
    el("div", room.id, 0, "💡", { id: "lamp", class: "lamp" }),
    el("button", room.id, 1, "Switch the light", { id: "switch", type: "button" }),
    hint,
    el("code", hint.id, 0, "on", {}, " on the lamp. The CSS rule "),
    el("code", hint.id, 1, ".lamp.on", {}, " says how a lamp that is on looks."),
  ];
  return {
    bodyStyles: { ...BODY, backgroundColor: "#0f172a", color: "#e2e8f0" },
    elements,
    jsFiles: [{
      id: "js-light", name: "script.js",
      code: blocksToCode([
        B.when("#switch", "click", [B.toggleClass("#lamp", "on")]),
      ]),
    }],
    customCss: `.room {
  max-width: 460px;
  margin: 0 auto;
  text-align: center;
}

.lamp {
  width: 140px;
  height: 140px;
  margin: 0 auto 24px;
  display: grid;
  place-items: center;
  font-size: 72px;
  border-radius: 50%;
  background: #334155;
  filter: grayscale(1);
  transition: background 0.3s, box-shadow 0.3s, filter 0.3s;
}

.lamp.on {
  background: #fde68a;
  filter: none;
  box-shadow: 0 0 60px #facc15;
}

button {
  padding: 10px 18px;
  border: 0;
  border-radius: 999px;
  background: #facc15;
  color: #0f172a;
  font-weight: 700;
  cursor: pointer;
}

.hint {
  margin-top: 24px;
  color: #94a3b8;
}`,
  };
}
