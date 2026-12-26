// Finds the words in a line that could be Tailwind class names.
//
// Tailwind's own search is built for bracketed classes such as w-[37px], and runs that slow pattern on every
// line. Lessons are 80 MB of prose and code, so the dev server spent most of a minute on it before the first page
// could show. Only a line with a bracketed class needs it; any other line only has to be cut into words.
import extractor from 'tailwindcss/lib/lib/defaultExtractor.js';

const thorough = extractor.defaultExtractor({ tailwindConfig: { separator: ':', prefix: '' } });

// w-[37px], bg-black/[0.03], [&>p]:mt-2 and [mask-type:luminance]
const BRACKETED = /[-/]\[|\[[&@a-z][^\s\]]*[^\s:]*[:\]]/;
const WORD = /[^\s"'`<>(){}[\]=$\\#%,;|]*[a-z][^\s"'`<>(){}[\]=$\\#%,;|]*/g;

export default function classNames(line) {
  if (BRACKETED.test(line)) return thorough(line);
  const words = line.match(WORD);
  if (!words) return [];
  // A sentence can end at a class name: "Add `flex`." or "use flex: it lays out a row".
  return words.map((word) => word.replace(/^[.:]+|[.:]+$/g, ''));
}
