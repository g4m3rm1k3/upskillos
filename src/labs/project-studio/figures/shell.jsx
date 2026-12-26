// Figures about the terminal (```figure name: shell/<Export>): folders and paths, the search along
// PATH, and environment variables. Everything is pretend; the learner's own files are never used.
import { useEffect, useRef, useState } from 'react';
import { itemAt, prompt, runCommand, searchPath, showPath } from './shellModel.js';
import './swe.css';

const HOME = ['Users', 'you'];
const TREE = { Users: { you: { Documents: { spreadsheet: {} } } } };
const onMac = () => typeof navigator !== 'undefined' && /mac/i.test(navigator.platform ?? '');

function OsChoice({ os, setOs }) {
  return <label>Shell <select value={os} onChange={event => setOs(event.target.value)}><option value="windows">PowerShell (Windows)</option><option value="mac">zsh (macOS)</option></select></label>;
}

// The folder tree, with the shell's place in it and the places the last path passed through.
function Tree({ tree, cwd, passed, root }) {
  const rows = [];
  const add = (node, place, depth) => {
    const here = place.join('/') === cwd.join('/');
    rows.push(<li key={place.join('/')} style={{ paddingLeft: depth * 16 }} data-here={here} data-passed={passed.has(place.join('/'))}>
      <span>{place.at(-1) ?? '(top of the drive)'}</span>{here && <em>you are here</em>}
    </li>);
    for (const name of Object.keys(node).sort()) {
      if (typeof node[name] === 'object') add(node[name], [...place, name], depth + 1);
      else rows.push(<li key={[...place, name].join('/')} className="swe-file" style={{ paddingLeft: (depth + 1) * 16 }}><span>{name}</span></li>);
    }
  };
  // Show from `root` down, or from further up when the shell has gone above it.
  let top = root;
  while (top.length && !top.every((name, i) => cwd[i] === name)) top = top.slice(0, -1);
  add(itemAt(tree, top) ?? {}, top, 0);
  return <ul className="swe-tree" aria-label="Folders">{rows}</ul>;
}

// A practice shell beside its folders. `commands` are offered one after another as buttons; `goal`
// { say, at?, has?, using? } is a small task: be in a folder, have made one, in one command.
export function Folders({ tree = TREE, start = [...HOME, 'Documents', 'spreadsheet'], root = [...HOME, 'Documents'], commands = [], goal = null }) {
  const first = { tree, cwd: start };
  const [os, setOs] = useState(onMac() ? 'mac' : 'windows');
  const [shell, setShell] = useState(first);
  const [log, setLog] = useState([]);
  const [line, setLine] = useState('');
  const [walk, setWalk] = useState(null);
  const [used, setUsed] = useState(0);
  const [met, setMet] = useState(false);
  const box = useRef(null);
  useEffect(() => { if (box.current) box.current.scrollTop = box.current.scrollHeight; }, [log]);

  const run = text => {
    const { out, walk: path, ...next } = runCommand(shell, text, os, HOME);
    setLog(all => [...all, { at: prompt(shell.cwd, os), text, out }]);
    setShell(next); setWalk(path ?? null); setLine('');
    if (goal && !met) {
      const atGoal = !goal.at || next.cwd.join('/') === goal.at.join('/');
      const made = !goal.has || itemAt(next.tree, goal.has) != null;
      const moved = !goal.at || shell.cwd.join('/') !== next.cwd.join('/');
      const how = !goal.from || shell.cwd.join('/') === goal.from.join('/');
      if (atGoal && made && moved && how) setMet(true);
    }
  };
  const reset = () => { setShell(first); setLog([]); setWalk(null); setUsed(0); setMet(false); setLine(''); };
  const offered = commands[used];
  return (
    <div className="swe-fig">
      <div className="swe-controls"><OsChoice os={os} setOs={value => { setOs(value); reset(); }} /><button onClick={reset}>Start again</button></div>
      <div className="swe-shell">
        <div className="swe-terminal" ref={box}>
          {log.map((entry, i) => <pre key={i}><b>{entry.at}</b>{entry.text}{entry.out && `\n${entry.out}`}</pre>)}
          <form onSubmit={event => { event.preventDefault(); if (line.trim()) run(line.trim()); }}>
            <label><b>{prompt(shell.cwd, os)}</b><input value={line} onChange={event => setLine(event.target.value)} aria-label="Type a command" spellCheck={false} autoCapitalize="off" autoComplete="off" /></label>
          </form>
        </div>
        <Tree tree={shell.tree} cwd={shell.cwd} passed={new Set((walk?.steps ?? []).map(step => step.place.join('/')))} root={root} />
      </div>
      {walk && walk.steps.length > 1 && (
        <ol className="swe-walk" aria-label="How the path was followed">
          {walk.steps.map((step, i) => <li key={i}><code>{step.part ?? 'start'}</code> {step.part ? `${step.say}: ` : 'in '}<b>{step.place.at(-1) ?? 'the top'}</b></li>)}
          {walk.failed && <li data-bad="true"><code>{walk.failed}</code> {walk.isFile ? 'is a file, so the path stops' : `isn’t in ${walk.steps.at(-1).place.at(-1) ?? 'the top folder'}, so the path stops`}</li>}
        </ol>
      )}
      {commands.length > 0 && (
        <div className="swe-controls">
          {offered ? <button className="swe-main" onClick={() => { run(offered); setUsed(used + 1); }}>Run <code>{offered}</code></button> : <span>Now type your own.</span>}
          {offered && <span>{used + 1} of {commands.length}, or type your own above</span>}
        </div>
      )}
      {goal && <p className="swe-say" aria-live="polite" data-done={met}>{met ? `Done. ${goal.done ?? ''}` : goal.say}</p>}
    </div>
  );
}

const PATH_FOLDERS = [
  { path: 'C:\\Windows\\system32', has: ['ping', 'tar', 'where'] },
  { path: 'C:\\Program Files\\Git\\cmd', has: ['git'] },
  { path: 'C:\\Users\\you\\Python313', has: ['python', 'pip'] },
  { path: 'C:\\Python39', has: ['python'] },
  { path: 'C:\\Program Files\\nodejs', has: ['node', 'npm'], off: true },
];

// The shell's search for a program, one folder of PATH at a time. Folders can be taken off PATH,
// put on it and moved, so the learner can make a program unfindable, or a different one win.
export function PathSearch({ folders = PATH_FOLDERS, command = 'python', tries = ['python', 'pyhton', 'node'] }) {
  const [list, setList] = useState(folders);
  const [name, setName] = useState(command);
  const [looked, setLooked] = useState(0);
  const result = searchPath(list, name);
  const seen = result.slice(0, looked);
  const hit = seen.find(entry => entry.found);
  const finished = looked >= result.length;
  const now = seen.at(-1);
  const change = next => { setList(next); setLooked(0); };
  const move = (i, by) => { const next = [...list]; [next[i], next[i + by]] = [next[i + by], next[i]]; change(next); };
  const missed = finished && !hit;
  const elsewhere = missed && list.find(folder => folder.off && folder.has.includes(name.trim().toLowerCase()));

  return (
    <div className="swe-fig">
      <div className="swe-controls">
        <label>You type <input value={name} onChange={event => { setName(event.target.value); setLooked(0); }} spellCheck={false} size={10} /></label>
        {tries.map(text => <button key={text} aria-pressed={name === text} onClick={() => { setName(text); setLooked(0); }}><code>{text}</code></button>)}
      </div>
      <ol className="swe-path">
        {list.map((folder, i) => {
          const entry = seen.find(e => e.index === i);
          return (
            <li key={folder.path} data-off={!!folder.off} data-active={entry && entry === now} data-done={entry?.found}>
              <input type="checkbox" checked={!folder.off} aria-label={`${folder.path} is on PATH`} title="On PATH" onChange={() => change(list.map((f, k) => (k === i ? { ...f, off: !f.off } : f)))} />
              <span><code>{folder.path}</code><small>holds {folder.has.map(p => `${p}.exe`).join(', ')}</small></span>
              <em>{folder.off ? 'not on PATH' : entry ? (entry.found ? 'found: run this one' : 'not here') : hit && finished ? 'never looked at' : ''}</em>
              <button onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move ${folder.path} up`}>↑</button>
              <button onClick={() => move(i, 1)} disabled={i === list.length - 1} aria-label={`Move ${folder.path} down`}>↓</button>
            </li>
          );
        })}
      </ol>
      <p className="swe-say" aria-live="polite" data-bad={missed} data-done={!!hit}>
        {!looked && result.length > 0 && !missed ? `The shell will look for ${name.trim() || '…'}.exe in each ticked folder, from the top.`
          : hit ? `Found in ${list[hit.index].path}. The search stops here, so any later folder with a ${name.trim()}.exe is never reached.`
            : missed ? `The list ran out: the term '${name.trim()}' is not recognized.${elsewhere ? ` The program exists, in ${elsewhere.path}, but that folder isn’t on PATH, so the shell never looks there.` : ' No folder here holds a program with that name.'}`
              : `${list[now.index].path} has no ${name.trim()}.exe. Try the next folder.`}
      </p>
      <div className="swe-controls">
        <button className="swe-main" onClick={() => setLooked(looked + 1)} disabled={finished}>Look in the next folder</button>
        <button onClick={() => setLooked(result.length)} disabled={finished}>Search to the end</button>
        <button onClick={() => { setList(folders); setName(command); setLooked(0); }}>Start again</button>
      </div>
    </div>
  );
}

// Who has which copy of an environment variable. The computer's settings are copied into a shell
// when it starts, and a shell's into each program when that starts. Later changes don't travel.
export function EnvironmentCopies({ variable = 'GREETING_NAME', value = 'Ada', program = 'greet.py', fallback = 'stranger', saved = false }) {
  const start = { settings: null, shell: null, number: 1, printed: [], note: 'Nothing is set yet. Each box holds its own copy of the variables.' };
  const [s, setS] = useState(start);
  const show = held => (held == null ? <i>not set</i> : <code>"{held}"</code>);
  const act = {
    set: () => setS({ ...s, shell: value, note: `Only this terminal’s copy changed.${saved ? ' The computer’s settings did not.' : ''}` }),
    save: () => setS({ ...s, settings: value, note: s.shell === value ? 'The computer’s settings now have it too, for terminals started from now on.' : 'The computer’s settings changed. The terminal that is already open still has the copy it was given when it started.' }),
    run: () => setS({ ...s, printed: [...s.printed, `Hello, ${s.shell ?? fallback}`], note: s.shell == null ? `${program} got a copy without ${variable}, so it used "${fallback}".` : `${program} got a copy of this terminal’s variables, and found ${variable}.` }),
    restart: () => setS({ ...s, shell: s.settings, number: s.number + 1, note: s.settings == null ? 'A new terminal starts with a copy of the computer’s settings. They never had it, so it’s gone.' : 'A new terminal starts with a fresh copy of the computer’s settings, so now it has it.' }),
  };
  return (
    <div className="swe-fig">
      <div className="swe-copies">
        <div><h5>The computer’s settings</h5><p>{variable}: {show(s.settings)}</p></div>
        <span aria-hidden>copied when a terminal starts →</span>
        <div><h5>Terminal {s.number}</h5><p>{variable}: {show(s.shell)}</p></div>
        <span aria-hidden>copied when a program starts →</span>
        <div><h5>{program}</h5>{s.printed.length ? <p>printed <code>{s.printed.at(-1)}</code></p> : <p><i>not run yet</i></p>}</div>
      </div>
      <p className="swe-say" aria-live="polite">{s.note}</p>
      <div className="swe-controls">
        <button onClick={act.set}>Set it in this terminal</button>
        {saved && <button onClick={act.save}>Save it in the computer’s settings</button>}
        <button className="swe-main" onClick={act.run}>Run {program}</button>
        <button onClick={act.restart}>Restart the terminal</button>
        <button onClick={() => setS(start)}>Start again</button>
      </div>
    </div>
  );
}
