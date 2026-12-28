import * as bits from './bitFigures.jsx'
import * as text from './textFigures.jsx'
import { AddBytes, Doubling, Flags, FloatSlots, Point, SignedByte } from './numberFigures.jsx'
import { DotGrid, Edit, Mixer, PngFile, Rule, Unroll } from './pictureFigures.jsx'

const FIGURES = { Patterns: bits.Patterns, Worths: bits.Worths, Groups: bits.Groups, Cut: bits.Cut, Operators: bits.Operators, Hex: bits.Hex, Ascii: text.Ascii, Stream: text.Stream, TakeApart: text.TakeApart, Garble: text.Garble, AddBytes, SignedByte, Flags, Point, Doubling, FloatSlots, DotGrid, Unroll, Mixer, Rule, Edit, PngFile }
export const hasFigure = name => name in FIGURES

export default function Figure({ name, props, caption }) {
  const Drawn = FIGURES[name]
  return <figure className="bb-card bb-figure"><Drawn {...props} />{caption && <figcaption>{caption}</figcaption>}</figure>
}
