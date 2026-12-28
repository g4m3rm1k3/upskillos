// LessonPanel.jsx
// The current step: prose, the diffed target code, the explanation, and the step's checks.
// Prose/explanation go through MarkdownProse (the same renderer the
// courses use), so bold/inline-code/lists all behave as they do elsewhere.
import { useEffect, useMemo, useRef } from 'react';
import { Check } from 'lucide-react';
import MarkdownProse from '../../components/math/MarkdownProse.jsx';
import { KeyHint, expandKeyHints, lessonRef } from './keyHints.jsx';
import { isPracticeFile } from './providedFiles.js';
import { onDesktopApp } from '../../components/desktop-app/desktopApp.js';
import { askForStudio } from './askForStudio.js';
import DiffBlock from './DiffBlock.jsx';
import './LessonPanel.css';
import PredictionBox from './PredictionBox.jsx';
import LessonCompanions from './LessonCompanions.jsx';
import HintLadder from './HintLadder.jsx';
import FigureBlock from './FigureBlock.jsx';
import LessonBlock from './LessonBlock.jsx';
import LessonBox from './LessonBox.jsx';
import LessonPre from './LessonPre.jsx';
import { courseName, lessonName, lessonNumber } from './lessonPlace.js';
import { autoCards } from './autoCards.js';
import { BLOCK_SPLIT } from './hints.js';
import { checkEvidence, checksPassed } from './checkEvidence.js';
import { shownLabel } from './checks.js';

// MarkdownProse draws a full-width article. In the studio `ps-prose` (LessonPanel.css) sets the
// sizes for a panel, and gives each kind of thing its own colour, so the page can be scanned.
const PROSE = 'ps-prose';

export default function LessonPanel({
  lesson, lessons, stepIndex, step, currentContent, referencePreview = false,
  onPrev, onNext, onShowEditor, C,
  checkState, onCheck, canCheck, isStepDone, isStepFinished: finished = isStepDone, isLessonDone,
  onCreateProvided, providedError,
  continuationLabel, onContinue, seriesNote, seriesLessons,
  onSelectStep, onDefer, challengeStatus, isCovered, onCover, seriesLabel,
}) {
  const atFirst = stepIndex === 0;
  const body = useRef(null);
  useEffect(() => { if (body.current) body.current.scrollTop = 0; }, [step.id]);
  // {{key:…}} hints in the prose show keys in full until this lesson is past the one teaching them.
  const hintComponents = useMemo(() => {
    const current = lessonRef(lesson);
    return { pre: LessonPre, keyhint: (props) => <KeyHint id={props['data-id'] ?? props.dataId} current={current} C={C} /> };
  }, [lesson, C]);
  const atLast = stepIndex >= lesson.steps.length - 1;
  const hasChecks = step.checks?.length > 0;

  const challenges = lessons.flatMap(l => l.steps.flatMap((s, index) => s.optional ? [{ lesson: l, step: s, index }] : []));
  const checkableChallenges = challenges.filter(({ step: s }) => s.checks?.length);
  const teaching = lessons.flatMap(l => l.steps.filter(s => !s.optional));

  return (
    <div className="project-studio-lesson" style={{ display: 'flex', flexDirection: 'column', height: '100%', minWidth: 0, overflow: 'hidden', background: C.surface }}>
      {lesson.meta?.pedagogy === 'typed' && (
        <div style={{ padding: '8px 12px', fontSize: 12, borderBottom: `1px solid ${C.border}` }}>
          <p style={{ margin: '0 0 6px' }}>Material covered: {teaching.filter(s => isCovered?.(s.id)).length}/{teaching.length} steps.
            {' '}Challenge checks passed: {checkableChallenges.filter(({ step: s }) => challengeStatus?.(s.id) === 'passed').length}/{checkableChallenges.length}.</p>
          <details><summary>Practice to revisit · optional challenges</summary>
            {challenges.map(({ lesson: l, step: s, index }) => (
              <button key={s.id} onClick={() => onSelectStep?.(l.id, index)}
                style={{ display: 'block', margin: '5px 0', color: C.text, background: C.surface2, border: `1px solid ${C.border}`, textAlign: 'left' }}>
                {l.title}: {s.title} — {challengeStatus?.(s.id) || 'not attempted'}
              </button>
            ))}
          </details>
        </div>
      )}
      <div className="ps-lesson-body">
      {/* The lesson's steps: a row of numbers beside the editor, a list with titles when wide. */}
      <nav className="ps-steps" aria-label="Steps in this lesson">
        <p>Step <b>{stepIndex + 1}</b> of {lesson.steps.length}</p>
        <ol>
          {lesson.steps.map((s, i) => (
            <li key={s.id ?? i}><button
              className="ps-step"
              data-done={finished?.(s) || undefined}
              title={s.title}
              aria-label={`Step ${i + 1}: ${s.title}${finished?.(s) ? ' (done)' : ''}`}
              aria-current={i === stepIndex ? 'step' : undefined}
              onClick={() => onSelectStep?.(lesson.id, i)}
            >
              <span className="ps-step-mark">{finished?.(s) ? <Check size={13} strokeWidth={3} aria-hidden /> : i + 1}</span>
              <span className="ps-step-title">{s.title}</span>
            </button></li>
          ))}
        </ol>
      </nav>
      <div ref={body} className="ps-lesson-scroll"><div className="ps-lesson-column">
        {atFirst && (
          <header className="ps-lesson-title">
            <p>{seriesLabel && `${courseName(seriesLabel).name} · `}Lesson {lessonNumber(lesson, lessons)}</p>
            <h2>{lessonName(lesson)}</h2>
          </header>
        )}
        {atFirst && <LessonCompanions lesson={lesson} seriesLessons={seriesLessons} isStepDone={isStepDone} C={C} />}
        {atFirst && lesson.intro && <StepText text={lesson.intro} step={{ id: `${lesson.id}-intro` }} C={C} components={hintComponents} />}

        <h3 className="ps-step-heading"><span>{stepIndex + 1}</span> {step.title}</h3>

        {step.optional && <div style={{ padding: 10, border: `1px solid ${C.border}`, borderRadius: 6 }}>
          <strong>Optional challenge · {challengeStatus?.(step.id) || 'not attempted'}</strong>
          <p>Continue whenever you choose. Deferring does not mark this challenge as passed; return through Practice to revisit.</p>
          <button onClick={onDefer} style={navBtn(C, false)}>Defer and continue →</button>
        </div>}
        {step.edit && <p style={{ fontSize: 12, color: C.hint }}>Type in <code>{step.file}</code>. {step.edit.mode === 'append' ? 'Add the fragment at the end of the file.' : 'Replace the file contents with this small revision.'} Your editor is never filled for you.</p>}
        {lesson.meta?.reference === 'optional' && step.file && (
          <div style={{ padding: '6px 8px', marginBottom: 8, border: `1px solid ${C.border}`, borderRadius: 6, fontSize: 12, color: C.text }}>
            {step.provided ? `Create and read the supplied ${step.file}; no code edits in this step.` : `Edit ${step.file}; change only the lines described below.`}
          </div>
        )}

        {step.provided && (
          <div style={{ margin: '8px 0', fontSize: 12 }}>
            <button onClick={canCheck || onDesktopApp() ? onCreateProvided : askForStudio} disabled={onDesktopApp() && !canCheck}
              style={navBtn(C, onDesktopApp() && !canCheck, true)}>
              {lesson.meta?.starterLabel || (isPracticeFile(step.file) ? `Fresh copy of ${step.file}` : `Create provided ${step.file}`)}
            </button>
            {providedError && <p role="alert">{providedError}</p>}
          </div>
        )}


        {step.prose && (
          <StepText text={step.prose} step={step} C={C} components={hintComponents} />
        )}

        {step.target != null && (
          <>
            {referencePreview && <p style={{ fontSize: 12, color: C.hint }}>Lesson changes preview: compared with the previous guided code. Open a project in the desktop app to compare with your own file.</p>}
            {lesson.meta?.reference === 'optional' ? (
              <details style={{ margin: '8px 0', fontSize: 12 }}>
                <summary style={{ cursor: 'pointer', color: C.hint }}>Full reference file (optional)</summary>
                <DiffBlock current={currentContent} target={step.target} file={step.file} provided={step.provided} />
              </details>
            ) : <DiffBlock current={currentContent} target={step.target} file={step.file} provided={step.provided} />}
          </>
        )}

        {step.explain && (
          <StepText text={step.explain} step={step} C={C} components={hintComponents} />
        )}

        {hasChecks && (
          <ChecksBox step={step} state={checkState} onCheck={onCheck} canCheck={canCheck} C={C} />
        )}
        {lesson.meta?.pedagogy === 'typed' && !step.optional && <button onClick={onCover} style={navBtn(C, false)}>{isCovered?.(step.id) ? 'Material covered' : 'Mark material covered'}</button>}
        {atLast && seriesNote && <p style={{ fontSize: 12, color: C.hint }}>{seriesNote}</p>}
      </div></div>
      </div>

      <div style={{ padding: '8px 10px', borderTop: `1px solid ${C.border}` }}><div className="ps-lesson-nav">
        {onShowEditor && (step.file || hasChecks) && <button onClick={onShowEditor} style={navBtn(C, false)}>{step.file ? `Work on ${step.file.split('/').pop()}` : 'Work beside the lesson'}</button>}
        <button onClick={onPrev} disabled={atFirst} style={navBtn(C, atFirst)}>← Back</button>
        {atLast && continuationLabel
          ? <button onClick={onContinue} style={navBtn(C, false, true)}>{continuationLabel} →</button>
          : <button onClick={onNext} disabled={atLast} style={navBtn(C, atLast, true)}>Next step →</button>}
      </div></div>
    </div>
  );
}

// Step prose with its prediction checkpoints (```predict fences), hint ladders (```hints
// fences) and interactive figures (```figure fences) in the places they were written.
function StepText({ text, step, C, components }) {
  // Sections the lesson marks in words ("**Build:** …", "### The story so far") are drawn as cards
  // (autoCards.js). Only the drawing changes: the lesson's parsed text, which checks and lints
  // read, stays as written.
  const { marked, cards } = useMemo(() => {
    const found = [];
    return { marked: autoCards(text, found, (i) => `@@auto-${i}@@`), cards: found };
  }, [text]);
  const parts = marked.split(BLOCK_SPLIT);
  const out = [];
  for (let i = 0; i < parts.length; i += 3) {
    if (parts[i].trim()) out.push(<MarkdownProse key={i} text={expandKeyHints(parts[i])} className={PROSE} components={components} />);
    if (i + 2 >= parts.length) break;
    const kind = parts[i + 1];
    const index = Number(parts[i + 2]);
    const id = `${step.id}-${kind}-${index}`;
    if (kind === 'predict' && step.predictions?.[index]) {
      out.push(<PredictionBox key={id} id={id} prediction={step.predictions[index]} C={C} proseClass={PROSE} />);
    } else if (kind === 'hints' && step.hints?.[index]) {
      out.push(<HintLadder key={id} id={id} hints={step.hints[index]} C={C} proseClass={PROSE} />);
    } else if (kind === 'figure' && step.figures?.[index]) {
      out.push(<FigureBlock key={id} figure={step.figures[index]} proseClass={PROSE} />);
    } else if (kind === 'block' && step.blocks?.[index]) {
      out.push(<LessonBlock key={id} id={id} block={step.blocks[index]} C={C} proseClass={PROSE} components={components} />);
    } else if (kind === 'auto' && cards[index]) {
      out.push(<LessonBlock key={id} id={id} block={cards[index]} C={C} proseClass={PROSE} components={components} />);
    }
  }
  return out;
}

function ChecksBox({ step, state, onCheck, canCheck, C }) {
  const running = state?.running;
  // In a browser the button is live and offers the app; in the app it waits for a project folder.
  const blocked = running || (onDesktopApp() && !canCheck);
  const results = state?.results;
  const allPass = checksPassed(step.checks, results);

  return (
    <LessonBox kind={allPass ? 'expected' : 'turn'} label={allPass ? 'Listed checks passed' : 'When you have done this step'}
      aside={<button
        className="ps-check-button"
        onClick={canCheck ? onCheck : askForStudio}
        disabled={blocked}
        title={canCheck ? 'Look at your project folder and check this step' : 'Checks run in the desktop app'}
      >
        {running ? 'Checking…' : 'Check my work'}
      </button>}>
      <ul className="ps-checks">
        {step.checks.map((check, i) => {
          const r = results?.[i];
          const mark = !r || r.skipped ? '○' : r.pass ? '✓' : '✗';
          const color = !r || r.skipped ? C.hint : r.pass ? C.teal : C.red ?? '#ef4444';
          return (
            <li key={i}>
              <span style={{ color, fontWeight: 700, display: 'inline-block', width: 16 }}>{mark}</span>
              <span title={shownLabel(check) === check.label ? undefined : check.label}><MarkdownInline text={shownLabel(check)} /></span>
              {r?.skipped && <span style={{ color: C.hint }}> (not checked on this computer)</span>}
              {r && !r.pass && r.detail && (
                <pre style={{ margin: '4px 0 2px 16px', padding: '6px 8px', fontSize: 11, lineHeight: 1.45, whiteSpace: 'pre-wrap', wordBreak: 'break-word', background: C.surface2, borderRadius: 5, color: C.text }}>
                  {r.detail}
                </pre>
              )}
              {r && !r.pass && check.hint && shownLabel(check) === check.label && (
                <div style={{ margin: '2px 0 0 16px', color: C.hint }}>{check.hint}</div>
              )}
            </li>
          );
        })}
      </ul>
      {state?.error && <p className="ps-check-error">{state.error}</p>}
      <details className="ps-check-about">
        <summary>What these checks establish</summary>
        {checkEvidence(step.checks).map(text => <p key={text}>{text}</p>)}
      </details>
    </LessonBox>
  );
}

// Check labels use `backticks` for commands; render just that, without a full Markdown pass.
function MarkdownInline({ text }) {
  const parts = String(text).split(/(`[^`]+`)/g);
  return (
    <span>
      {parts.map((p, i) => (p.startsWith('`') && p.endsWith('`') && p.length > 1
        ? <code key={i}>{p.slice(1, -1)}</code>
        : <span key={i}>{p}</span>))}
    </span>
  );
}

function navBtn(C, disabled, primary) {
  return {
    flex: 1,
    fontSize: 12,
    fontWeight: 600,
    padding: '6px 10px',
    borderRadius: 6,
    cursor: disabled ? 'default' : 'pointer',
    border: primary ? 'none' : `1px solid ${C.border}`,
    background: primary ? C.teal : 'transparent',
    color: primary ? 'var(--app-on-accent)' : C.text,
    opacity: disabled ? 0.35 : 1,
  };
}
