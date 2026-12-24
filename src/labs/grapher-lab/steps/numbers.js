// Module 1: Numbers and tokens. A calculator starts as text: it has to read "347" before it can add.
// Each step adds 3–15 lines to the learner's project. Checks pass on the reference after the step and fail before it.
const t = String.raw
const M = 'Numbers and tokens'

export const numbers = [
  {
    id: 'gr-first-calculate', module: M, title: 'A calculator reads text', minutes: 8,
    objective: 'Start your calculator with a file, calculator.js, and a calculate function that turns typed text into a number.',
    why: { title: 'Keys make characters, not numbers', story: 'When you press 4 then 2 on a calculator, it does not receive the number forty-two. It receives two characters, "4" and "2", one after the other. Everything a calculator does starts with turning text into numbers. By the end of this lab, the calculator you build will draw 3D surfaces, but it begins here.' },
    math: [
      'A **numeral** is the written form: the characters `4` and `2`. A **number** is the amount it stands for: forty-two. The same number has many numerals: `42`, `42.0`, `XLII`, `101010` in binary.',
      'In JavaScript, text in quotes is a **string**: `"42"` is two characters. `Number("42")` turns the numeral into the number. You can check the difference: `"42" + 1` sticks the characters together and gives `"421"`, but `Number("42") + 1` gives `43`.',
      'Our first calculator will be honest about what it can do: it reads one number and nothing else.',
    ],
    predict: { question: 'Our first calculate uses Number(text). What do you expect calculate("2+3") to give?', answer: '`NaN`, which means "not a number". Number only reads a single numeral; it does not know what + means. Teaching it + is what the next two modules are for.' },
    project: {"title":"Your project starts with one file","text":"Your calculator is a small JavaScript project, and it starts with one file, **calculator.js**: the front door, where text goes in and answers come out. Press **＋ New file** above the editor, call it calculator.js, and type the code below into it. As the calculator learns new jobs (reading text, building trees, drawing), each job gets its own file, the way real projects are organised."},
    code: [{ append: `// calculator.js: the front door of the calculator. Text goes in, answers come out.
function calculate(text) {
  return Number(text)
}` }],
    explain: [
      { code: 'function calculate(text) {', meaning: 'A function is a machine: text goes in, and whatever comes after return comes out.' },
      { code: '  return Number(text)', meaning: 'Number turns a numeral such as "42" into the number 42. Anything it cannot read becomes NaN.' },
    ],
    tryIt: ['calculate("42")', 'calculate("3.5")', '"42" + 1', 'calculate("42") + 1', 'calculate("2+3")'],
    checks: [
      { call: 'calculate("42")', expect: 42, message: 'calculate("42") should give the number 42, not the string "42".' },
      { call: 'calculate("3.5")', expect: 3.5, message: 'Return Number(text).' },
    ],
    quiz: [
      { q: 'What is the difference between "42" and 42 in JavaScript?', options: ['"42" is two characters of text; 42 is a number you can do arithmetic with', 'There is no difference', '"42" is bigger', '42 is a string'], answer: 0, why: 'Quotes make a string. "42" + 1 is "421", but 42 + 1 is 43.' },
      { q: 'Why does calculate("2+3") give NaN at this point?', options: ['Number reads a single numeral and does not understand +', 'JavaScript cannot add', 'The answer is too big', 'Because 2 + 3 is not a number'], answer: 0, why: 'Understanding operators is the job of the parser we build next.' },
    ],
  },
  {
    id: 'gr-place-value', module: M, title: 'Place value: reading digits one at a time', minutes: 12,
    objective: 'Read a whole number from text digit by digit, using place value instead of Number.',
    why: { title: 'Number cannot read "12+5"', story: 'To understand "12+5", a calculator has to read 12, stop at the +, then read 5. Number cannot stop part-way. So we read digits ourselves, one at a time, the way you read a number left to right.' },
    math: [
      'Place value says each digit is worth ten times the digit to its right: $347 = 3 \\times 100 + 4 \\times 10 + 7$.',
      'Reading left to right there is a neater way. Start at 0. For each digit, **multiply what you have by 10, then add the digit**: 0 → 3 → 34 → 347. Multiplying by 10 shifts every digit one place left, making room for the new one at the end.',
      'This trick is called **Horner\'s rule**. It also evaluates polynomials quickly, and the same pattern, "value times base plus digit", reads numbers in binary (base 2) or hexadecimal (base 16).',
      'Drag through the machine below to watch it read a number, then type the code that does the same thing.',
    ],
    notation: [{ tex: t`347 = ((0\cdot 10 + 3)\cdot 10 + 4)\cdot 10 + 7`, say: 'Horner\'s rule: multiply by ten, add the next digit, repeat.' }],
    widget: 'place-value',
    predict: { question: 'Reading "2024" with the rule "times 10, plus the digit", what are the values after each digit?', answer: '0 → 2 → 20 → 202 → 2024. The 0 digit still matters: it shifts the 2 into the hundreds.' },
    project: {"title":"A second file: tokens.js","text":"Reading characters is a different job from answering questions, so it gets its own file, **tokens.js**. One job per file means that when something goes wrong with reading numbers, you know which file to open. The tabs above the editor switch between files. For now the two files do not need each other; that changes in step 14."},
    proof: {"title":"Why “times ten, plus the digit” gives place value","claim":"Reading the digits $d_1 d_2 \\dots d_n$ with the rule $v \\to 10v + d$, starting from $v = 0$, ends with $d_1 10^{n-1} + d_2 10^{n-2} + \\dots + d_n$.","steps":["After reading one digit, $v = d_1$: true for $n = 1$.","Suppose after $k$ digits $v = d_1 10^{k-1} + \\dots + d_k$. Reading one more digit gives $10v + d_{k+1} = d_1 10^{k} + \\dots + d_k 10 + d_{k+1}$: every earlier digit moves up one place, and the new digit lands in the ones place.","So the claim holds for $k + 1$ digits whenever it holds for $k$. Since it holds for 1 digit, it holds for any number of digits. This way of proving is called **induction**: a first case, and a step that carries the truth from each case to the next."]},
    code: [{ append: `function isDigit(ch) {
  return ch >= '0' && ch <= '9'
}

function readNumber(text, start) {
  let value = 0
  let i = start
  while (i < text.length && isDigit(text[i])) {
    value = value * 10 + Number(text[i])
    i = i + 1
  }
  return { value: value, end: i }
}` }],
    explain: [
      { code: 'function isDigit(ch) {', meaning: 'A small question with a yes-or-no answer: is this one character a digit? Giving it a name makes the loop below read like English.' },
      { code: "  return ch >= '0' && ch <= '9'", meaning: 'Characters have an order, so "is it between 0 and 9?" tells us whether ch is a digit.' },
      { code: 'function readNumber(text, start) {', meaning: 'Read a number that begins at position start (positions count from 0).' },
      { code: 'let value = 0', meaning: 'The running total starts at 0, the value of having read no digits yet. `let` (not `const`) because it changes every pass.' },
      { code: 'let i = start', meaning: '`i` is our finger on the text: the position of the character we are about to read.' },
      { code: '  while (i < text.length && isDigit(text[i])) {', meaning: 'Keep going while there are characters left and the current one is a digit. It stops at + or at the end.' },
      { code: '    value = value * 10 + Number(text[i])', meaning: 'Horner\'s rule: shift what we have one place left, add the new digit.' },
      { code: 'i = i + 1', meaning: 'Move the finger one character to the right. Forget this line and the loop reads the same digit forever.' },
      { code: '  return { value: value, end: i }', meaning: 'Give back two things: the number, and where it ended, so the caller knows where to carry on reading.' },
    ],
    trace: { title: 'readNumber("347", 0), one pass of the loop per row', columns: ['i', 'text[i]', 'value * 10 + digit', 'value'], rows: [['0', '"3"', '0 × 10 + 3', '3'], ['1', '"4"', '3 × 10 + 4', '34'], ['2', '"7"', '34 × 10 + 7', '347'], ['3', '(end)', 'loop stops', '347']] },
    tryIt: ['readNumber("347", 0)', 'readNumber("12+5", 0)', 'readNumber("12+5", 3)', 'isDigit("7")', 'isDigit("+")'],
    checks: [
      { call: 'readNumber("347", 0)', expect: { value: 347, end: 3 }, message: 'readNumber("347", 0) should give { value: 347, end: 3 }.' },
      { call: 'readNumber("12+5", 0)', expect: { value: 12, end: 2 }, message: 'It should stop at the + and report end: 2.' },
      { call: 'readNumber("12+5", 3)', expect: { value: 5, end: 4 }, message: 'Start reading at position start, not at 0.' },
      { call: 'isDigit("x")', expect: false, message: 'isDigit should be false for a letter.' },
    ],
    quiz: [
      { q: 'Using "times 10, plus the digit", what comes after 58 when the next digit is 1?', options: ['581', '59', '580', '68'], answer: 0, why: '58 × 10 + 1 = 581.' },
      { q: 'The same rule in base 2 is "times 2, plus the digit". What number is the binary numeral 1011?', options: ['11', '1011', '8', '13'], answer: 0, why: '0 → 1 → 2 → 5 → 11.' },
    ],
  },
  {
    id: 'gr-decimals', module: M, title: 'Decimals, and why 0.1 + 0.2 is not 0.3', minutes: 12,
    objective: 'Read digits after a decimal point, and meet the rounding error every calculator lives with.',
    why: { title: 'Graphs need 0.5, 2.75 and 3.14', story: 'Almost every number on a graph has a fractional part. After the point, place value runs the other way: each digit is worth a tenth of the one before it.' },
    math: [
      'After the point the places are tenths, hundredths, thousandths: $2.75 = 2 + 7 \\times 0.1 + 5 \\times 0.01$.',
      'So once we pass the point, we keep a **place** that starts at 0.1 and shrinks by a factor of 10 each digit. Each digit adds digit × place.',
      'Now a surprise. Computers store numbers in **binary**, and in binary 0.1 never ends, just as 1/3 = 0.333… never ends in decimal. So the computer keeps a tiny rounded version, and `0.1 + 0.2` gives `0.30000000000000004`. Every calculator rounds before it shows you the answer. Our checks compare numbers with a small tolerance for the same reason.',
    ],
    notation: [{ tex: t`2.75 = 2 + 7\cdot\tfrac{1}{10} + 5\cdot\tfrac{1}{100}`, say: 'Each place after the point is worth a tenth of the place before.' }],
    predict: { question: 'Reading "0.25", what are place and value after each digit after the point?', answer: 'After 2: value 0.2, place becomes 0.01. After 5: value 0.2 + 0.05 = 0.25, place becomes 0.001.' },
    proof: {"title":"Why 0.1 cannot be stored exactly","claim":"No finite binary fraction equals $\\tfrac{1}{10}$.","steps":["A binary fraction with $n$ digits after the point is a whole number over $2^n$, such as $0.101_2 = \\tfrac{5}{8}$.","If $\\tfrac{1}{10} = \\tfrac{k}{2^n}$, then $2^n = 10k = 2 \\cdot 5 \\cdot k$, so 5 would divide $2^n$.","But $2^n$ is $2 \\times 2 \\times \\dots \\times 2$, and its only prime factor is 2. So 5 never divides it, and no such $k$ exists.","The computer stores the nearest binary fraction instead. The same argument shows which fractions *are* exact: those whose denominator is a power of 2, such as 0.5, 0.25 and 0.375."]},
    code: [{ replace: 'readNumber', code: `function readNumber(text, start) {
  let value = 0
  let i = start
  while (i < text.length && isDigit(text[i])) {
    value = value * 10 + Number(text[i])
    i = i + 1
  }
  if (text[i] === '.') {
    i = i + 1
    let place = 0.1
    while (i < text.length && isDigit(text[i])) {
      value = value + Number(text[i]) * place
      place = place / 10
      i = i + 1
    }
  }
  return { value: value, end: i }
}` }],
    explain: [
      { code: "  if (text[i] === '.') {", meaning: 'The first loop stopped. If it stopped at a decimal point, read the fractional part.' },
      { code: '    let place = 0.1', meaning: 'The first digit after the point is worth tenths.' },
      { code: '      value = value + Number(text[i]) * place', meaning: 'Add this digit times what its place is worth.' },
      { code: '      place = place / 10', meaning: 'The next place is worth a tenth as much.' },
    ],
    trace: { title: 'readNumber("2.75", 0)', columns: ['char', 'place', 'value'], rows: [['"2"', '—', '2'], ['"."', '0.1', '2'], ['"7"', '0.1 → 0.01', '2.7'], ['"5"', '0.01 → 0.001', '2.75']] },
    tryIt: ['readNumber("2.75", 0)', 'readNumber(".5", 0)', 'readNumber("3.14+1", 0)', '0.1 + 0.2', '0.1 + 0.2 === 0.3'],
    checks: [
      { call: 'readNumber("2.75", 0)', expect: { value: 2.75, end: 4 }, message: 'readNumber("2.75", 0) should give 2.75 and end: 4.' },
      { call: 'readNumber(".5", 0)', expect: { value: 0.5, end: 2 }, message: 'A number may start with the point: ".5" is 0.5.' },
      { call: 'readNumber("3.14+1", 0)', expect: { value: 3.14, end: 4 }, message: 'Stop at the + after the fractional part.' },
    ],
    quiz: [
      { q: 'Why does 0.1 + 0.2 give 0.30000000000000004?', options: ['0.1 has no exact binary form, so the computer stores a rounded value', 'JavaScript has a bug in +', 'The decimal point was read wrongly', 'Because 0.3 is irrational'], answer: 0, why: 'Like 1/3 in decimal, 1/10 repeats forever in binary and has to be rounded.' },
      { q: 'What is the digit 4 worth in 0.047?', options: ['4 hundredths', '4 tenths', '4 thousandths', '40'], answer: 0, why: 'Tenths, hundredths: the 4 is in the second place after the point.' },
    ],
  },
  {
    id: 'gr-tokens', module: M, title: 'Tokens: the words of a calculation', minutes: 12,
    objective: 'Split text such as "12+3*4" into a list of tokens: numbers and operators.',
    why: { title: 'Read words, not letters', story: 'You read "12+3*4" as five things: twelve, plus, three, times, four. Not as six separate characters. A calculator does the same first step, called tokenizing. It makes everything after it simpler, because the parser never has to think about digits again.' },
    math: [
      'A **token** is one meaningful piece: a whole number, or one operator. "12+3*4" has 6 characters but 5 tokens.',
      'We store each token as a small object with a **type** and a **value**: `{ type: \'number\', value: 12 }` or `{ type: \'op\', value: \'+\' }`.',
      'The tokenizer walks along the text. At a digit (or a point) it calls readNumber, which reads the whole number and says where it ended. Anything else becomes a one-character operator.',
    ],
    predict: { question: 'How many tokens are in "3.5*(20-4)"?', answer: 'Seven: 3.5, *, (, 20, -, 4, ). The number 3.5 is one token even though it has three characters.' },
    code: [{ append: `function tokenize(text) {
  const tokens = []
  let i = 0
  while (i < text.length) {
    const ch = text[i]
    if (isDigit(ch) || ch === '.') {
      const number = readNumber(text, i)
      tokens.push({ type: 'number', value: number.value })
      i = number.end
    } else {
      tokens.push({ type: 'op', value: ch })
      i = i + 1
    }
  }
  return tokens
}` }],
    explain: [
      { code: 'function tokenize(text) {', meaning: 'Turn a whole line of text into a list of tokens, the words of a calculation.' },
      { code: '  const tokens = []', meaning: 'An empty list. push adds a token to the end of it.' },
      { code: 'let i = 0', meaning: 'Start reading at the first character, position 0.' },
      { code: 'while (i < text.length) {', meaning: 'Keep going until the finger has passed the last character.' },
      { code: 'const ch = text[i]', meaning: 'The character under the finger. Each branch below decides what kind of token starts here.' },
      { code: "    if (isDigit(ch) || ch === '.') {", meaning: 'A digit or a point starts a number. || means "or".' },
      { code: 'const number = readNumber(text, i)', meaning: 'Hand the work to readNumber, which reads all the digits from here and tells us where it stopped.' },
      { code: 'tokens.push({ type: \'number\', value: number.value })', meaning: 'Record one number token. The token keeps the value, not the characters: "007" and "7" become the same token.' },
      { code: '      i = number.end', meaning: 'Jump past the whole number in one go, using the end that readNumber reported.' },
      { code: "      tokens.push({ type: 'op', value: ch })", meaning: 'Anything else is an operator, one character long.' },
      { code: 'i = i + 1', meaning: 'An operator is one character, so the next token starts one place along.' },
      { code: 'return tokens', meaning: 'The finished list, in reading order.' },
    ],
    trace: { title: 'tokenize("12+3")', columns: ['i', 'ch', 'action', 'tokens so far'], rows: [['0', '"1"', 'readNumber reads 12, ends at 2', '[12]'], ['2', '"+"', 'operator', '[12, +]'], ['3', '"3"', 'readNumber reads 3, ends at 4', '[12, +, 3]']] },
    tryIt: ['tokenize("12+3*4")', 'tokenize("3.5*(20-4)")', 'tokenize("2^10")', 'tokenize("1 + 2")'],
    checks: [
      { call: 'tokenize("12+3")', expect: [{ type: 'number', value: 12 }, { type: 'op', value: '+' }, { type: 'number', value: 3 }], message: 'tokenize("12+3") should give three tokens: 12, +, 3.' },
      { call: 'tokenize("2.5*(4)")', expect: [{ type: 'number', value: 2.5 }, { type: 'op', value: '*' }, { type: 'op', value: '(' }, { type: 'number', value: 4 }, { type: 'op', value: ')' }], message: 'Brackets and * are operator tokens; 2.5 is one number token.' },
    ],
    quiz: [
      { q: 'Why does the tokenizer jump to number.end instead of adding 1 to i?', options: ['A number can be several characters long; jumping skips all of them at once', 'To go faster', 'Because numbers are always 2 characters', 'It makes no difference'], answer: 0, why: 'Adding 1 would read "12" as 12 and then again as 2.' },
      { q: 'What does tokenize("1 + 2") do with the spaces at this point?', options: ['Turns each space into an operator token, which is wrong', 'Skips them', 'Stops reading', 'Turns them into zeros'], answer: 0, why: 'Our tokenizer treats anything that is not a number as an operator. The next step fixes that.' },
    ],
  },
  {
    id: 'gr-spaces-errors', module: M, title: 'Spaces, and errors that help', minutes: 10,
    objective: 'Skip spaces, accept only real operators, and report anything else with a clear message.',
    why: { title: 'People type spaces, and typos', story: 'People type "1 + 2" with spaces, and sometimes press a wrong key. A good calculator ignores the spaces and points at the typo. A bad one gives a confusing answer, or worse, a wrong one.' },
    math: [
      'The operators our calculator will understand are `+ - * / ^` and the brackets `( )`. The caret `^` means "to the power of": `2^3` is $2^3 = 8$. Most calculators, including the TI-Nspire, use it.',
      'Any other character is a mistake, and the calculator should say exactly which one, and where. Positions count from 1 for people (the first character), even though JavaScript counts from 0.',
      '`throw new Error(message)` stops the program with a message. Later, the calculator page will catch it and show it instead of an answer.',
    ],
    predict: { question: 'With this step, what should tokenize("2 $ 3") do?', answer: 'Stop with an error saying it does not know the symbol "$" at position 3. The spaces are skipped, the $ is not an operator.' },
    explainBack: {"prompt":"In your own words: how does tokenize turn \"12.5 + 3\" into tokens? Mention the finger `i`, readNumber, and what happens at the space.","model":"The finger i starts at 0. The character there is a digit, so tokenize hands over to readNumber, which reads 1, 2, the point and 5 into the number 12.5 and reports where it stopped (position 4). tokenize records a number token and moves i there. The space is skipped by moving i on by one. The + is one of the known operators, so it becomes an op token. Then 3 is read the same way as 12.5. The result is [number 12.5, op +, number 3]. Any character that is not a digit, point, space or known operator stops the whole thing with an error that names the symbol and its position."},
    code: [{ replace: 'tokenize', code: `function tokenize(text) {
  const tokens = []
  let i = 0
  while (i < text.length) {
    const ch = text[i]
    if (isDigit(ch) || ch === '.') {
      const number = readNumber(text, i)
      tokens.push({ type: 'number', value: number.value })
      i = number.end
    } else if (ch === ' ') {
      i = i + 1
    } else if ('+-*/^()'.includes(ch)) {
      tokens.push({ type: 'op', value: ch })
      i = i + 1
    } else {
      throw new Error('I don\\'t know the symbol "' + ch + '" (position ' + (i + 1) + ')')
    }
  }
  return tokens
}` }],
    explain: [
      { code: "    } else if (ch === ' ') {", meaning: 'A space: move on without making a token.' },
      { code: "    } else if ('+-*/^()'.includes(ch)) {", meaning: 'Is ch one of the seven characters in this string? Only those become operators.' },
      { code: "      throw new Error('I don\\'t know the symbol \"' + ch + '\" (position ' + (i + 1) + ')')", meaning: 'Anything else stops tokenizing with a message. The + here joins pieces of text; i + 1 turns position 0 into "position 1" for people.' },
    ],
    tryIt: ['tokenize("1 + 2")', 'tokenize("  7*  6 ")', 'tokenize("2 $ 3")', 'tokenize("4x")'],
    checks: [
      { call: 'tokenize(" 1 + 2 ")', expect: [{ type: 'number', value: 1 }, { type: 'op', value: '+' }, { type: 'number', value: 2 }], message: 'Spaces should be skipped, not turned into tokens.' },
      { call: 'tokenize("2 $ 3")', throws: true, message: 'A character that is not a digit, a point, a space or an operator should throw an Error.' },
      { call: '(() => { try { tokenize("12#") } catch (e) { return e.message.includes("3") } })()', expect: true, message: 'The error message should give the position, counting from 1: "#" in "12#" is at position 3.' },
    ],
    quiz: [
      { q: 'Why is it better to throw an error than to skip an unknown symbol?', options: ['Skipping could silently give a wrong answer to a mistyped sum', 'Errors are faster', 'JavaScript requires it', 'Skipping is impossible'], answer: 0, why: 'If "2$3" quietly became 23, the learner would trust a wrong result.' },
      { q: 'What is 2^5?', options: ['32', '10', '7', '25'], answer: 0, why: '2 × 2 × 2 × 2 × 2 = 32.' },
    ],
  },
]
