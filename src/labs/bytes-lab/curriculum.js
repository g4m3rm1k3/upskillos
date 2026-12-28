// The lab's parts and lessons. Lesson ids are progress keys and link targets
// (#/lab/bytes-lab?lesson=groups), so they never change once published.
import { parseLesson } from './parseLesson.js'
import oneBit from './lessons/one-bit.md?raw'
import worths from './lessons/worths.md?raw'
import groups from './lessons/groups.md?raw'
import cutting from './lessons/cutting.md?raw'
import hex from './lessons/hex.md?raw'
import letters from './lessons/letters.md?raw'
import labels from './lessons/labels.md?raw'
import packing from './lessons/packing.md?raw'
import unpacking from './lessons/unpacking.md?raw'
import wrapping from './lessons/wrapping.md?raw'
import belowZero from './lessons/below-zero.md?raw'
import flags from './lessons/flags.md?raw'
import fractions from './lessons/fractions.md?raw'
import floats from './lessons/floats.md?raw'
import pixels from './lessons/pixels.md?raw'
import colour from './lessons/colour.md?raw'
import draw from './lessons/draw.md?raw'
import edit from './lessons/edit.md?raw'
import png from './lessons/png.md?raw'

const lessons = list => list.map(([id, source]) => ({ id, ...parseLesson(source) }))

export const PARTS = [
  {
    id: 'bits', title: 'Bits', blurb: 'What a row of ons and offs can stand for, and how a program cuts it up and joins it.',
    lessons: lessons([['one-bit', oneBit], ['worths', worths], ['groups', groups], ['cutting', cutting], ['hex', hex]]),
  },
  {
    id: 'text', title: 'Text', blurb: 'From a letter to the bytes in a file, and back, when nothing but bytes is there.',
    lessons: lessons([['letters', letters], ['labels', labels], ['packing', packing], ['unpacking', unpacking]]),
  },
  {
    id: 'numbers', title: 'Below zero, and decimals', blurb: 'What bits do when a number is too big, negative, or not whole.',
    lessons: lessons([['wrapping', wrapping], ['below-zero', belowZero], ['flags', flags], ['fractions', fractions], ['floats', floats]]),
  },
  {
    id: 'pictures', title: 'Pictures', blurb: 'From a dot on the screen to an image file you wrote yourself.',
    lessons: lessons([['pixels', pixels], ['colour', colour], ['draw', draw], ['edit', edit], ['png', png]]),
  },
]
export const LESSONS = PARTS.flatMap(part => part.lessons.map(lesson => ({ ...lesson, part: part.title })))
