// The engine's help text, split into the sections of the Functions tab.
import { HELP_TEXT as OPENMAT_ENGINE_HELP } from "../../../engines/openmat/openmatEngine.js";

function parseOpenMatHelpSections(helpText) {
  const sections = [];
  let current = null;
  String(helpText || "").split(/\r?\n/).forEach((rawLine) => {
    const line = rawLine.trim();
    if (!line || /^=+$/.test(line) || line.startsWith("OpenMAT —")) return;
    if (/^[A-Z][A-Z &()/-]+$/.test(line)) {
      current = { title: line, lines: [] };
      sections.push(current);
      return;
    }
    if (current) current.lines.push(line);
  });
  return sections;
}

export const OPENMAT_HELP_SECTIONS = parseOpenMatHelpSections(OPENMAT_ENGINE_HELP);
