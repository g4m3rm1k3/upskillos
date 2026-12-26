// LessonBlock.jsx
// Shows one lesson block (blocks.js) in the lesson panel.
import MarkdownProse from '../../components/math/MarkdownProse.jsx';
import { CARD_KINDS } from './blocks.js';
import { expandKeyHints } from './keyHints.jsx';
import QuizBlock from './QuizBlock.jsx';
import { MatchBlock, OrderBlock } from './ArrangeBlocks.jsx';
import LessonBox from './LessonBox.jsx';
import TraceBlock from './trace/TraceBlock.jsx';

function Card({ block, proseClass, components }) {
  // A card found in a lesson's own words (autoCards.js) keeps those words as its label.
  return (
    <LessonBox data-card={block.kind} kind={block.kind} label={block.label || CARD_KINDS[block.kind].label} title={block.title}
      collapsed={block.collapsed ?? CARD_KINDS[block.kind].collapsed}>
      <MarkdownProse text={expandKeyHints(block.text)} className={proseClass} components={components} />
    </LessonBox>
  );
}

export default function LessonBlock({ id, block, C, proseClass, components }) {
  if (block.type === 'card') return <Card block={block} proseClass={proseClass} components={components} />;
  if (block.type === 'quiz') return <QuizBlock id={id} block={block} C={C} proseClass={proseClass} />;
  if (block.type === 'order') return <OrderBlock id={id} block={block} C={C} proseClass={proseClass} />;
  if (block.type === 'match') return <MatchBlock id={id} block={block} C={C} proseClass={proseClass} />;
  if (block.type === 'trace') return <TraceBlock key={id} id={id} block={block} proseClass={proseClass} />;
  return null;
}
