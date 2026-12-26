// CoursePicker.jsx
// The window that opens a course, chapter or lesson. Courses are on the left; the chosen one's
// chapters and lessons are on the right, with what is done and where you are. Nothing changes
// until a lesson is opened.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronRight, Search, X } from 'lucide-react';
import { courseName, lessonGroups, lessonName, lessonNumber } from './lessonPlace.js';
import './CoursePicker.css';

const lessonsOf = (series, tracks) => series.chapters.flatMap(chapter => (tracks[chapter.key] ?? []).map(lesson => ({ trackKey: chapter.key, lesson })));

export default function CoursePicker({ allSeries, tracks, current, trackKey, lesson, stepIndex, lessonDone, onOpen, onClose, courseActions, footer }) {
  const dialog = useRef(null);
  const here = useRef(null);
  const [chosen, setChosen] = useState(current.key);
  const [query, setQuery] = useState('');
  const series = allSeries.find(item => item.key === chosen) ?? current;

  useEffect(() => { if (!dialog.current.open) dialog.current.showModal(); }, []);
  // The lesson you are on is in view when its course is shown.
  useEffect(() => { here.current?.scrollIntoView?.({ block: 'center' }); }, [chosen]);

  const counts = useMemo(() => new Map(allSeries.map(item => {
    const lessons = lessonsOf(item, tracks);
    return [item.key, { total: lessons.length, done: lessons.filter(entry => lessonDone(entry.lesson, item)).length }];
  })), [allSeries, tracks, lessonDone]);

  const wanted = query.trim().toLowerCase();
  const matches = allSeries.filter(item => !wanted || `${item.label} ${item.chapters.map(chapter => chapter.label).join(' ')}`.toLowerCase().includes(wanted));
  const started = item => item.key === current.key || counts.get(item.key).done > 0;
  const groups = [['Started', matches.filter(started)], ['All other courses', matches.filter(item => !started(item))]].filter(([, items]) => items.length);

  const { name, about } = courseName(series.label);
  const isCurrent = series.key === current.key;
  const all = lessonsOf(series, tracks);
  const next = isCurrent ? { trackKey, lesson } : all.find(entry => !lessonDone(entry.lesson, series)) ?? all[0];
  const count = counts.get(series.key) ?? { done: 0, total: 0 };

  return (
    <dialog ref={dialog} className="ps-picker" aria-label="Choose a course" onClose={onClose}
      onClick={event => { if (event.target === dialog.current) onClose(); }}>
      <div className="ps-picker-frame">
        <header>
          <h2>Choose a course</h2>
          <label className="ps-picker-search"><Search size={15} aria-hidden />
            <input type="search" aria-label="Find a course" placeholder="Find a course" value={query} onChange={event => setQuery(event.target.value)} />
          </label>
          <button className="ps-picker-close" aria-label="Close" onClick={onClose}><X size={17} aria-hidden /></button>
        </header>
        <div className="ps-picker-panes">
          <nav aria-label="Courses">
            {groups.map(([label, items]) => <section key={label}>
              <h3>{label}</h3>
              {items.map(item => {
                const itemName = courseName(item.label);
                const { done, total } = counts.get(item.key);
                return (
                  <button key={item.key} data-course={item.key} aria-current={item.key === series.key ? 'true' : undefined} onClick={() => setChosen(item.key)}>
                    <strong>{itemName.name}</strong>
                    {itemName.about && <span>{itemName.about}</span>}
                    <small>
                      {item.key === current.key && <b>Open now</b>}
                      {item.recommended && <b>Good first course</b>}
                      {done ? `${done} of ${total} lessons done` : `${total} lesson${total === 1 ? '' : 's'}`}
                    </small>
                  </button>
                );
              })}
            </section>)}
            {!groups.length && <p className="ps-picker-none">No course matches “{query}”.</p>}
          </nav>
          <main key={series.key}>
            <div className="ps-picker-course">
              <h3>{name}</h3>
              {about && <p className="ps-picker-about">{about}</p>}
              <div className="ps-picker-progress">
                <span role="progressbar" aria-label="Lessons done" aria-valuemin={0} aria-valuemax={count.total} aria-valuenow={count.done}><i style={{ width: `${count.total ? count.done / count.total * 100 : 0}%` }} /></span>
                {count.done} of {count.total} lessons done
              </div>
              {next && <button className="ps-picker-go" onClick={() => onOpen(next.trackKey, next.lesson.id, isCurrent)}>
                <span>{isCurrent ? 'Go back to' : count.done ? 'Continue with' : 'Start with'} {lessonNumber(next.lesson, tracks[next.trackKey])} {lessonName(next.lesson)}</span><ChevronRight size={16} aria-hidden />
              </button>}
              <details><summary>About this course</summary>
                <p>{series.audience}</p>
                <p>{series.maturity === 'in-development' ? 'This course is still being written.' : 'This course is written and waiting for its final review.'}</p>
              </details>
              {courseActions?.(series)}
            </div>
            {series.chapters.map(chapter => {
              const lessons = tracks[chapter.key] ?? [];
              const done = lessons.filter(item => lessonDone(item, series)).length;
              return (
                <details key={chapter.key} className="ps-picker-chapter" open={series.chapters.length === 1 || chapter.key === (isCurrent ? trackKey : next?.trackKey)}>
                  <summary><ChevronRight size={15} aria-hidden /><strong>{chapter.label}</strong><small>{done ? `${done} of ${lessons.length} done` : `${lessons.length} lesson${lessons.length === 1 ? '' : 's'}`}</small></summary>
                  {lessonGroups(chapter.key, lessons).map(group => <section key={group.key || 'all'}>
                    {group.label && <h4>{group.label}</h4>}
                    <ol>{group.lessons.map(item => {
                      const at = isCurrent && item.id === lesson?.id && chapter.key === trackKey;
                      const finished = lessonDone(item, series);
                      return (
                        <li key={item.id}><button ref={at ? here : null} data-lesson={item.id} data-done={finished || undefined} aria-current={at ? 'true' : undefined} onClick={() => onOpen(chapter.key, item.id, at)}>
                          <span className="ps-picker-number">{lessonNumber(item, lessons)}</span>
                          <span className="ps-picker-name">{lessonName(item)}</span>
                          {at ? <small>You are here, step {stepIndex + 1} of {item.steps.length}</small> : finished ? <small><Check size={14} aria-hidden /> Done</small> : null}
                        </button></li>
                      );
                    })}</ol>
                  </section>)}
                </details>
              );
            })}
          </main>
        </div>
        {footer && <footer>{footer}</footer>}
      </div>
    </dialog>
  );
}
