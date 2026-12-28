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
]
export const LESSONS = PARTS.flatMap(part => part.lessons.map(lesson => ({ ...lesson, part: part.title })))

export const PLANNED = ['Numbers below zero, and decimals', 'Pictures and sound', 'Inside a file format', 'Sending bytes, and noticing damage', 'Making data smaller', 'Keeping data secret']
