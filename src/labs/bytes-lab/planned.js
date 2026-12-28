// The parts still to be written, in building order. Each lesson has a placeholder page that says what it
// will teach. When a lesson is built, move its entry to curriculum.js and keep its id: a link to
// #/lab/bytes-lab?lesson=<id> opens the placeholder today and the lesson later.
const lessons = list => list.map(([id, title, makes, teaches]) => ({ id, title, makes, teaches }))

export const PLANNED = [
  {
    id: 'numbers', title: 'Below zero, and decimals', blurb: 'What bits do when a number is too big, negative, or not whole.',
    lessons: lessons([
      ['wrapping', 'What happens when a number is too big for its bits?', 'A counter that wraps the way a real byte does', 'Why 200 + 100 is 44 in a byte, where the lost bit goes, and how two bytes together hold bigger numbers.'],
      ['below-zero', 'How can bits stand for −5?', 'A converter for bytes that can be negative', 'Two\'s complement, built from the need for it: why the left bit is worth −128, and why the same adding still works.'],
      ['flags', 'How can one byte hold eight yes-or-no answers?', 'A set of settings packed into one number', 'Switching single bits on, off and over with OR, AND and XOR, and what each is for.'],
      ['fractions', 'What is worth less than one?', 'A converter for numbers with a binary point', 'Worths of a half, a quarter and an eighth, and why a tenth never comes out even.'],
      ['floats', 'Why is 0.1 + 0.2 not 0.3?', 'A program that takes a decimal number apart bit by bit', 'The three slots of a floating-point number, what is rounded and when, and how to compare decimals and count money.'],
    ]),
  },
  {
    id: 'pictures', title: 'Pictures', blurb: 'From a dot on the screen to an image file you wrote yourself.',
    lessons: lessons([
      ['pixels', 'How is a picture a row of bits?', 'A small picture stored in a few bytes', 'Dots, rows and columns, and how a grid is stored as one long line.'],
      ['colour', 'What do the three bytes of a colour stand for?', 'A colour mixer, and grey made from colour', 'Red, green and blue as amounts of light, what #FF8800 says, and how big a photo is before it is made smaller.'],
      ['draw', 'How does a rule draw a picture?', 'Gradients, a circle and a pattern made by calculation', 'Working out the colour of a dot from its position.'],
      ['edit', 'What does editing a photo do to the numbers?', 'Brighter, negative, mirrored and turned', 'Each edit as arithmetic on a grid of numbers, and why values have to be kept between 0 and 255.'],
      ['png', 'What is in an image file besides the picture?', 'A PNG file, written byte by byte, that any program opens', 'The signature, the chunks, the header and the check value, and which question each one answers.'],
    ]),
  },
  {
    id: 'sound', title: 'Sound', blurb: 'From a moving wave to a sound file you can play.',
    lessons: lessons([
      ['samples', 'How can numbers be a sound?', 'A tone you can hear', 'Measuring a wave many times a second, with sine taught from a point going round a circle.'],
      ['levels', 'What is lost when a sound is measured?', 'The same sound with 8, 4 and 2 bits, to compare by ear', 'Rounding to levels, the noise it adds, and what happens when a sound is too loud.'],
      ['aliasing', 'Why 44,100 measurements a second?', 'A high tone that comes out as a low one', 'Why two different waves can give the same measurements, and how fast is fast enough.'],
      ['wav', 'What is in a sound file?', 'A WAV file, written byte by byte, to download and play', 'The header field by field, and the samples that follow it.'],
    ]),
  },
  {
    id: 'files', title: 'Files and streams', blurb: 'How data keeps its shape when all you can store is bytes in a row.',
    lessons: lessons([
      ['byte-order', 'Which byte comes first?', 'Numbers written both ways round, and read back', 'Big-endian and little-endian: what goes wrong when writer and reader disagree.'],
      ['records', 'How do you put a list into a file?', 'A small file format of your own', 'Turning structures into bytes, with JSON and with fixed fields, and why lengths are stored.'],
      ['mystery', 'What is this file?', 'A program that recognises files and reads their headers', 'Signatures and headers of real files, read as a detective.'],
      ['base64', 'How do bytes travel through a channel for text?', 'A Base64 encoder and decoder', 'Three bytes cut into four slots of six bits, and why encoding is not secrecy.'],
      ['streams', 'How do you read a file bigger than memory?', 'A reader that works one piece at a time', 'Position, pieces, buffers, and a character cut in half between two pieces.'],
    ]),
  },
  {
    id: 'solving', title: 'Solving problems step by step', blurb: 'Turning a problem into steps, and knowing how much work the steps are.',
    lessons: lessons([
      ['breaking-up', 'How do you start on a problem that is too big?', 'A problem split into small functions, each checked alone', 'Breaking a job up, seeing what repeats, choosing which details matter, and unusual inputs.'],
      ['state', 'What does a program remember?', 'Your own trace of a program, then a repaired one', 'Following every variable line by line, and finding a bug from what you expected and what you got.'],
      ['structures', 'List, dictionary, set or stack?', 'A letter counter and a bracket checker', 'What each one is good at, chosen by the question you will ask it.'],
      ['searching', 'How do you find one thing in a million?', 'Linear and binary search, with their steps counted', 'Halving, the logarithm again, and how work grows with the size of the data.'],
      ['recursion', 'How can a function call itself?', 'A folder counter and a countdown', 'The smaller problem, the case where it stops, and what waits in memory meanwhile.'],
      ['sorting', 'Why is merge sort so much faster?', 'Selection sort and merge sort, with their steps counted', 'Where n × n steps come from, and where n × log n steps come from.'],
    ]),
  },
  {
    id: 'lossless', title: 'Smaller, losing nothing', blurb: 'Writing the same data in fewer bits, and getting every bit back.',
    lessons: lessons([
      ['runs', 'How do you write AAAA shorter?', 'A run-length compressor and its reverse', 'Repeats, and the data that comes out bigger than it went in.'],
      ['no-free-lunch', 'Why can nothing shrink every file?', 'A count of short files and long files', 'The argument from lesson one, how many patterns a number of bits has, used on compression itself.'],
      ['entropy', 'How few bits can it take?', 'A program that gives the limit for any text', 'Surprise measured in bits, the average over a text, and why the limit depends on what you can guess.'],
      ['huffman', 'How can common letters get shorter codes?', 'A Huffman coder that packs real bits', 'Codes of different lengths that need no gaps, and the tree that makes them.'],
      ['lz77', 'How do you point back at something already said?', 'An LZ77 compressor', 'Go back this far, copy this much; and a copy that overlaps itself.'],
      ['prediction', 'How does guessing the next value save bits?', 'A picture stored as the errors of a guess', 'Neighbours are alike, so the differences are small. This is how PNG and FLAC do it.'],
      ['zip', 'What does a ZIP file do?', 'A ZIP made and measured on text, pictures and noise', 'LZ77 and Huffman joined, and why zipping a photo gains nothing.'],
    ]),
  },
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
