// The one row above Project Studio: where you are (course, chapter, lesson), how the window is
// shared between lesson and editor, and Run. Everything used less often is under "Course".
import { useEffect, useRef, useState } from 'react';
import { BookOpen, ChevronRight, Columns2, Info, PanelLeft } from 'lucide-react';
import './StudioHeader.css';

export default function StudioHeader({
  allSeries, series, trackKey, lessons, lesson, isLessonDone,
  onSelectTrack, onSelectLesson, wide, onWide, explorerVisible, onExplorer, course, children,
}) {
  return (
    <header className="ps-head">
      <nav className="ps-head-place" aria-label="Where you are">
        <select aria-label="Series" title={series.label} value={series.key}
          onChange={event => onSelectTrack(allSeries.find(item => item.key === event.target.value).chapters[0].key)}>
          {allSeries.map(item => <option key={item.key} value={item.key}>{item.label}{item.recommended ? ' (start here)' : ''}</option>)}
        </select>
        {series.chapters.length > 1 && <>
          <ChevronRight size={14} aria-hidden />
          <select aria-label="Chapter" value={trackKey} title={series.chapters.find(chapter => chapter.key === trackKey)?.label} onChange={event => onSelectTrack(event.target.value)}>
            {series.chapters.map((chapter, index) => <option key={chapter.key} value={chapter.key}>{index + 1}. {chapter.label}</option>)}
          </select>
        </>}
        {lesson && <>
          <ChevronRight size={14} aria-hidden />
          <select className="ps-head-lesson" aria-label="Lesson" value={lesson.id} title={lesson.title} onChange={event => onSelectLesson(event.target.value)}>
            {lessons.map(item => <option key={item.id} value={item.id}>{isLessonDone?.(item) ? '✓ ' : ''}{item.title}</option>)}
          </select>
        </>}
        <CoursePopover>{course}</CoursePopover>
      </nav>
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
  );
}

function CoursePopover({ children }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const away = event => { if (!box.current?.contains(event.target)) setOpen(false); };
    document.addEventListener('pointerdown', away, true);
    return () => document.removeEventListener('pointerdown', away, true);
  }, [open]);
  return (
    <div className="ps-head-course" ref={box}
      onKeyDown={event => { if (open && event.key === 'Escape') { event.stopPropagation(); setOpen(false); box.current.querySelector('button').focus(); } }}>
      <button className="ps-head-icon" aria-expanded={open} aria-label="About this course" title="About this course, and your own lessons" onClick={() => setOpen(value => !value)}><Info size={16} aria-hidden /></button>
      {open && <div className="ps-head-popover">{children}</div>}
    </div>
  );
}
