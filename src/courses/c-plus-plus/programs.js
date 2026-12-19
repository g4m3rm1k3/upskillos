// The course's programs, loaded when a lab asks for one. scripts/run_cpp_programs.mjs compiles
// and runs them all, and keeps what each prints beside it in a .out.txt.

const load = (files) => Object.fromEntries(Object.entries(files).map(([path, read]) => [path.replace('./programs/', ''), read]))
const FILES = load(import.meta.glob('./programs/**/*.{cpp,cmake,txt,h}', { query: '?raw', import: 'default' }))

const read = async (path) => (FILES[path] ? (await FILES[path]()).replace(/\r\n/g, '\n') : null)

/** One program by name, such as "loops/while": { code, output, input, headers }. */
export async function loadProgram(name, language = 'cpp') {
  const [code, output, input] = await Promise.all([read(`${name}.${language}`), read(`${name}.out.txt`), read(`${name}.in.txt`)])
  if (code === null) throw new Error(`There is no program called ${name}.`)
  return { code, output, input: input ?? '', headers: await headersFor(code) }
}

/** The headers we supply for libraries the online compiler does not have, if the code includes one. */
export async function headersFor(code) {
  const headers = Object.keys(FILES).filter((path) => path.startsWith('headers/')).map((path) => path.replace('headers/', ''))
  if (!headers.some((header) => code.includes(header))) return {}
  return Object.fromEntries(await Promise.all(headers.map(async (header) => [header, await read(`headers/${header}`)])))
}
