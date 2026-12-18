import { useEffect, useState } from 'react';
import { chartColor } from '../../../utils/themeTokens';
import { createTags, readValue, runScan, withValue } from './ladder.js';
import { parseProgram } from './rungText.js';

const OUTPUTS = ['MOTOR_FWD', 'CONVEYOR', 'ALARM_LIGHT'];
const SWITCHES = { LIMIT_SW_1: 1, LIMIT_SW_2: 0, PHOTO_EYE: 1, E_STOP_OK: 1 };
const RUNGS = `XIC(E_STOP_OK)XIC(LIMIT_SW_1)XIC(PHOTO_EYE)OTE(MOTOR_FWD);
XIC(MOTOR_FWD)OTE(CONVEYOR);
XIO(LIMIT_SW_2)OTE(ALARM_LIGHT);`;
const DECLARED = Object.fromEntries([...Object.keys(SWITCHES), ...OUTPUTS].map(name => [name, { type: 'BOOL' }]));
const { program } = parseProgram(RUNGS, DECLARED);

const PHASES = [
  { name: 'Input scan', hue: 'blue', text: 'The CPU copies every input terminal into the input table. The program will read the table, not the terminals.' },
  { name: 'Program scan', hue: 'green', text: 'The rungs run from top to bottom. They read the input table and write the output table. The output terminals have not changed yet.' },
  { name: 'Output scan', hue: 'orange', text: 'The CPU copies the output table to the output terminals. Now the machine moves.' },
  { name: 'Housekeeping', hue: 'purple', text: 'The CPU answers the operator screen, restarts the watchdog timer and checks itself. Then the next scan begins.' },
];
const PHASE_MS = 2000;

function runProgram(tables) {
  const before = Object.entries(tables).reduce((tags, [name, value]) => withValue(tags, name, value), createTags(DECLARED));
  const { tags } = runScan(program, before, 0);
  return Object.fromEntries(OUTPUTS.map(name => [name, readValue(tags, name)]));
}

/** Does the work of a phase: each one reads the table the one before it wrote. */
function enterPhase(state, phase) {
  if (phase === 0) return { ...state, phase, scan: state.scan + 1, inputTable: state.terminals };
  if (phase === 1) return { ...state, phase, outputTable: runProgram({ ...state.inputTable, ...state.outputTable }) };
  if (phase === 2) return { ...state, phase, outputs: state.outputTable };
  return { ...state, phase };
}

const ALL_OFF = Object.fromEntries(OUTPUTS.map(name => [name, 0]));
const START = enterPhase({ terminals: SWITCHES, outputTable: ALL_OFF, outputs: ALL_OFF, scan: 0 }, 0);

const button = 'rounded border border-app-line-strong px-3 py-1 text-xs text-app-text hover:bg-app-sunk';

function Table({ title, values, highlight, onToggle }) {
  return (
    <section aria-label={title} className="rounded-lg border-2 bg-app-panel p-3" style={{ borderColor: highlight ?? 'var(--app-line)' }}>
      <h4 className="mb-2 text-xs font-bold">{title}</h4>
      <ul className="space-y-1 font-mono text-xs">
        {Object.entries(values).map(([name, value]) => (
          <li key={name}>
            {onToggle ? (
              <button type="button" aria-pressed={value === 1} onClick={() => onToggle(name)} className="flex w-full justify-between rounded border border-app-line-strong px-2 py-1 hover:bg-app-sunk">
                {name} <strong>{value}</strong>
              </button>
            ) : (
              <span className="flex justify-between border border-transparent px-2 py-1">{name} <strong className={value ? 'text-app-ok' : 'text-app-muted'}>{value}</strong></span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The scan in slow motion: flip an input terminal and follow it through the tables to an output. */
export default function PLCScanCycleViz() {
  const [state, setState] = useState(START);
  const [isRunning, setIsRunning] = useState(true);
  const { phase: current, terminals, inputTable } = state;
  const next = () => setState(old => enterPhase(old, (old.phase + 1) % PHASES.length));
  const toggle = name => setState(old => ({ ...old, terminals: { ...old.terminals, [name]: 1 - old.terminals[name] } }));

  useEffect(() => {
    if (!isRunning) return undefined;
    const id = setInterval(next, PHASE_MS);
    return () => clearInterval(id);
  }, [isRunning]);

  const waiting = Object.keys(terminals).filter(name => terminals[name] !== inputTable[name]);
  const highlight = phase => (phase === current ? chartColor(PHASES[phase].hue) : undefined);

  return (
    <div className="overflow-hidden rounded-xl border border-app-line bg-app-bg text-sm text-app-text">
      <div className="flex flex-wrap items-center gap-2 border-b border-app-line bg-app-panel px-4 py-2">
        <strong>One scan, in slow motion</strong>
        <span className="mr-auto text-xs text-app-muted">scan {state.scan}; a real one takes a few milliseconds</span>
        {!isRunning && <button type="button" onClick={next} className={button}>Next phase</button>}
        <button type="button" onClick={() => setIsRunning(!isRunning)} className={button}>{isRunning ? 'Pause' : 'Run'}</button>
      </div>
      <div className="space-y-4 p-4">
        <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {PHASES.map(({ name }, i) => (
            <li key={name} aria-current={i === current ? 'step' : undefined} style={{ borderColor: highlight(i) }}
              className={`border-t-4 border-app-line pt-1 text-xs ${i === current ? 'font-bold' : 'text-app-muted'}`}>{i + 1}. {name}</li>
          ))}
        </ol>
        <p className="min-h-10">{PHASES[current].text}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Table title="Input terminals: click to change" values={terminals} onToggle={toggle} />
          <Table title="Input table" values={inputTable} highlight={highlight(0)} />
          <Table title="Output table" values={state.outputTable} highlight={highlight(1)} />
          <Table title="Output terminals" values={state.outputs} highlight={highlight(2)} />
        </div>
        <pre className="overflow-x-auto rounded border border-app-line bg-app-sunk p-3 font-mono text-xs" style={{ borderColor: highlight(1) }}>{RUNGS}</pre>
        <p className="min-h-10 text-app-muted">
          {waiting.length
            ? `${waiting.join(' and ')} changed at the terminal. The program will not see it before the next input scan.`
            : 'Change an input during the program scan, and watch how long it takes to reach an output.'}
        </p>
      </div>
    </div>
  );
}
