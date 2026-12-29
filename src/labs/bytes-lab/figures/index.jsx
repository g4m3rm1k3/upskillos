// Every figure a lesson can name. A figure is an exported component whose name starts with a capital.
import { Cut, Groups, Hex, Operators, Patterns, Worths } from './bitFigures.jsx'
import { Ascii, Garble, Stream, TakeApart } from './textFigures.jsx'
import { AddBytes, Doubling, Flags, FloatSlots, Point, SignedByte } from './numberFigures.jsx'
import { DotGrid, Edit, Mixer, PngFile, Rule, Unroll } from './pictureFigures.jsx'
import { Circle, Levels, TooFast, WavFile } from './soundFigures.jsx'
import { ByteOrder, Layout, Mystery, Sixes, Pieces } from './fileFigures.jsx'
import { BreakUp, Follow, Holder, Halving, Waiting, SortRace } from './solvingFigures.jsx'
import { Runs, MoreLong, Surprise, Joining, PointBack, Guess, Squeeze } from './losslessFigures.jsx'
import { Machine, LayerPlay, Strongest, Mix, SmallJpeg, Hidden } from './lossyFigures.jsx'
import { ScoreBoard, Workbench } from './compressorFigures.jsx'
import { Network, Checks, CrcSteps, Repair, Borders, Envelopes, Trip } from './sendingFigures.jsx'
import { XorTwice, ScrambleText, TryKeys, KeyLength, PackOrder, Tamper } from './secrecyFigures.jsx'
import { NandGate, Circuit, OneColumn, ByteAdder, Remember, Cells, Processor } from './machineFigures.jsx'

const FIGURES = {
  Patterns, Worths, Groups, Cut, Operators, Hex, Ascii, Stream, TakeApart, Garble, AddBytes, SignedByte, Flags, Point, Doubling, FloatSlots,
  DotGrid, Unroll, Mixer, Rule, Edit, PngFile, Circle, Levels, TooFast, WavFile,
  ByteOrder, Layout, Mystery, Sixes, Pieces,
  BreakUp, Follow, Holder, Halving, Waiting, SortRace,
  Runs, MoreLong, Surprise, Joining, PointBack, Guess, Squeeze,
  Machine, LayerPlay, Strongest, Mix, SmallJpeg, Hidden,
  ScoreBoard, Workbench,
  Network, Checks, CrcSteps, Repair, Borders, Envelopes, Trip,
  XorTwice, ScrambleText, TryKeys, KeyLength, PackOrder, Tamper,
  NandGate, Circuit, OneColumn, ByteAdder, Remember, Cells, Processor,
}
export const hasFigure = name => name in FIGURES

export default function Figure({ name, props, caption }) {
  const Drawn = FIGURES[name]
  return <figure className="bb-card bb-figure"><Drawn {...props} />{caption && <figcaption>{caption}</figcaption>}</figure>
}
