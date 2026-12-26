// LessonBlock.jsx
// Shows one lesson block (blocks.js) in the lesson panel.
import MarkdownProse from '../../components/math/MarkdownProse.jsx';
import { CARD_KINDS } from './blocks.js';
import { expandKeyHints } from './keyHints.jsx';
import QuizBlock from './QuizBlock.jsx';
import { MatchBlock, OrderBlock } from './ArrangeBlocks.jsx';
import TraceBlock from './trace/TraceBlock.jsx';

// Each card kind keeps one colour, so the learner finds "your turn" or "expected" at a glance.
function cardColor(kind, C) {
  return {
    why: C.muted,
    idea: C.blue,
    think: C.purple ?? '#a855f7',
    turn: C.amber ?? '#f59e0b',
    expected: C.teal,
    errors: C.red ?? '#ef4444',
    deeper: C.hint,
  }[kind] ?? C.border;
}

function Card({ block, C, proseClass, components }) {
  // A card found in a lesson's own words (autoCards.js) keeps those words as its label.
  const label = block.label || CARD_KINDS[block.kind].label;
  const collapsed = block.collapsed ?? CARD_KINDS[block.kind].collapsed;
  const body = <MarkdownProse text={expandKeyHints(block.text)} className={proseClass} components={components} />;
  const accent = cardColor(block.kind, C);
  const heading = (
    <>
      <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.07em', textTransform: 'uppercase', color: accent }}>{label}</span>
      {block.title && <span style={{ fontSize: 12.5, fontWeight: 600, color: C.text, marginLeft: 8 }}>{block.title}</span>}
    </>
  );
  const box = {
    margin: '10px 0', borderLeft: `3px solid ${accent}`, borderRadius: 6,
    // a faint tint of the card's own colour, so cards stand apart from the step's prose
    background: `color-mix(in srgb, ${accent} 9%, ${C.surface2 ?? 'transparent'})`, color: C.text, padding: '7px 10px 4px',
  };
  if (collapsed) {
    return (
      <details data-card={block.kind} style={box}>
        <summary style={{ cursor: 'pointer', paddingBottom: 3 }}>{heading}</summary>
        {body}
      </details>
    );
  }
  return (
    <div data-card={block.kind} style={box}>
      <div>{heading}</div>
      {body}
    </div>
  );
}

export default function LessonBlock({ id, block, C, proseClass, components }) {
  if (block.type === 'card') return <Card block={block} C={C} proseClass={proseClass} components={components} />;
  if (block.type === 'quiz') return <QuizBlock id={id} block={block} C={C} proseClass={proseClass} />;
  if (block.type === 'order') return <OrderBlock id={id} block={block} C={C} proseClass={proseClass} />;
  if (block.type === 'match') return <MatchBlock id={id} block={block} C={C} proseClass={proseClass} />;
  if (block.type === 'trace') return <TraceBlock key={id} id={id} block={block} proseClass={proseClass} />;
  return null;
}
