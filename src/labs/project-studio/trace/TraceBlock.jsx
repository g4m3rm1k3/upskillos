// TraceBlock.jsx
// A small example in the lesson text (trace.js): change it, run it, and step through it one line
// at a time, watching the names and the output. The learner's version is kept on this device, so
// going to CodeLens and back, or closing the lesson, loses nothing.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Prism from '../../../utils/prism.js';
import 'prismjs/components/prism-python';
import 'prismjs/components/prism-javascript';
import MarkdownProse from '../../../components/math/MarkdownProse.jsx';
import { handOffToCodeLens } from '../codeLensHandoff.js';
import { changedNames, runTrace } from './trace.js';
import './TraceBlock.css';

const LINE = 20; // px, the same as --trace-line in the CSS
const saveKey = id => `project-studio-trace:${id}`;
const saved = id => { try { return localStorage.getItem(saveKey(id)); } catch { return null; } };
const remember = (id, code) => { try { if (code == null) localStorage.removeItem(saveKey(id)); else localStorage.setItem(saveKey(id), code); } catch { /* not kept */ } };

export default function TraceBlock({ id, block, proseClass }) {
  const navigate = useNavigate();
  const [code, setCode] = useState(() => saved(id) ?? block.code);
  const [result, setResult] = useState(null); // what the last run gave, for exactly this code
  const [at, setAt] = useState(null);         // the step shown, or null when not stepping
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(null);
  const area = useRef(null);
  const live = useRef(true);
  useEffect(() => { live.current = true; return () => { live.current = false; }; }, []);

  const lines = code.split('\n').length;
  const html = useMemo(() => Prism.highlight(code, Prism.languages[block.lang], block.lang), [code, block.lang]);
  const changed = code !== block.code;
  const edit = next => { setCode(next); setResult(null); setAt(null); setFailed(null); remember(id, next === block.code ? null : next); };

  const run = async stepping => {
    setBusy(true); setFailed(null);
    try {
      const got = result ?? await runTrace(block.lang, code);
      if (!live.current) return;
      setResult(got);
      setAt(stepping && got.steps.length ? 0 : null);
    } catch (error) {
      if (live.current) setFailed(`${block.lang === 'python' ? 'Python' : 'JavaScript'} could not start here: ${error.message}`);
    }
    if (live.current) setBusy(false);
  };

  // Tab indents, as in any code editor; Escape first lets Tab move on, for keyboard users.
  const leaving = useRef(false);
  const onKeyDown = event => {
    const { selectionStart: from, selectionEnd: to } = event.target;
    const put = text => {
      event.preventDefault();
      const next = code.slice(0, from) + text + code.slice(to);
      edit(next);
      requestAnimationFrame(() => area.current?.setSelectionRange(from + text.length, from + text.length));
    };
    if (event.key === 'Escape') { leaving.current = true; return; }
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) { event.preventDefault(); void run(false); return; }
    if (event.key === 'Tab' && !event.shiftKey && !leaving.current) put('    '.slice(0, block.lang === 'python' ? 4 : 2));
    else if (event.key === 'Enter') {
      const line = code.slice(code.lastIndexOf('\n', from - 1) + 1, from);
      const indent = line.match(/^\s*/)[0];
      const deeper = block.lang === 'python' ? (/:\s*$/.test(line) ? '    ' : '') : (/\{\s*$/.test(line) ? '  ' : '');
      put(`\n${indent}${deeper}`);
    }
    if (event.key !== 'Shift') leaving.current = false;
  };

  const steps = result?.steps ?? [];
  const step = at == null ? null : steps[at];
  const last = at === steps.length - 1;
  const fresh = useMemo(() => (at == null ? [] : changedNames(steps, at)), [steps, at]);
  const errorLine = result?.error?.line && (at == null || last) ? result.error.line : null;
  const shownOutput = result ? (step ? result.output.slice(0, step.out) : result.output) : null;
  const onStepKey = event => {
    const move = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!move) return;
    event.preventDefault();
    setAt(value => Math.max(0, Math.min(steps.length - 1, value + move)));
  };

  return (
    <section className="ps-trace" data-trace={id} aria-label={block.title || 'Example to run'}>
      <header>
        <strong>{block.title || 'Try it'}</strong>
        <span>{block.lang === 'python' ? 'Python' : 'JavaScript'}</span>
        {changed && <button onClick={() => { edit(block.code); area.current?.focus(); }} title="Put the lesson's code back">Reset</button>}
        <button onClick={() => { handOffToCodeLens(code, { lang: block.lang === 'python' ? 'py' : 'js' }); navigate('/codelens'); }}
          title="Open this example in CodeLens, with every object drawn. Its Back button returns to this step.">CodeLens</button>
      </header>

      <div className="ps-trace-code" style={{ height: lines * LINE + 16 }}>
        <div className="ps-trace-gutter" aria-hidden>{Array.from({ length: lines }, (_, i) => <span key={i} data-at={step?.line === i + 1} data-error={errorLine === i + 1}>{step?.line === i + 1 ? '▶' : i + 1}</span>)}</div>
        <div className="ps-trace-scroll">
          {(step?.line ?? errorLine) != null && <div className="ps-trace-mark" data-error={step?.line == null} style={{ top: 8 + ((step?.line ?? errorLine) - 1) * LINE }} />}
          <div className="ps-trace-layers">
            <div className="ps-trace-colours" aria-hidden dangerouslySetInnerHTML={{ __html: `${html}\n` }} />
            <textarea ref={area} value={code} onChange={event => edit(event.target.value)} onKeyDown={onKeyDown} readOnly={at != null}
              spellCheck={false} autoCapitalize="off" autoComplete="off" wrap="off" aria-label={`Code: ${block.title || 'example'}. Escape then Tab leaves the editor.`} />
          </div>
        </div>
      </div>

      <div className="ps-trace-bar" onKeyDown={at == null ? undefined : onStepKey}>
        {at == null ? <>
          <button className="ps-trace-main" onClick={() => run(false)} disabled={busy} title="Ctrl+Enter">{busy ? 'Starting…' : 'Run'}</button>
          <button onClick={() => run(true)} disabled={busy}>Step through it</button>
        </> : <>
          <button onClick={() => setAt(at - 1)} disabled={at === 0}>Back</button>
          <button className="ps-trace-main" onClick={() => setAt(at + 1)} disabled={last}>Next line</button>
          <input type="range" min={0} max={steps.length - 1} value={at} onChange={event => setAt(Number(event.target.value))} aria-label="Step" />
          <span className="ps-trace-count">{at + 1} of {steps.length}</span>
          <button onClick={() => { setAt(null); }}>Stop stepping</button>
        </>}
      </div>

      {failed && <p role="alert" className="ps-trace-error">{failed}</p>}
      {step && (
        <div className="ps-trace-state">
          <p aria-live="polite">{step.line ? <>About to run line {step.line}: <code>{code.split('\n')[step.line - 1]?.trim()}</code></> : result.error ? 'The program stopped with an error.' : 'The program has finished.'}</p>
          {step.frames.map((frame, i) => (
            <div key={step.frames.length - i} className="ps-trace-frame">
              {(frame.name || step.frames.length > 1) && <h4>{frame.name ? `Inside ${frame.name}` : 'The program'}</h4>}
              {Object.keys(frame.vars).length ? (
                <dl>{Object.entries(frame.vars).map(([name, value]) => <div key={name} data-changed={fresh[i]?.has(name)}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
              ) : <p className="ps-trace-none">No names yet.</p>}
            </div>
          ))}
        </div>
      )}
      {result && (
        <div className="ps-trace-output">
          <h4>Output</h4>
          <pre>{shownOutput || <em>{step && !last ? 'Nothing printed yet.' : result.error ? 'Nothing was printed.' : 'It ran, and printed nothing.'}</em>}</pre>
          {result.error && (at == null || last) && <p role="alert" className="ps-trace-error">{result.error.message}{result.error.line ? ` (line ${result.error.line})` : ''}</p>}
        </div>
      )}
      {block.tries.length > 0 && (
        <div className="ps-trace-try"><h4>Try</h4><ul>{block.tries.map(text => <li key={text}><MarkdownProse text={text} className={proseClass} /></li>)}</ul></div>
      )}
    </section>
  );
}
