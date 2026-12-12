// QuizBlock.jsx
// A quiz (quiz.js). Each question: pick an option. A wrong pick is marked and shows its reason,
// and the learner tries again. The right pick shows every option's reason and the question's
// point. Which options were tried is remembered on this device, so a returning learner sees
// their own result.
import { useCallback, useState } from 'react';
import MarkdownProse from '../../components/math/MarkdownProse.jsx';
import { shuffledOptions } from './quiz.js';

const KEY = 'project-studio-quiz-v1';

function loadAll() {
  try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; }
}

// The picks made on one question, in order: indexes into its options as written.
function usePicks(id) {
  const [picks, setPicks] = useState(() => loadAll()[id] ?? []);
  const save = useCallback((next) => {
    setPicks(next);
    try {
      const all = loadAll();
      if (next.length) all[id] = next; else delete all[id];
      localStorage.setItem(KEY, JSON.stringify(all));
    } catch {}
  }, [id]);
  return [picks, save];
}

// Option text is one line of Markdown; without its paragraph margins it sits inside a button.
const OPTION_PROSE = '[&_p]:m-0 [&_p]:text-[12.5px] [&_p]:leading-[1.5] [&_p]:font-sans [&_code]:text-[11.5px]';

function Question({ id, number, total, question, C, proseClass }) {
  const [picks, save] = usePicks(id);
  const right = question.options.findIndex((o) => o.right);
  const solved = picks.includes(right);
  const firstTry = solved && picks.length === 1;
  const last = picks[picks.length - 1];
  const good = C.teal ?? '#14b8a6';
  const bad = C.red ?? '#ef4444';

  return (
    <div data-quiz-question={number} style={{ padding: '8px 10px', borderTop: number > 1 ? `1px solid ${C.border}` : 'none' }}>
      {total > 1 && <div style={{ fontSize: 10, color: C.hint, marginBottom: 2 }}>Question {number} of {total}</div>}
      <MarkdownProse text={question.question} className={proseClass} />
      <div role="group" aria-label={`Options for question ${number}`} style={{ display: 'flex', flexDirection: 'column', gap: 5, marginTop: 4 }}>
        {shuffledOptions(question).map((i) => {
          const option = question.options[i];
          const tried = picks.includes(i);
          // Before it's solved, only the options already tried show their reason. After, all do.
          const showReason = solved || tried;
          const mark = showReason ? (option.right ? good : (tried || solved ? bad : C.border)) : C.border;
          return (
            <div key={i} data-option={option.right ? 'right' : 'wrong'}>
              <button
                type="button"
                onClick={() => { if (!solved && !tried) save([...picks, i]); }}
                disabled={solved || tried}
                aria-pressed={tried}
                style={{
                  display: 'flex', gap: 8, alignItems: 'flex-start', width: '100%', textAlign: 'left',
                  padding: '6px 9px', borderRadius: 6, cursor: solved || tried ? 'default' : 'pointer',
                  border: `1px solid ${showReason ? mark : C.border}`,
                  background: tried ? `color-mix(in srgb, ${mark} 12%, transparent)` : (C.surface ?? 'transparent'),
                  color: C.text, opacity: solved && !option.right && !tried ? 0.85 : 1,
                }}
              >
                <span aria-hidden style={{ width: 14, flexShrink: 0, fontWeight: 700, color: mark }}>
                  {showReason ? (option.right ? '✓' : '✗') : '○'}
                </span>
                <MarkdownProse text={option.text} className={OPTION_PROSE} />
              </button>
              {showReason && (
                <div data-reason style={{ margin: '3px 0 2px 31px', fontSize: 12, color: C.text, borderLeft: `2px solid ${mark}`, paddingLeft: 8 }}>
                  <MarkdownProse text={option.reason} className={OPTION_PROSE} />
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div aria-live="polite" style={{ fontSize: 12, marginTop: 6 }}>
        {!solved && last != null && <span style={{ color: bad, fontWeight: 600 }}>Not that one. Read why, then try another.</span>}
        {solved && <span style={{ color: good, fontWeight: 600 }}>{firstTry ? 'Right, first try.' : `Right, after ${picks.length} tries.`} Every option's reason is shown above.</span>}
      </div>
      {solved && question.point && (
        <div style={{ marginTop: 6, paddingTop: 6, borderTop: `1px dashed ${C.border}` }}>
          <MarkdownProse text={question.point} className={proseClass} />
        </div>
      )}
      {picks.length > 0 && (
        <button type="button" onClick={() => save([])}
          style={{ marginTop: 4, fontSize: 11, padding: 0, border: 'none', background: 'none', color: C.hint, cursor: 'pointer', textDecoration: 'underline' }}>
          Try this question again
        </button>
      )}
    </div>
  );
}

export default function QuizBlock({ id, block, C, proseClass }) {
  const accent = C.purple ?? '#a855f7';
  return (
    <div data-quiz={id} style={{ margin: '12px 0', border: `1px solid ${accent}`, borderRadius: 8, overflow: 'hidden' }}>
      <div style={{ padding: '5px 10px', background: C.surface2, borderBottom: `1px solid ${C.border}`, fontSize: 10, fontWeight: 700, letterSpacing: '0.07em', textTransform: 'uppercase', color: accent }}>
        Check yourself
      </div>
      <div style={{ color: C.text }}>
        {block.questions.map((question, i) => (
          <Question key={i} id={`${id}-q${i}`} number={i + 1} total={block.questions.length} question={question} C={C} proseClass={proseClass} />
        ))}
      </div>
    </div>
  );
}
