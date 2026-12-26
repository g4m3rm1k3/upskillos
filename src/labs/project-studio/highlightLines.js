// highlightLines.js
// A file's highlighted code as one piece of HTML per line, for a view that draws lines separately
// (DiffBlock). A token that runs over several lines, such as a docstring, keeps its colour on each.
import Prism from '../../utils/prism.js';
import 'prismjs/components/prism-python';
import 'prismjs/components/prism-sql';
import 'prismjs/components/prism-css';
import 'prismjs/components/prism-markup';
import 'prismjs/components/prism-json';
import 'prismjs/components/prism-bash';
import 'prismjs/components/prism-c';
import 'prismjs/components/prism-cpp';
import 'prismjs/components/prism-csharp';
import 'prismjs/components/prism-java';
import 'prismjs/components/prism-javascript';
import 'prismjs/components/prism-typescript';
import 'prismjs/components/prism-jsx';
import 'prismjs/components/prism-tsx';

const LANGUAGES = {
  py: 'python', sql: 'sql', css: 'css', html: 'markup', xml: 'markup', svg: 'markup', json: 'json', sh: 'bash', zsh: 'bash', bash: 'bash',
  c: 'c', h: 'cpp', hpp: 'cpp', cpp: 'cpp', cc: 'cpp', cs: 'csharp', java: 'java', js: 'javascript', mjs: 'javascript', cjs: 'javascript',
  ts: 'typescript', mts: 'typescript', jsx: 'jsx', tsx: 'tsx',
};

// null when the file's language isn't known: the caller shows plain text.
export function highlightLines(code, file) {
  const lang = LANGUAGES[String(file ?? '').split('.').pop().toLowerCase()];
  if (!lang || !Prism.languages[lang]) return null;
  const open = [];
  return Prism.highlight(code.replace(/\r\n/g, '\n'), Prism.languages[lang], lang).split('\n').map(line => {
    const before = open.join('');
    for (const [tag] of line.matchAll(/<span[^>]*>|<\/span>/g)) { if (tag === '</span>') open.pop(); else open.push(tag); }
    return before + line + '</span>'.repeat(open.length);
  });
}
