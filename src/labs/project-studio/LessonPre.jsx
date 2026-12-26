// LessonPre.jsx
// A plain text block in a lesson. Long lines of code and output wrap, so nothing has to be scrolled
// sideways. A drawing or a table made of characters must not: a wrapped line pulls it apart. Such a
// block keeps its lines, in a slightly smaller type, and scrolls when the pane is too narrow.
import { CodeBlockPre } from '../../components/math/CodeBlock.jsx';

const BOX = /[─│├└┌┐┘┤┬┴┼╭╮╰╯━┃]/;
const COLUMNS = /\S {2,}\S/;

export function isDrawing(text) {
  return String(text).split('\n').some((line) => BOX.test(line) || COLUMNS.test(line));
}

export default function LessonPre({ children }) {
  const { className = '', children: text } = children?.props ?? {};
  const plain = !className || className === 'language-text';
  if (!plain || !isDrawing([text].flat().join(''))) return <CodeBlockPre>{children}</CodeBlockPre>;
  return <div className="ps-drawing"><CodeBlockPre>{children}</CodeBlockPre></div>;
}
