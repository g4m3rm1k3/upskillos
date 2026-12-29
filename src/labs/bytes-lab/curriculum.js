// The lab's parts and lessons. Lesson ids are progress keys and link targets
// (#/lab/bytes-lab?lesson=groups), so they never change once published.
import { parseLesson } from './parseLesson.js'

const SOURCES = import.meta.glob('./lessons/*.md', { query: '?raw', import: 'default', eager: true })
const lessons = (...ids) => ids.map(id => ({ id, ...parseLesson(SOURCES[`./lessons/${id}.md`]) }))

export const PARTS = [
  {
    id: 'bits', title: 'Bits', blurb: 'What a row of ons and offs can stand for, and how a program cuts it up and joins it.',
    lessons: lessons('one-bit', 'worths', 'groups', 'cutting', 'hex'),
  },
  {
    id: 'text', title: 'Text', blurb: 'From a letter to the bytes in a file, and back, when nothing but bytes is there.',
    lessons: lessons('letters', 'labels', 'packing', 'unpacking'),
  },
  {
    id: 'numbers', title: 'Below zero, and decimals', blurb: 'What bits do when a number is too big, negative, or not whole.',
    lessons: lessons('wrapping', 'below-zero', 'flags', 'fractions', 'floats'),
  },
  {
    id: 'pictures', title: 'Pictures', blurb: 'From a dot on the screen to an image file you wrote yourself.',
    lessons: lessons('pixels', 'colour', 'draw', 'edit', 'png'),
  },
  {
    id: 'sound', title: 'Sound', blurb: 'From a moving wave to a sound file you can play.',
    lessons: lessons('samples', 'levels', 'aliasing', 'wav'),
  },
  {
    id: 'files', title: 'Files and streams', blurb: 'How data keeps its shape when all you can store is bytes in a row.',
    lessons: lessons('byte-order', 'records', 'mystery', 'base64', 'streams'),
  },
  {
    id: 'solving', title: 'Solving problems step by step', blurb: 'Turning a problem into steps, and knowing how much work the steps are.',
    lessons: lessons('breaking-up', 'state', 'structures', 'searching', 'recursion', 'sorting'),
  },
  {
    id: 'lossless', title: 'Smaller, losing nothing', blurb: 'Writing the same data in fewer bits, and getting every bit back.',
    lessons: lessons('runs', 'no-free-lunch', 'entropy', 'huffman', 'lz77', 'prediction', 'zip'),
  },
  {
    id: 'lossy', title: 'Smaller by leaving things out', blurb: 'What can go without anybody noticing.',
    lessons: lessons('grids', 'layers', 'svd', 'frequencies', 'jpeg', 'mp3'),
  },
  {
    id: 'compressor', title: 'Your own compressor', blurb: 'Design one, prove it gives everything back, and measure it.',
    lessons: lessons('measure', 'design', 'against-zip'),
  },
  {
    id: 'sending', title: 'Sending bytes', blurb: 'Data on a line that loses, changes and reorders it.',
    lessons: lessons('packets', 'checks', 'repair', 'boundaries', 'network-words'),
  },
  {
    id: 'secrecy', title: 'Keeping data secret', blurb: 'Hiding a message, and seeing why easy ways fail.',
    lessons: lessons('xor', 'cracking', 'pack-and-hide'),
  },
  {
    id: 'machine', title: 'Inside the machine', blurb: 'How switches calculate, remember and follow a program.',
    lessons: lessons('gates', 'adder', 'memory', 'cpu'),
  },
]
export const LESSONS = PARTS.flatMap(part => part.lessons.map(lesson => ({ ...lesson, part: part.title })))
