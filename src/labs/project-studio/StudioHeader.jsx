// The one row above Project Studio: where you are, how the window is shared between lesson and
// editor, and Run. Where you are is one button, and it opens the course picker (CoursePicker.jsx).
import { useRef, useState } from 'react';
import { BookMarked, BookOpen, Calculator, ChevronDown, Columns2, Library, PanelLeft } from 'lucide-react';
import { openLookUp } from '../../components/desktop/lookUp.js';
import CoursePicker from './CoursePicker.jsx';
import { courseName, lessonName, lessonNumber } from './lessonPlace.js';
import './StudioHeader.css';

export default function StudioHeader({
  allSeries, tracks, series, trackKey, lessons, lesson, stepIndex, lessonDone,
  onOpenLesson, wide, onWide, explorerVisible, onExplorer, courseActions, pickerFooter, children,
}) {
  const [picking, setPicking] = useState(false);
  const where = useRef(null);
  const close = () => { setPicking(false); where.current?.focus(); };
  const chapter = series.chapters.length > 1 ? series.chapters.find(item => item.key === trackKey)?.label : null;
  return <>
    <header className="ps-head">
      <button ref={where} className="ps-head-where" aria-haspopup="dialog" title="Choose a course or lesson" onClick={() => setPicking(true)}>
        <Library size={18} aria-hidden />
        <span className="ps-head-text">
          <span className="ps-head-course">{courseName(series.label).name}{chapter && <> <i aria-hidden>›</i> {chapter}</>}</span>
          {lesson && <strong><b>{lessonNumber(lesson, lessons)}</b> {lessonName(lesson)}</strong>}
        </span>
        <ChevronDown size={16} aria-hidden />
      </button>
      <span className="ps-head-space" />
      <button onClick={() => openLookUp('calculator')} title="Open a calculator on top of the lesson"><Calculator size={15} aria-hidden /> Calculator</button>
      <button onClick={() => openLookUp('library')} title="Look something up without leaving the lesson"><BookMarked size={15} aria-hidden /> Reference</button>
      {onWide && (
        <div className="ps-head-group" role="group" aria-label="Layout">
          <button aria-pressed={wide} onClick={() => onWide(true)} title="Give the whole window to the lesson"><BookOpen size={15} aria-hidden /> Lesson</button>
          <button aria-pressed={!wide} onClick={() => onWide(false)} title="The lesson beside your files, editor and terminal"><Columns2 size={15} aria-hidden /> Lesson + editor</button>
        </div>
      )}
      {onExplorer && !wide && (
        <button aria-pressed={explorerVisible} onClick={() => onExplorer(!explorerVisible)} title={explorerVisible ? 'Hide the file explorer' : 'Show the file explorer'}><PanelLeft size={15} aria-hidden /> Files</button>
      )}
      {children}
    </header>
    {picking && <CoursePicker allSeries={allSeries} tracks={tracks} current={series} trackKey={trackKey} lesson={lesson} stepIndex={stepIndex} lessonDone={lessonDone}
      courseActions={item => courseActions?.(item, close)} footer={pickerFooter?.(close)}
      onClose={close}
      onOpen={(track, id, already) => { close(); if (!already) onOpenLesson(track, id); }} />}
  </>;
}
