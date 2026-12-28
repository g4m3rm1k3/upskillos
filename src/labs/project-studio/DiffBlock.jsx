// DiffBlock.jsx
// The step's target code, compared with the learner's file: lines to add marked green, lines to
// delete marked red, and only a few unchanged lines around each change, so a six-line edit to a
// long file reads as six lines. The whole file is one click away.
//
// It deliberately lives in the LESSON panel, not in the editor. The editor
// holds the learner's own file; decorating that buffer with line numbers
// taken from the target would mark the wrong lines, and pre-filling the
// editor with the target would defeat the point of typing it. So: the
// reference (read-only, diffed) on one side, your real file on the other.
import { useMemo, useState } from 'react';
import LessonBox from './LessonBox.jsx';
import { highlightLines } from './highlightLines.js';
import { diffHunks, diffLinesIndentAware, foldIndents } from './lineDiff.js';

// A supplied file with more rows than this starts folded: nobody types it, and the lesson goes on below it.
const LONG = 60;
const FIRST_ROWS = 20;

const MARK = { add: '+', remove: '−', indent: '⇥', same: ' ' };

function summary(added, removed, indented, provided) {
  if (added === 0 && removed === 0 && indented === 0) return '✓ your file already matches this';
  if (provided) return 'supplied: read it, nothing to type';
  const parts = [];
  if (added) parts.push(`${added} new line${added === 1 ? '' : 's'} to type`);
  if (removed) parts.push(`${removed} line${removed === 1 ? '' : 's'} to delete`);
  if (indented) parts.push(`${indented} line${indented === 1 ? '' : 's'} to indent`);
  return parts.join(', ');
}

export default function DiffBlock({ current, target, file, provided }) {
  // A file the learner hasn't started has nothing in it to delete.
  const ops = useMemo(() => {
    const all = diffLinesIndentAware(current, target);
    return (current ?? '').trim() ? all : all.filter((op) => op.type !== 'remove');
  }, [current, target]);
  const [whole, setWhole] = useState(false);
  const [opened, setOpened] = useState(false);
  const added = ops.filter((o) => o.type === 'add').length;
  const removed = ops.filter((o) => o.type === 'remove').length;
  const indented = ops.filter((o) => o.type === 'indent').length;
  const rows = useMemo(() => (whole ? ops : foldIndents(diffHunks(ops))), [ops, whole]);
  const html = useMemo(() => highlightLines(target ?? '', file), [target, file]);
  const matches = added === 0 && removed === 0 && indented === 0;
  const long = Boolean(provided) && !matches && rows.length > LONG;
  const folded = rows.some((row) => row.type === 'skip' || row.type === 'indented');

  return (
    <LessonBox kind="code" label={file ?? 'Code'} title={<span data-matches={matches || undefined}>{summary(added, removed, indented, provided)}</span>}
      aside={(folded || whole) && (
        <button className="ps-diff-whole" onClick={() => setWhole((value) => !value)}>{whole ? 'Show only the changes' : 'Show whole file'}</button>
      )}>
      <pre className="ps-diff">
        {(long && !opened ? rows.slice(0, FIRST_ROWS) : rows).map((row, i) => {
          if (row.type === 'skip') {
            return <div key={i} className="ps-diff-note">⋯ {row.count} unchanged line{row.count === 1 ? '' : 's'}</div>;
          }
          if (row.type === 'indented') {
            const spaces = Math.abs(row.delta);
            return (
              <div key={i} data-diff="indented" className="ps-diff-note">
                ⇥ lines {row.first}–{row.last}: {row.delta > 0 ? 'indent' : 'unindent'} these {row.count} lines by {spaces} space{spaces === 1 ? '' : 's'}
                {spaces === 4 ? ` (select them and press ${row.delta > 0 ? 'Tab' : 'Shift+Tab'})` : ''}
              </div>
            );
          }
          const coloured = row.targetLineNumber ? html?.[row.targetLineNumber - 1] : null;
          return (
            <div key={i} data-diff={row.type}>
              <span>{row.targetLineNumber ?? ''}</span>
              <span>{MARK[row.type]}</span>
              {coloured
                ? <code dangerouslySetInnerHTML={{ __html: coloured }} />
                : <code>{row.line || ' '}</code>}
            </div>
          );
        })}
      </pre>
      {long && (
        <button className="ps-diff-whole ps-diff-long" aria-expanded={opened} onClick={() => setOpened((value) => !value)}>
          {opened ? 'Fold it up' : `Show all ${rows.length} lines`}
        </button>
      )}
    </LessonBox>
  );
}
