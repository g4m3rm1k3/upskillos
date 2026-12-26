// Bytes and Text: what a byte can hold, several bytes as one number, the ASCII table, how UTF-8 packs a
// character, and line endings. A page of the reference library; lessons link to a section of it with
// #/look-up/bytes?at=<section id>. The figures are the ones the Software Engineering lessons use.
import { useEffect, useRef } from 'react'
import { PackUtf8, PlaceValue, Switches } from '../labs/project-studio/figures/swe.jsx'
import '../labs/project-studio/figures/figure.css'
import './BytesReferencePage.css'

const SECTIONS = [['byte', 'One byte'], ['numbers', 'Several bytes, one number'], ['ascii', 'ASCII table'], ['utf-8', 'UTF-8'], ['newlines', 'Line endings'], ['python', 'In Python']]
const CONTROL = { 0: 'NUL', 7: 'BEL', 8: 'BS', 9: 'TAB', 10: 'LF', 13: 'CR', 27: 'ESC', 32: 'space', 127: 'DEL' }

function Table({ head, rows }) {
  return (
    <div className="bytes-ref-table"><table>
      <thead><tr>{head.map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
      <tbody>{rows.map((row, i) => <tr key={i}>{row.map((cell, k) => <td key={k}>{cell}</td>)}</tr>)}</tbody>
    </table></div>
  )
}
const Figure = ({ children }) => <div className="bytes-ref-fig ps-figure">{children}</div>
// 110xxxxx, with the bits UTF-8 fixes in orange.
const Pattern = ({ text }) => text.split(' ').map((byte, i) => <code key={i}>{i > 0 && ' '}<span className="bytes-ref-marker">{byte.replace(/x/g, '')}</span>{byte.replace(/[01]/g, '')}</code>)

export default function BytesReferencePage({ at }) {
  const root = useRef(null)
  const show = id => root.current?.querySelector(`#bytes-${id}`)?.scrollIntoView({ block: 'start' })
  useEffect(() => { if (at) show(at) }, [at])
  const title = id => <h2 id={`bytes-${id}`}>{SECTIONS.find(([key]) => key === id)[1]}</h2>
  return (
    <div className="bytes-ref" ref={root}>
      <h1>Bytes and Text</h1>
      <p>What a byte can hold, and the rules that turn bytes into numbers and characters.</p>
      <nav aria-label="Sections">{SECTIONS.map(([id, label]) => <button key={id} onClick={() => show(id)}>{label}</button>)}</nav>

      {title('byte')}
      <p>A byte is eight switches (<b>bits</b>), each off (0) or on (1). Every switch you add doubles the number of patterns, so eight give 2⁸ = 256. Counting from 0, they number 0 to 255. Each switch is worth twice the one to its right.</p>
      <Figure><Switches /></Figure>

      {title('numbers')}
      <p>One byte runs out at 255. The next value needs a second byte, which counts how many times the first one ran out. It ran out after 256 values, so the second byte counts 256s, exactly as the tens digit counts how many times the ones ran out after ten.</p>
      <Figure><PlaceValue /></Figure>
      <Table head={['Bytes', 'Bits', 'Largest whole number']} rows={[['1', '8', '255'], ['2', '16', '65,535'], ['3', '24', '16,777,215'], ['4', '32', '4,294,967,295'], ['8', '64', '18,446,744,073,709,551,615']]} />
      <p>Which byte comes first is a choice. <b>Big-endian</b> puts the byte worth most first, as we write digits. <b>Little-endian</b> puts the ones byte first, as most processors do. The bytes 104, 105 are 26,729 in the first order and 26,984 in the second.</p>

      {title('ascii')}
      <p>ASCII numbers 128 characters, 0 to 127: what fits in seven bits. The numbers are an agreement, but not a random one. A small letter is its capital plus 32 (<code>A</code> 65, <code>a</code> 97), so one switch changes the case. The digit <code>0</code> is 48, so a digit's code minus 48 is its value. The grey ones are control codes, which print nothing.</p>
      <div className="bytes-ref-ascii">{Array.from({ length: 128 }, (_, n) => {
        const control = n < 33 || n === 127
        return <div key={n} data-control={control}><b>{control ? CONTROL[n] ?? '·' : String.fromCharCode(n)}</b><small>{n}</small></div>
      })}</div>

      {title('utf-8')}
      <p>Unicode gives every character a number. UTF-8 is a way to write that number in one to four bytes. The bits in orange are fixed: they tell a reader what kind of byte it is looking at. The <code>x</code> bits carry the number.</p>
      <Table head={['Character numbers', 'Pattern', 'Room']} rows={[
        ['0 to 127', <Pattern key="p" text="0xxxxxxx" />, '7 bits'],
        ['128 to 2,047', <Pattern key="p" text="110xxxxx 10xxxxxx" />, '11 bits'],
        ['2,048 to 65,535', <Pattern key="p" text="1110xxxx 10xxxxxx 10xxxxxx" />, '16 bits'],
        ['65,536 to 1,114,111', <Pattern key="p" text="11110xxx 10xxxxxx 10xxxxxx 10xxxxxx" />, '21 bits'],
      ]} />
      <Figure><PackUtf8 /></Figure>
      <Table head={['A byte of', 'Starts with', 'Means']} rows={[
        ['0 to 127', <Pattern key="p" text="0" />, 'A whole character, the same as ASCII'],
        ['128 to 191', <Pattern key="p" text="10" />, 'Continues a character'],
        ['194 to 223', <Pattern key="p" text="110" />, 'Starts a character of two bytes'],
        ['224 to 239', <Pattern key="p" text="1110" />, 'Starts a character of three bytes'],
        ['240 to 244', <Pattern key="p" text="11110" />, 'Starts a character of four bytes'],
        ['192, 193, 245 to 255', '', 'Never appears in UTF-8'],
      ]} />

      {title('newlines')}
      <p>A line ends with a control code. The names come from typewriters: <b>line feed</b> (LF, 10) moved the paper up a line, and <b>carriage return</b> (CR, 13) moved back to the left edge.</p>
      <Table head={['Where', 'Ends a line with', 'Bytes', 'In Python']} rows={[['macOS, Linux, Git, most tools', 'LF', '10', <code key="c">{'"\\n"'}</code>], ['Many Windows programs', 'CR LF', '13 10', <code key="c">{'"\\r\\n"'}</code>]]} />

      {title('python')}
      <Table head={['You write', 'You get']} rows={[
        ['ord("é")', '233, the character’s number'], ['chr(233)', "'é'"], ['"é".encode("utf-8")', "b'\\xc3\\xa9'"], ['list("é".encode("utf-8"))', '[195, 169]'],
        ['bytes([195, 169]).decode("utf-8")', "'é'"], ['format(195, "08b")', "'11000011'"], ['int("11000011", 2)', '195'], ['int.from_bytes(b"hi", "big")', '26729'], ['divmod(26729, 256)', '(104, 105)'],
      ].map(([a, b]) => [<code key="a">{a}</code>, <code key="b">{b}</code>])} />
    </div>
  )
}
