// LessonBox.jsx
// The frame every boxed part of a lesson shares: a coloured title bar with an icon, and one thin
// outline. A colour always means the same thing, so a learner can scan a page before reading it:
//   blue    where you are and what this is about (titles, goals)
//   teal    an idea to understand, and code in the text
//   purple  a question to answer
//   orange  your turn: something to type or do
//   green   what you should see, and work that passed
//   red     errors
// LessonPanel.css draws it. There is no coloured bar down the side.
import {
  Flag, Lightbulb, CircleHelp, Hammer, CircleCheck, TriangleAlert, Layers, LifeBuoy, FileCode2, Shuffle,
} from 'lucide-react';

export const BOX = {
  why: ['blue', Flag],
  idea: ['teal', Lightbulb],
  think: ['purple', CircleHelp],
  turn: ['orange', Hammer],
  expected: ['green', CircleCheck],
  errors: ['red', TriangleAlert],
  deeper: ['muted', Layers],
  hints: ['muted', LifeBuoy],
  code: ['orange', FileCode2],
  arrange: ['purple', Shuffle],
};

export default function LessonBox({ kind, label, title, aside, collapsed = false, children, ...rest }) {
  const [colour, Icon] = BOX[kind];
  const head = <>
    <Icon size={15} aria-hidden />
    <span className="ps-box-label">{label}</span>
    {title && <span className="ps-box-title">{title}</span>}
    {aside && <span className="ps-box-aside">{aside}</span>}
  </>;
  return collapsed
    ? <details {...rest} className="ps-box" data-colour={colour}><summary className="ps-box-head">{head}</summary><div className="ps-box-body">{children}</div></details>
    : <div {...rest} className="ps-box" data-colour={colour}><div className="ps-box-head">{head}</div><div className="ps-box-body">{children}</div></div>;
}
