import { useState } from 'react';
import { useSolvedChallenges } from '../../../components/notebooks/useSolvedChallenges.js';
import { useLabDraft, useLabSolved } from '../../../hooks/useLabProgress.js';
import { PRACTICES } from '../practices.js';
import { runCheck } from './checkProgram.js';
import PLCLadderSim from './PLCLadderSim.jsx';
import { parseProgram } from './rungText.js';

const button = 'rounded border border-app-line-strong px-3 py-1.5 text-sm text-app-text hover:bg-app-sunk';

const HELP = [
  ['XIC(A)', 'passes power while A is 1'],
  ['XIO(A)', 'passes power while A is 0'],
  ['[XIC(A),XIC(B)]', 'a branch: power gets through if either path lets it'],
  ['OTE(Y)', 'Y is 1 while power reaches it, and 0 when not'],
  ['OTL(Y)  OTU(Y)', 'latch Y to 1, or unlatch it to 0; without power they do nothing'],
  ['TON(T1,2000)  TOF(T1,2000)', 'timers, in milliseconds; read T1.DN, T1.TT or T1.ACC'],
  ['CTU(C1,5)  RES(C1)', 'count up to 5; set the count back to 0'],
  ['EQU NEQ GRT GEQ LES LEQ', 'compare two numbers, as in GRT(LEVEL,80)'],
  ['MOV(A,Y)  ADD(A,B,Y)', 'put A, or A + B, in Y; also SUB, MUL and DIV'],
];

function Check({ text, hint, result }) {
  const [isHintShown, setIsHintShown] = useState(false);
  const isPassed = result?.passed;
  return (
    <li>
      {isPassed && <span className="font-bold text-app-ok">✓ </span>}
      {result && !isPassed && <span className="font-bold text-app-error">✗ </span>}
      {!result && <span className="text-app-muted">○ </span>}
      {text}
      {!isPassed && (isHintShown
        ? <p className="mt-1 pl-5 text-app-muted">{hint}</p>
        : <button type="button" onClick={() => setIsHintShown(true)} className="ml-2 text-xs text-app-accent underline">Hint</button>)}
      {result && !isPassed && (
        <ol className="mt-1 space-y-0.5 pl-5 font-mono text-xs">
          {result.story.map(({ did, wrong }, i) => (
            <li key={i} className={wrong.length ? 'text-app-error' : 'text-app-muted'}>{did}: {wrong.join('; ') || 'right'}</li>
          ))}
        </ol>
      )}
    </li>
  );
}

/** A ladder program for the learner to write, run and have checked. `practice` is a key of PRACTICES. */
export default function PLCLadderPractice({ params = {} }) {
  const practice = PRACTICES[params.practice];
  const [draft, setDraft, resetDraft] = useLabDraft('plc-lab', params.practice, practice.start);
  // The answer is shown in place of the learner's rungs, which stay saved.
  const [isAnswerShown, setIsAnswerShown] = useState(false);
  const source = isAnswerShown ? practice.solution : draft;
  const [plc, setPlc] = useState(() => ({ program: parseProgram(practice.start, practice.tags).program, loads: 0 }));
  const [error, setError] = useState(null);
  const [results, setResults] = useState([]);
  // Solved in the lab or in a lesson: a ✓ in either shows in both.
  const lesson = useSolvedChallenges(), lab = useLabSolved('plc-lab');
  const lessonId = `practice:plc-${params.practice}`;
  const wasSolved = lesson.isSolved(lessonId) || lab.isSolved(params.practice);


  /** Puts the rungs in the PLC. With an error the old program keeps running, as it does in a real one. */
  const load = (text) => {
    const { program, error: problem } = parseProgram(text, practice.tags);
    if (program) setPlc({ program, loads: plc.loads + 1 });
    setError(problem);
    setResults([]);
    return program;
  };
  const check = () => {
    const program = load(source);
    if (!program) return;
    const checked = practice.checks.map(item => runCheck(program, practice.tags, item));
    setResults(checked);
    if (isAnswerShown || !checked.every(result => result.passed)) return;
    if (!lesson.isSolved(lessonId)) lesson.markSolved(lessonId);
    lab.markSolved(params.practice);
  };
  const toggleAnswer = () => {
    load(isAnswerShown ? draft : practice.solution);
    setIsAnswerShown(!isAnswerShown);
  };
  const startAgain = () => {
    resetDraft();
    setIsAnswerShown(false);
    setPlc({ program: parseProgram(practice.start, practice.tags).program, loads: plc.loads + 1 });
    setError(null);
    setResults([]);
  };

  const isDone = results.length > 0 && results.every(result => result.passed);
  return (
    <div className="space-y-3 text-sm text-app-text">
      <section aria-label="Practice" className="space-y-3 rounded-lg border border-app-line bg-app-panel p-4">
        <div className="flex items-center justify-between gap-3">
          <strong>{practice.title}</strong>
          {((isDone && !isAnswerShown) || wasSolved) && <span className="text-xs font-bold text-app-ok">✓ Solved</span>}
        </div>
        <p className="leading-relaxed">{practice.task}</p>
        <textarea
          aria-label="Rungs" spellCheck={false} value={source} readOnly={isAnswerShown} onChange={event => setDraft(event.target.value)}
          rows={Math.max(5, source.split('\n').length + 1)}
          className="w-full rounded border border-app-line-strong bg-app-bg p-3 font-mono text-sm leading-relaxed text-app-text"
        />
        {error && <p role="alert" className="text-app-error">{error}</p>}
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={check} className="rounded bg-app-accent px-3 py-1.5 text-sm font-bold text-app-on-accent">Check</button>
          <button type="button" onClick={() => load(source)} className={button}>Load and run</button>
          <button type="button" onClick={startAgain} className={button}>Start again</button>
          <button type="button" onClick={toggleAnswer} className={button}>{isAnswerShown ? 'Back to my program' : 'Show a solution'}</button>
        </div>
        <ul className="space-y-2" aria-label="Checks" aria-live="polite">
          {practice.checks.map(({ text, hint }, i) => <Check key={text} text={text} hint={hint} result={results[i]} />)}
        </ul>
        <details>
          <summary className="cursor-pointer text-app-muted">How to write a rung</summary>
          <p className="my-2 text-app-muted">Write the instructions from left to right and end the rung with a semicolon. Logix software uses the same text when you edit a rung by typing.</p>
          <dl className="grid gap-x-4 gap-y-1 sm:grid-cols-[max-content_1fr]">
            {HELP.map(([code, meaning]) => (
              <div key={code} className="contents"><dt className="font-mono">{code}</dt><dd className="text-app-muted">{meaning}</dd></div>
            ))}
          </dl>
        </details>
      </section>
      {plc.program && <PLCLadderSim key={plc.loads} params={{ ...practice, program: plc.program, title: 'Your program, running' }} />}
    </div>
  );
}
