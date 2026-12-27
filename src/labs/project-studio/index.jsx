// Project Studio — an IDE-shaped lab for building a real, multi-file
// project one small step at a time.
//
// Unlike the notebook components (PySideNotebook and friends), nothing
// here is ephemeral: files live in a folder the learner picked, code runs
// from that folder (so cross-file imports resolve), and the project
// outlives the app. That's what makes it possible to build something
// worth open-sourcing rather than a throwaway snippet.
//
// The panes: a file tree, an editor over the real files, the lesson, and below the editor
// a real terminal in the project folder plus the output of the Run button. A step can carry
// checks ("Check my work"), run against the real folder by desktop/app/project-checks.cjs.
//
// Running needs the desktop app — it needs real filesystem and real process access. In a
// browser tab the lessons can still be read, and followed in your own editor and terminal.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useThemeColors } from '../../hooks/useThemeColors';
import { useGlobalTheme } from '../../context/ThemeContext.jsx';
import { useProjectFs } from './useProjectFs.js';
import { askForStudio } from './askForStudio.js';
import { useStudioFiles } from './useStudioFiles.js';
import { TRACKS, TRACK_KEYS, trackTitle, getSupportFiles } from './trackLoader.js';
import { createProvidedFiles, isPracticeFile } from './providedFiles.js';
import FileTree from './FileTree.jsx';
import StudioPanes from './StudioPanes.jsx';
import StudioHeader from './StudioHeader.jsx';
import { studioSeries, nextSeriesLesson, projectKeyFor } from './series.js';
import { useDrafts, draftSupportFiles } from './drafts.js';
import { usePrivateLessons, privateSupportFiles } from './privateLessons.js';
import { SCRAP, scrapSupportFiles } from './scrapLoader.js';
import EditorPane from './EditorPane.jsx';
import LessonPanel from './LessonPanel.jsx';
import { withTypedDiffTargets } from './typedDiffTargets.js';
import OutputPanel from './OutputPanel.jsx';
import TerminalPanel from './TerminalPanel.jsx';
import CppProjectRuntime from './CppProjectRuntime.jsx';
import { canTrace, handOffToCodeLens, inlineLocalHeaders, traceLang } from './codeLensHandoff.js';
import { useProgress } from './progress.js';
import { checksPassed, checkRevision } from './checkEvidence.js';
import { useEntryLink } from '../../utils/entryLinks.js';

const SERIES = studioSeries(TRACKS, TRACK_KEYS, trackTitle);
// Lessons pasted into scrap/ (scrapLoader.js) come after the built-in series, kept apart from them.
const BASE_TRACKS = { ...TRACKS, ...SCRAP.tracks };
const BASE_SERIES = [...SERIES, ...SCRAP.series];

export default function ProjectStudio() {
  const C = useThemeColors();
  const { themeStyles } = useGlobalTheme();
  const monacoTheme = themeStyles?.monaco || (C.dark ? 'open-calc-dark' : 'open-calc-light');
  const progress = useProgress();
  // Lessons from the drafts folder on this computer (drafts.js) join the built-in ones.
  const drafts = useDrafts();
  // Private lessons (privateLessons.js): folders on this computer, each a course of its own.
  const privateLessons = usePrivateLessons();
  const tracks = useMemo(() => ({ ...BASE_TRACKS, ...drafts.tracks, ...privateLessons.tracks }), [drafts.tracks, privateLessons.tracks]);
  const allSeries = useMemo(() => [...BASE_SERIES, ...(drafts.series ? [drafts.series] : []), ...privateLessons.series], [drafts.series, privateLessons.series]);
  const supportFiles = useCallback((track, names) => (privateLessons.tracks[track] ? privateSupportFiles(privateLessons, track, names) : drafts.tracks[track] ? draftSupportFiles(drafts, track, names) : SCRAP.tracks[track] ? scrapSupportFiles(track, names) : getSupportFiles(track, names)), [drafts, privateLessons]);
  // The position saved last time, before this visit starts saving over it: drafts load a moment
  // after the page, and a saved draft lesson is reopened once they have.
  const savedPosition = useRef(progress.position);

  // With no saved position, open the recommended series' first chapter rather than whichever
  // track happens to sort first.
  const [trackKey, setTrackKey] = useState(() => (BASE_TRACKS[progress.position.trackKey]
    ? progress.position.trackKey
    : SERIES.find(item => item.recommended)?.chapters[0]?.key ?? TRACK_KEYS[0] ?? null));
  const lessons = useMemo(() => withTypedDiffTargets(trackKey ? tracks[trackKey] ?? [] : []), [trackKey, tracks]);
  const [lessonId, setLessonId] = useState(() => progress.position.lessonId ?? lessons[0]?.id ?? null);
  const lesson = useMemo(() => lessons.find((l) => l.id === lessonId) ?? lessons[0], [lessons, lessonId]);
  // Which folder this lesson works in: its own `project:`, its series' shared folder, or its track's.
  const projectKey = projectKeyFor(allSeries, trackKey, lesson);
  const fs = useProjectFs(projectKey);
  const [stepIndex, setStepIndex] = useState(() => Math.max(0, progress.position.stepIndex ?? 0));
  const step = lesson?.steps?.[Math.min(stepIndex, (lesson?.steps?.length ?? 1) - 1)] ?? null;

  // Remember where the learner is, so reopening the lab lands on the same step.
  useEffect(() => {
    if (lesson) progress.savePosition({ trackKey, lessonId: lesson.id, stepIndex });
  }, [trackKey, lesson, stepIndex, progress.savePosition]);

  const [providedError, setProvidedError] = useState(null);
  const [checkStates, setCheckStates] = useState({}); // stepId -> { running, results, error }
  // Monaco or Neovim (EditorPane.jsx). Both edit the files on disk, so this only picks the pane.
  const [editorKind, setEditorKind] = useState(() => {
    try { return localStorage.getItem('project-studio:editor') === 'nvim' ? 'nvim' : 'monaco'; } catch { return 'monaco'; }
  });
  const {
    openFiles, activeFile, setActiveFile, buffers, saving, conflict,
    openFile, closeFile, editFile, reloadFromDisk, overwriteDisk, flushActive, flushProject,
    newFile, newFolder, deleteEntry, renameFile,
  } = useStudioFiles({ fs, projectKey, trackKey, stepFile: step?.file, editorKind, onError: setProvidedError });
  // A new project folder means the previous folder's check results no longer apply.
  useEffect(() => { setCheckStates({}); }, [fs.root, trackKey, projectKey]);

  const [output, setOutput] = useState([]);
  const [running, setRunning] = useState(false);
  const runIdRef = useRef(null);
  const stopRequestedRef = useRef(false);
  const earlyOutputRef = useRef([]);
  const startingRunRef = useRef(false);

  const [bottomTab, setBottomTab] = useState('terminal');
  const [bottomHeight, setBottomHeight] = useState(260);
  // Closed, the terminal and output are one thin bar. The shell keeps running either way.
  const [bottomOpen, setBottomOpen] = useState(() => {
    try { return localStorage.getItem('project-studio:terminal-open') === 'true'; } catch { return false; }
  });
  useEffect(() => { try { localStorage.setItem('project-studio:terminal-open', String(bottomOpen)); } catch {} }, [bottomOpen]);
  const [explorerVisible, setExplorerVisible] = useState(() => {
    try { return localStorage.getItem('project-studio:explorer-visible') !== 'false'; } catch { return true; }
  });
  const [wide, setWide] = useState(() => {
    try { return localStorage.getItem('project-studio:lesson-wide') === 'true'; } catch { return false; }
  });
  useEffect(() => { try { localStorage.setItem('project-studio:lesson-wide', String(wide)); } catch {} }, [wide]);
  useEffect(() => { try { localStorage.setItem('project-studio:explorer-visible', String(explorerVisible)); } catch {} }, [explorerVisible]);
  useEffect(() => { try { localStorage.setItem('project-studio:editor', editorKind); } catch {} }, [editorKind]);

  const createProvided = useCallback(async () => {
    if (!step?.provided || !fs.root) return;
    setProvidedError(null);
    try {
      if (!(await flushActive())) throw new Error('Resolve the open file conflict before creating the provided file.');
      if (isPracticeFile(step.file)) {
        const result = await fs.writeFile(step.file, `${step.target}\n`);
        if (!result.ok) throw new Error(result.reason || `Could not create ${step.file}.`);
      } else {
        await createProvidedFiles(fs.api, [
          ...supportFiles(trackKey, lesson.meta.support),
          { file: step.file, content: step.target, preserveExisting: Boolean(lesson.meta.support) },
        ]);
      }
      await reloadFromDisk(step.file);
      await fs.refresh();
    } catch (error) {
      setProvidedError(error.message);
    }
  }, [step, fs, flushActive, reloadFromDisk, trackKey, lesson, supportFiles]);

  useEffect(() => { setProvidedError(null); }, [step?.id, fs.root]);

  // ── run ──────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!fs.available) return;
    const unsub = window.openCalcDesktop.onScriptOutput((evt) => {
      if (!runIdRef.current) { if (startingRunRef.current) earlyOutputRef.current.push(evt); return; }
      if (evt.runId !== runIdRef.current) return;
      if (evt.stream === 'exit') {
        setRunning(false);
        setOutput((prev) => [...prev, { stream: 'meta', text: `\n[process exited with code ${evt.code}]` }]);
        return;
      }
      setOutput((prev) => [...prev, evt]);
    });
    return unsub;
  }, [fs.available]);

  const runProject = useCallback(async () => {
    if (!lesson) return;
    if (!(await flushActive())) return;
    const target = lesson.run || step?.file;
    if (!target) return;

    setBottomTab('output');
    setBottomOpen(true);
    setOutput([]);
    setRunning(true);
    runIdRef.current = null;
    startingRunRef.current = true;
    earlyOutputRef.current = [];
    stopRequestedRef.current = false;
    if (lesson.meta.support) {
      try {
        await createProvidedFiles(fs.api, supportFiles(trackKey, lesson.meta.support));
        await fs.refresh();
      } catch (error) {
        setOutput([{ stream: 'stderr', text: error.message }]);
        setRunning(false);
        startingRunRef.current = false;
        return;
      }
    }
    let res;
    try { res = await fs.run(lesson.runtime || 'python', target); }
    catch (error) { res = { ok: false, reason: error.message }; }
    startingRunRef.current = false;
    if (!res.ok) {
      const reason = lesson.runtime === 'cpp' && res.reason?.includes('isn\'t supported')
        ? 'This desktop process does not have the C++ project runner loaded. Save your work, fully close UpSkillOS, and restart the desktop app from the updated source (npm run desktop:dev). An older installed build needs an updated desktop build; refreshing the page will not update its runner.'
        : res.reason || 'Failed to run.';
      setOutput([{ stream: 'stderr', text: reason }]);
      setRunning(false);
      return;
    }
    runIdRef.current = res.runId;
    const early = earlyOutputRef.current.filter(evt => evt.runId === res.runId);
    earlyOutputRef.current = [];
    // `console: true` in a lesson's frontmatter: a terminal program whose output appears here,
    // not a game in its own window.
    const launched = lesson.meta.console === 'true' ? 'Program started. Its output appears below.\n'
      : lesson.runtime === 'cpp' ? 'Game launched in a separate window. Use Escape in the game or Stop here to close it.\n'
      : 'Project launched.\n';
    setOutput(prev => [...prev, { stream: 'meta', text: launched },
      ...early.map(evt => evt.stream === 'exit' ? { stream: 'meta', text: `\n[process exited with code ${evt.code}]` } : evt)]);
    if (early.some(evt => evt.stream === 'exit')) setRunning(false);
    if (stopRequestedRef.current) await window.openCalcDesktop.stopRun(res.runId);
  }, [lesson, step, fs, flushActive, trackKey]);

  // Step through the active C++ file in CodeLens: every line's variables, the call stack and
  // the heap. Project Studio keeps its place (progress.js), and CodeLens's Back returns here.
  const navigate = useNavigate();
  const traceInCodeLens = useCallback(async () => {
    if (!activeFile || !(await flushActive())) return;
    const read = async (rel) => {
      const res = await fs.api?.read(rel);
      return res?.ok && !res.missing ? res.content : null;
    };
    const lang = traceLang(activeFile);
    const source = buffers[activeFile] ?? '';
    const code = lang === 'cpp' ? await inlineLocalHeaders(source, activeFile, read) : source;
    handOffToCodeLens(code, { lang });
    navigate('/codelens');
  }, [activeFile, buffers, flushActive, fs, navigate]);

  const stopProject = useCallback(async () => {
    stopRequestedRef.current = true;
    if (!runIdRef.current) {
      setOutput(prev => [...prev, { stream: 'meta', text: 'Stop requested; waiting for the build to finish.\n' }]);
      return;
    }
    const result = await window.openCalcDesktop.stopRun(runIdRef.current);
    if (!result?.ok) {
      setOutput(prev => [...prev, { stream: 'stderr', text: 'Could not stop this process. Close the game window or fully close the desktop app.\n' }]);
    }
  }, []);

  // ── checks ───────────────────────────────────────────────────────────────
  const runChecks = useCallback(async () => {
    if (!step?.checks?.length || !fs.available) return;
    const id = step.id;
    setCheckStates((prev) => ({ ...prev, [id]: { ...prev[id], running: true, error: null } }));
    if (!(await flushActive())) {
      setCheckStates((prev) => ({ ...prev, [id]: { ...prev[id], running: false, error: 'A file changed on disk while it was open here. Choose which version to keep (above), then check again.' } }));
      return;
    }
    const res = await fs.api.check(step.checks);
    fs.refresh();
    if (!res?.ok) {
      setCheckStates((prev) => ({ ...prev, [id]: { running: false, results: null, error: res?.reason || 'The checks could not run.' } }));
      return;
    }
    setCheckStates((prev) => ({ ...prev, [id]: { running: false, results: res.results, error: null } }));
    const passed = checksPassed(step.checks, res.results);
    // Every check skipped on this computer is neither a pass nor a failure: leave the record alone.
    if (!passed && res.results.every(r => r.skipped)) return;
    const proof = { root: fs.root, rev: checkRevision(step.checks) };
    if (step.optional) progress.setChallenge(id, passed ? 'passed' : 'needs practice', proof);
    else if (passed) progress.markDone(id, proof);
    else progress.clearDone(id);
  }, [step, fs, flushActive, progress.markDone, progress.clearDone, progress.setChallenge]);

  // Done means passed in the folder that is open now, against the lesson's current checks.
  const isStepDone = useCallback((s) => (s.checks?.length && progress.isDone(s.id) ? progress.isDone(s.id, { root: fs.root, rev: checkRevision(s.checks) }) : false), [progress, fs.root]);
  // The green mark in the step list. A step with checks needs them to pass; a step that is only
  // read is finished once the learner has moved on from it, since nothing else could ever mark it.
  const isStepFinished = useCallback((s) => (s.checks?.length ? isStepDone(s) : !!progress.isCovered?.(s.id)), [isStepDone, progress.isCovered]);
  const isLessonDone = useCallback((l) => {
    const checked = l.steps.filter((s) => !s.optional && s.checks?.length);
    return checked.length > 0 && checked.every(isStepDone);
  }, [isStepDone]);
  // In the course picker, another course's lesson counts as done wherever it was passed: only the
  // open course's folder is known here.
  const pickerLessonDone = useCallback((l, inSeries) => {
    if (inSeries.chapters.some(chapter => chapter.key === trackKey)) return isLessonDone(l);
    const checked = l.steps.filter((s) => !s.optional && s.checks?.length);
    return checked.length > 0 && checked.every(s => progress.isDone(s.id));
  }, [isLessonDone, progress.isDone, trackKey]);

  // Dragging the bar between the editor and the terminal.
  const startResize = useCallback((e) => {
    e.preventDefault();
    const startY = e.clientY;
    const startH = bottomHeight;
    const move = (ev) => setBottomHeight(Math.min(Math.max(120, startH + (startY - ev.clientY)), 700));
    const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  }, [bottomHeight]);

  const selectTrack = useCallback(async (key, id) => {
    if (!(await flushProject())) return;
    if (running) { await stopProject(); if (startingRunRef.current) return; }
    setTrackKey(key); setLessonId(id ?? tracks[key][0]?.id); setStepIndex(0);
  }, [flushProject, running, stopProject, tracks]);
  // Opened from the course picker: another lesson of this chapter, or one anywhere else.
  const openLesson = useCallback((key, id) => {
    if (key !== trackKey) void selectTrack(key, id);
    else { setLessonId(id); setStepIndex(0); }
  }, [trackKey, selectTrack]);
  // Reopen a saved draft lesson once the drafts have loaded, and leave a draft chapter whose
  // files have gone from the folder.
  const restoredDraft = useRef(false);
  useEffect(() => {
    const saved = savedPosition.current;
    if (!restoredDraft.current && drafts.series) {
      restoredDraft.current = true;
      if (saved.trackKey && drafts.tracks[saved.trackKey] && saved.trackKey !== trackKey) {
        setTrackKey(saved.trackKey); setLessonId(saved.lessonId); setStepIndex(Math.max(0, saved.stepIndex ?? 0));
        return;
      }
    }
    if (trackKey && !tracks[trackKey]) {
      const fallback = SERIES.find(item => item.recommended)?.chapters[0]?.key ?? TRACK_KEYS[0] ?? null;
      setTrackKey(fallback); setLessonId(fallback ? TRACKS[fallback][0]?.id : null); setStepIndex(0);
    }
  }, [drafts, tracks, trackKey]);
  const restoredPrivate = useRef(false);
  useEffect(() => {
    const saved = savedPosition.current;
    if (restoredPrivate.current || !privateLessons.series.length) return;
    restoredPrivate.current = true;
    if (saved.trackKey && privateLessons.tracks[saved.trackKey] && saved.trackKey !== trackKey) {
      setTrackKey(saved.trackKey); setLessonId(saved.lessonId); setStepIndex(Math.max(0, saved.stepIndex ?? 0));
    }
  }, [privateLessons, trackKey]);
  useEntryLink('project-studio', search => {
    const query = new URLSearchParams(search), requested = query.get('track'), lesson = query.get('lesson');
    // Use the normal switch path so unsaved files and running processes stay protected.
    if (requested && Object.hasOwn(tracks, requested)) void selectTrack(requested, tracks[requested].find(item => item.id === lesson)?.id);
  });
  const pickProject = useCallback(async () => {
    if (!(await flushProject())) return;
    if (running) { await stopProject(); if (startingRunRef.current) return; }
    await fs.pick();
  }, [flushProject, running, stopProject, fs]);
  const goPrev = useCallback(() => setStepIndex((i) => Math.max(0, i - 1)), []);
  const goNext = useCallback(() => {
    if (step && !step.optional) progress.markCovered?.(step.id);
    setStepIndex(i => Math.min((lesson?.steps.length ?? 1) - 1, i + 1));
  }, [lesson, step, progress.markCovered]);

  const series = allSeries.find(item => item.chapters.some(chapter => chapter.key === trackKey)) ?? allSeries[0];
  const continuation = lesson && series ? nextSeriesLesson(series, tracks, trackKey, lesson.id) : null;
  const continueSeries = async () => {
    if (!continuation || !(await flushProject())) return;
    if (step && !step.optional) progress.markCovered?.(step.id);
    if (continuation.trackKey !== trackKey) await selectTrack(continuation.trackKey);
    else { setLessonId(continuation.lesson.id); setStepIndex(0); }
  };
  const fallbackTrack = SERIES.find(item => item.recommended)?.chapters[0]?.key ?? TRACK_KEYS[0];
  // What the course picker offers for one course, and for lessons of your own.
  const courseActions = (item, close) => (item.key === 'drafts' || item.privateId) && <div className="ps-picker-actions">
    {item.key === 'drafts' && <button onClick={drafts.reload}>Reload drafts</button>}
    {item.privateId && <button onClick={() => privateLessons.open(item.privateId)}>Show folder</button>}
    {item.privateId && <button title="Take this course out of the list. Its folder and files are left as they are."
      onClick={async () => { close(); await privateLessons.remove(item.privateId); if (item.key === series.key && fallbackTrack) selectTrack(fallbackTrack); }}>
      Remove from list
    </button>}
  </div>;
  const pickerFooter = close => (drafts.available || privateLessons.available) && <>
    Your own lessons:
    <span className="ps-picker-actions">
      {drafts.available && <button onClick={drafts.open}
        title={drafts.folder ? `Lessons in ${drafts.folder} appear under Drafts. Saved changes show up when you switch back to UpSkillOS.` : 'Open the folder for draft lessons'}>
        Open drafts folder
      </button>}
      {privateLessons.available && <button
        title="Choose a folder of lessons on this computer (for an app that isn't open source). It opens as a course, and stays in this list."
        onClick={async () => { const added = await privateLessons.add(); if (added) { close(); selectTrack(added.chapters[0].key); } }}>
        Open private lessons…
      </button>}
    </span>
  </>;
  // The lesson fills the window for reading; the editor and terminal stay running behind it.
  const showWide = fs.available && wide;
  const header = actions => series && <>
    <StudioHeader allSeries={allSeries} tracks={tracks} series={series} trackKey={trackKey} lessons={lessons} lesson={lesson} stepIndex={lesson ? lesson.steps.indexOf(step) : 0}
      lessonDone={pickerLessonDone} onOpenLesson={openLesson} courseActions={courseActions} pickerFooter={pickerFooter}
      wide={showWide} onWide={fs.available ? setWide : null} explorerVisible={explorerVisible} onExplorer={fs.available ? setExplorerVisible : null}>
      {actions}
    </StudioHeader>
    {[privateLessons.error, drafts.error].filter(Boolean).map(error => <p key={error} role="alert" className="ps-head-alert">{error}</p>)}
  </>;

  const referencePreview = step?.diffBefore != null && (!fs.available || !fs.root);
  const lessonPanel = lesson && step && (
    <LessonPanel
      lesson={lesson}
      lessons={lessons}
      stepIndex={lesson.steps.indexOf(step)}
      step={step}
      currentContent={referencePreview ? step.diffBefore : step.file ? (buffers[step.file] ?? '') : ''}
      referencePreview={referencePreview}
      onCreateProvided={createProvided}
      providedError={providedError}
      onSelectStep={(id, index) => { if (id === lesson?.id && index > stepIndex && step && !step.optional) progress.markCovered?.(step.id); setLessonId(id); setStepIndex(index); }}
      onDefer={() => { progress.setChallenge(step.id, 'deferred'); if (stepIndex < lesson.steps.length - 1) goNext(); else void continueSeries(); }}
      challengeStatus={progress.challengeStatus}
      isCovered={progress.isCovered}
      onCover={() => progress.markCovered(step.id)}
      onPrev={goPrev}
      onNext={goNext}
      onShowEditor={showWide ? () => { setWide(false); if (step.file && fs.root) void openFile(step.file); } : null}
      continuationLabel={continuation ? `${continuation.trackKey === trackKey ? 'Continue to lesson' : 'Continue to chapter'}: ${continuation.trackKey === trackKey ? continuation.lesson.title : series.chapters.find(chapter => chapter.key === continuation.trackKey).label}` : null}
      onContinue={continueSeries}
      seriesLabel={series?.label}
      seriesNote={series?.planned}
      seriesLessons={series ? series.chapters.flatMap(chapter => tracks[chapter.key] ?? []) : lessons}
      checkState={checkStates[step.id]}
      onCheck={runChecks}
      canCheck={fs.available && !!fs.root}
      isStepDone={isStepDone}
      isStepFinished={isStepFinished}
      isLessonDone={isLessonDone}
      C={C}
    />
  );

  // ── web: the lessons can be read and followed in your own editor ─────────
  if (!fs.available) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0, background: C.bg, color: C.text }}>
        {header()}
        <div style={{ padding: '8px 14px', fontSize: 12, lineHeight: 1.6, color: C.text, background: C.amberBg, borderBottom: `1px solid ${C.border}` }}>
          You're reading this in a browser. Every step can be followed with your own editor and terminal; the
          built-in editor, terminal and <strong>Check my work</strong> need the desktop app, because a browser tab isn't
          allowed to read your files or run programs.{' '}
          <button onClick={askForStudio} style={{ marginLeft: 6, fontSize: 12, fontWeight: 600, padding: '4px 12px', borderRadius: 6, border: 'none', background: C.teal, color: 'var(--app-on-accent)', cursor: 'pointer' }}>Get the desktop app</button>
        </div>
        <div style={{ flex: 1, minHeight: 0 }}>{lessonPanel}</div>
      </div>
    );
  }

  // No folder yet. The lesson stays visible beside the chooser, because choosing (and naming)
  // the folder is the first thing a new track's first lesson explains.
  if (!fs.root) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0, background: C.bg, color: C.text }}>
        {header()}
        <StudioPanes explorerVisible={explorerVisible} wide={showWide} C={C}
          explorer={<FileTree entries={[]} root={null} onPick={pickProject} />}
          editor={<div style={{ flex: 1, minHeight: 0 }}><ChooseFolder fs={fs} C={C} /></div>}
          lesson={lessonPanel} />
      </div>
    );
  }

  const lessonFiles = [...new Set((lesson?.steps ?? []).map(s => s.file).filter(Boolean))];
  const activeContent = activeFile ? (buffers[activeFile] ?? '') : '';
  const stepTarget = step?.file && step.file === activeFile ? step.target : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0, background: C.bg, color: C.text }}>
      {header(<>
        {canTrace(lesson, activeFile) && (
          <button
            onClick={traceInCodeLens}
            title={traceLang(activeFile) === 'py'
              ? 'Step through this file line by line in CodeLens: every variable and the call stack at each step. Traces this one .py file.'
              : 'Step through this file line by line in CodeLens: variables, the call stack and the heap at every step. Needs GDB. Traces one .cpp file (its own headers are included).'}
          >
            Trace in CodeLens
          </button>
        )}
        {lesson?.run && (
          <button className="ps-head-main" onClick={() => { setWide(false); void runProject(); }} disabled={running} title={`Run ${lesson.run}`}>
            <span>{running ? 'Running…' : `▶ Run ${lesson.run}`}</span>
          </button>
        )}
        {running && <button onClick={stopProject}>■ Stop</button>}
      </>)}

      {lesson?.runtime === 'cpp' && <CppProjectRuntime C={C} />}
      {fs.root && fs.error && <p role="alert" style={{ padding: '6px 12px', color: C.amber }}>{fs.error}</p>}

      {conflict && (
        <div
          style={{
            display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap',
            padding: '7px 12px', fontSize: 12, lineHeight: 1.5,
            background: 'rgba(245,158,11,0.12)', borderBottom: `1px solid ${C.amber}`, color: C.text,
          }}
        >
          <span>
            <strong>{conflict}</strong> changed outside the lab since you opened it. Nothing was
            overwritten — pick which version to keep.
          </span>
          <div style={{ flex: 1 }} />
          <button onClick={() => reloadFromDisk(conflict)} style={conflictBtn(C)}>
            Load the version on disk
          </button>
          <button onClick={() => overwriteDisk(conflict)} style={conflictBtn(C, true)}>
            Keep what's in the editor
          </button>
        </div>
      )}

      <StudioPanes explorerVisible={explorerVisible} wide={showWide} C={C} explorer={
          <FileTree
            entries={fs.entries}
            root={fs.root}
            activeFile={activeFile}
            onOpen={openFile}
            onDelete={deleteEntry}
            onRename={renameFile}
            onNewFile={newFile}
            onNewFolder={newFolder}
            onPick={pickProject}
            onRefresh={fs.refresh}
            onReveal={rel => fs.api.reveal(rel)}
            lessonFiles={lessonFiles}
            stepFile={step?.file ?? null}
          />
        } editor={<>
          <div style={{ flex: 1, minHeight: 0 }}>
            <EditorPane
              openFiles={openFiles}
              activeFile={activeFile}
              content={activeContent}
              targetContent={stepTarget}
              onSelect={setActiveFile}
              onClose={closeFile}
              onChange={editFile}
              monacoTheme={monacoTheme}
              saving={saving}
              editorKind={editorKind}
              onEditorKind={setEditorKind}
              root={fs.root}
              projectKey={projectKey}
              C={C}
            />
          </div>
          <div
            onPointerDown={bottomOpen ? startResize : undefined}
            title={bottomOpen ? 'Drag to resize' : undefined}
            style={{ height: bottomOpen ? 5 : 1, cursor: bottomOpen ? 'row-resize' : 'default', background: C.border, flexShrink: 0 }}
          />
          <div data-pane="bottom" style={{ height: bottomOpen ? bottomHeight : 'auto', maxHeight: '65%', flexShrink: 0, display: 'flex', flexDirection: 'column', minHeight: 0, overflow: 'hidden', background: C.canvasSurface || (C.dark ? '#1e293b' : '#ffffff') }}>
            <div style={{ display: 'flex', background: C.surface, borderBottom: `1px solid ${C.border}` }}>
              {[['terminal', 'Terminal'], ['output', 'Output']].map(([key, label]) => (
                <button
                  key={key}
                  aria-expanded={bottomOpen && bottomTab === key}
                  title={bottomOpen && bottomTab === key ? `Hide the ${key}` : `Show the ${key}`}
                  onClick={() => { setBottomOpen(!(bottomOpen && bottomTab === key)); setBottomTab(key); }}
                  style={{
                    fontSize: 12, fontWeight: 600, padding: '6px 12px', border: 'none', cursor: 'pointer',
                    background: 'transparent', color: !bottomOpen || bottomTab === key ? C.text : C.hint,
                    borderBottom: bottomOpen && bottomTab === key ? `2px solid ${C.blue}` : '2px solid transparent',
                  }}
                >
                  {label}
                </button>
              ))}
              <button onClick={() => setBottomOpen(open => !open)} aria-expanded={bottomOpen}
                style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, padding: '0 12px', border: 'none', background: 'transparent', color: C.text, cursor: 'pointer' }}>
                {bottomOpen ? <><ChevronDown size={15} aria-hidden /> Hide</> : <><ChevronUp size={15} aria-hidden /> Show</>}
              </button>
            </div>
            <div style={{ display: bottomOpen ? 'block' : 'none', flex: 1, minHeight: 0, position: 'relative', overflow: 'hidden', background: C.canvasSurface || (C.dark ? '#1e293b' : '#ffffff') }}>
              <TerminalPanel root={fs.root} projectKey={projectKey} visible={bottomOpen && bottomTab === 'terminal'} C={C} />
              {bottomTab === 'output' && (
                <OutputPanel lines={output} running={running} onClear={() => setOutput([])} C={C} fill />
              )}
            </div>
          </div>
        </>} lesson={lessonPanel} />
    </div>
  );
}

function conflictBtn(C, primary) {
  return {
    fontSize: 11,
    fontWeight: 600,
    padding: '4px 10px',
    borderRadius: 5,
    cursor: 'pointer',
    border: primary ? 'none' : `1px solid ${C.border}`,
    background: primary ? C.amber : 'transparent',
    color: primary ? '#1a1a1a' : C.text,
  };
}

function ChooseFolder({ fs, C }) {
  return (
    <Centered C={C}>
      <h2 style={{ margin: '0 0 8px', fontSize: 18, color: C.text }}>Choose a project folder</h2>
      <p style={{ margin: '0 0 16px', fontSize: 13, color: C.hint, lineHeight: 1.7, maxWidth: 520 }}>
        Each Project Studio track remembers its own folder. An empty folder is best for a new project; to resume, choose the folder you used before. You can change it at any time. Everything you build here lives in
        that folder as ordinary files — you can open it in another editor, put it under git, and publish
        it whenever you want. It's your project, not app data.
        {fs.missing && (
          <><br /><br /><span style={{ color: C.amber }}>The folder you used last time isn't there any more: <code>{fs.missing}</code></span></>
        )}
      </p>
      <button
        onClick={fs.pick}
        style={{ fontSize: 13, fontWeight: 600, padding: '8px 18px', borderRadius: 7, border: 'none', background: C.teal, color: 'var(--app-on-accent)', cursor: 'pointer' }}
      >
        Choose folder…
      </button>
      {fs.error && <p role="alert" style={{ color: C.amber }}>{fs.error}</p>}
    </Centered>
  );
}

function Centered({ children, C }) {
  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      height: '100%', minHeight: 420, textAlign: 'center', padding: 24, background: C.bg,
    }}>
      {children}
    </div>
  );
}
