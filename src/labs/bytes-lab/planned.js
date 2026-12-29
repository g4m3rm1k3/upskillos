// The parts still to be written, in building order. Each lesson has a placeholder page that says what it
// will teach. When a lesson is built, move its entry to curriculum.js and keep its id: a link to
// #/lab/bytes-lab?lesson=<id> opens the placeholder today and the lesson later.
const lessons = list => list.map(([id, title, makes, teaches]) => ({ id, title, makes, teaches }))

export const PLANNED = [
  {
    id: 'lossy', title: 'Smaller by leaving things out', blurb: 'What can go without anybody noticing.',
    lessons: lessons([
      ['grids', 'What does multiplying grids of numbers do?', 'A matrix multiplication, by hand and then in NumPy', 'A grid as a machine that turns one list of numbers into another.'],
      ['layers', 'How much is really in a picture?', 'A picture built from simple layers', 'Rank, and a table of twelve numbers that seven numbers describe.'],
      ['svd', 'Which layers matter most?', 'A photo kept in 5, 20 and 50 layers', 'The SVD as layers sorted by strength, the error of leaving some out, and where else it is used.'],
      ['frequencies', 'How is a row of dots a mix of waves?', 'A row taken apart into slow and fast changes', 'The cosine transform, from the question of how much of each wave is in there.'],
      ['jpeg', 'What does JPEG throw away?', 'A small JPEG-like compressor with a quality setting', 'Blocks, waves, rounding the fast ones harder, and the marks that leaves.'],
      ['mp3', 'What can\'t you hear?', 'A sound with its hidden parts removed', 'Loud tones that cover quiet ones, and the idea behind MP3.'],
    ]),
  },
  {
    id: 'compressor', title: 'Your own compressor', blurb: 'Design one, prove it gives everything back, and measure it.',
    lessons: lessons([
      ['measure', 'When is one compressor better than another?', 'A test bench with ratio, time and a Weissman score', 'What to measure, on which files, and what one score hides.'],
      ['design', 'What do you know about your data?', 'A compressor for one kind of data', 'Choosing a guess, coding the errors, and packing the bits.'],
      ['against-zip', 'Does it beat ZIP?', 'Your compressor against ZIP and PNG on the same files', 'Exact restoring on hard cases, a fair comparison, and what to try next.'],
    ]),
  },
  {
    id: 'sending', title: 'Sending bytes', blurb: 'Data on a line that loses, changes and reorders it.',
    lessons: lessons([
      ['packets', 'How does a file cross a network?', 'A message cut into packets and put together again', 'What each field of a header is for: order, length and a check.'],
      ['checks', 'How does a reader notice damage?', 'A checksum, then a CRC', 'What a simple sum misses, and how a CRC catches it.'],
      ['repair', 'How can a message repair itself?', 'A code that finds and fixes one wrong bit', 'Extra bits that each check a different group, so that the failures point at the mistake.'],
      ['boundaries', 'Where does one message end?', 'A receiver that never joins two messages', 'A stream has no messages in it, so the length goes first.'],
      ['network-words', 'IP, TCP, UDP, HTTP: which does what?', 'A request followed through every layer', 'One envelope inside another, and why a 100 megabit line moves 12.5 megabytes.'],
    ]),
  },
  {
    id: 'secrecy', title: 'Keeping data secret', blurb: 'Hiding a message, and seeing why easy ways fail.',
    lessons: lessons([
      ['xor', 'How can one operation hide and reveal?', 'A scrambler with a key', 'Why doing XOR twice gives the original back.'],
      ['cracking', 'How is a secret message broken?', 'A program that finds the key', 'Counting letters, a short key that repeats, and what a safe key would need.'],
      ['pack-and-hide', 'Compress first or scramble first?', 'A tool that shrinks, scrambles and restores a message', 'Why the order matters, and why real secrets need tested libraries.'],
    ]),
  },
  {
    id: 'machine', title: 'Inside the machine', blurb: 'How switches calculate, remember and follow a program.',
    lessons: lessons([
      ['gates', 'How can a switch decide something?', 'Every gate, built from one kind', 'AND, OR, NOT and NAND as small machines, with a table of all they can do.'],
      ['adder', 'How do switches add?', 'An adder for whole bytes, made of gates', 'The sum bit, the carry bit, and the lost carry from the lesson on wrapping.'],
      ['memory', 'Where is byte number 5?', 'A memory with addresses', 'Numbered places, and what is kept when the power goes off.'],
      ['cpu', 'How does a processor follow a program?', 'A tiny processor, and a program with a loop for it', 'Fetch, decode, execute, and how a jump makes a loop.'],
    ]),
  },
]
export const PLANNED_LESSONS = PLANNED.flatMap(part => part.lessons.map(lesson => ({ ...lesson, part: part.title })))
