// The figures of the Sound part: a point going round a circle, a wave rounded to levels, a wave measured
// too seldom, and a WAV file with every byte explained. Each can be heard.
import { useEffect, useMemo, useRef, useState } from 'react'
import { heardAs, heightAt, toLevel, tone, toSample, wavFields, wavFile } from '../sound.js'
import { Chips, NumberBox } from './bitFigures.jsx'
import FileFields from './FileFields.jsx'

const minus = text => String(text).replace('-', '−')

/** play(heights, rate): plays quietly, and stops what was playing before. */
export function useSound() {
  const now = useRef(null)
  const stop = () => { if (now.current) { now.current.pause(); URL.revokeObjectURL(now.current.src); now.current = null } }
  useEffect(() => stop, [])
  return (heights, rate) => {
    stop()
    const audio = new Audio(URL.createObjectURL(new Blob([wavFile(heights, rate)], { type: 'audio/wav' })))
    audio.volume = 0.35
    now.current = audio
    audio.play().catch(() => {})
  }
}

const W = 640, H = 190, MID = H / 2
const up = height => MID - height * 74
const line = (f, steps = 480) => Array.from({ length: steps + 1 }, (_, i) => `${i ? 'L' : 'M'}${(i / steps * W).toFixed(1)} ${up(f(i / steps)).toFixed(1)}`).join('')

/** `curves`: [{ f, tone }] with f(0…1) a height. `dots`: [{ x, height, on }] with x 0…1. */
export function Wave({ curves = [], dots = [], label, levels = [] }) {
  return <svg className="bb-wave" viewBox={`-8 0 ${W + 16} ${H}`} role="img" aria-label={label}>
    {levels.map(l => <line key={l} className="level" x1="0" x2={W} y1={up(l)} y2={up(l)} />)}
    <line className="axis" x1="0" x2={W} y1={MID} y2={MID} />
    {curves.map((c, i) => <path key={i} className={c.tone} d={line(c.f)} />)}
    {dots.map((d, i) => <g key={i} className={d.on ? 'on' : ''}><line x1={d.x * W} x2={d.x * W} y1={MID} y2={up(d.height)} /><circle cx={d.x * W} cy={up(d.height)} r={d.on ? 6 : 4} /></g>)}
  </svg>
}

export function Circle({ samples: first = 16 }) {
  const [count, setCount] = useState(first)
  const [at, setAt] = useState(2)
  const [pitch, setPitch] = useState(440)
  const play = useSound()
  const i = Math.min(at, count), height = heightAt(i / count), a = 2 * Math.PI * i / count
  return <>
    <div className="bb-row"><Chips label="Measurements in one turn" options={[4, 8, 16, 32]} value={count} onChange={n => { setAt(Math.round(i / count * n)); setCount(n) }} /></div>
    <div className="bb-circle">
      <svg viewBox="-100 -95 200 190" role="img" aria-label={`A point on a circle, ${i} of ${count} steps round`}><circle className="ring" r="74" /><line className="axis" x1="-92" x2="92" y1="0" y2="0" /><line className="arm" x1="0" y1="0" x2={74 * Math.cos(a)} y2={-74 * Math.sin(a)} /><line className="drop" x1={74 * Math.cos(a)} y1="0" x2={74 * Math.cos(a)} y2={-74 * Math.sin(a)} /><circle className="point" r="7" cx={74 * Math.cos(a)} cy={-74 * Math.sin(a)} /></svg>
      <Wave label="The height of the point as it goes round" curves={[{ f: heightAt, tone: 'soft' }]} dots={Array.from({ length: count + 1 }, (_, k) => ({ x: k / count, height: heightAt(k / count), on: k === i }))} />
    </div>
    <div className="bb-row"><label className="bb-field"><span>Go round</span><input type="range" min="0" max={count} value={i} onChange={e => setAt(Number(e.target.value))} /></label><strong>step {i} of {count}</strong></div>
    <p className="bb-say" role="status">{i} of {count} steps is {(i / count).toFixed(3).replace(/\.?0+$/, '')} of a turn. The point is at height <strong>{minus(height.toFixed(2))}</strong>, and that number is the sample.</p>
    <div className="bb-row"><Chips label="Turns in a second" options={[220, 440, 880]} value={pitch} onChange={setPitch} /><button type="button" onClick={() => play(tone(pitch, 1, 44100), 44100)}>▶ Hear {pitch} turns a second</button></div>
  </>
}

const LOUD = { quiet: 0.2, normal: 0.9, 'too loud': 1.8 }
const tune = loud => [262, 330, 392, 523].flatMap(f => tone(f, 0.35, 22050).map((h, i, all) => h * loud * Math.min(1, i / 200, (all.length - i) / 600)))
export function Levels({ bits: first = 3 }) {
  const [bits, setBits] = useState(first)
  const [loud, setLoud] = useState('normal')
  const play = useSound()
  const wave = x => LOUD[loud] * heightAt(x * 2)
  const dots = Array.from({ length: 33 }, (_, i) => ({ x: i / 32, height: toLevel(wave(i / 32), bits).back }))
  const top = 2 ** bits, cut = dots.some(d => Math.abs(wave(d.x)) > 1)
  return <>
    <div className="bb-row"><Chips label="Bits for each sample" options={[1, 2, 3, 4, 8]} value={bits} onChange={setBits} /><Chips label="Sound" options={Object.keys(LOUD)} value={loud} onChange={setLoud} /></div>
    <Wave label={`A wave and its samples, rounded to ${top} levels`} levels={bits < 5 ? Array.from({ length: top }, (_, l) => l / (top - 1) * 2 - 1) : [-1, 1]} curves={[{ f: x => Math.max(-1.25, Math.min(1.25, wave(x))), tone: 'soft' }]} dots={dots} />
    <p className="bb-say" role="status"><strong>{top} levels.</strong> A sample is off by at most half the gap between two levels: {(1 / (top - 1)).toFixed(3)}.{cut ? ' And the tops of this wave are higher than the highest level, so they are cut flat.' : loud === 'quiet' ? ' The wave is so low that it uses only a few of the levels.' : ''}</p>
    <div className="bb-row"><button type="button" onClick={() => play(tune(Math.min(1, LOUD[loud])), 22050)}>▶ Before</button><button type="button" onClick={() => play(tune(LOUD[loud]).map(h => toLevel(h, bits).back), 22050)}>▶ With {bits} {bits === 1 ? 'bit' : 'bits'}</button><span className="bb-quiet">Turn your volume down first: the coarse ones buzz.</span></div>
  </>
}

export function TooFast({ frequency: first = 9 }) {
  const [frequency, setFrequency] = useState(first)
  const play = useSound()
  const rate = 8, heard = heardAs(frequency, rate)
  const slow = x => (heard.flipped ? -1 : 1) * heightAt(heard.frequency * x)
  return <>
    <div className="bb-row"><label className="bb-field"><span>Turns in a second</span><input type="range" min="1" max="17" value={frequency} onChange={e => setFrequency(Number(e.target.value))} /></label><strong>{frequency}</strong><span className="bb-quiet">measured 8 times a second</span></div>
    <Wave label={`A wave of ${frequency} turns a second, measured 8 times a second`} curves={[{ f: x => heightAt(frequency * x), tone: 'soft' }, { f: slow, tone: 'heard' }]} dots={Array.from({ length: 9 }, (_, i) => ({ x: i / 8, height: heightAt(frequency * i / 8) }))} />
    <p className="bb-legend"><span className="soft">the real wave</span><span className="heard">the slowest wave through the same dots</span></p>
    <p className="bb-say" role="status">{heard.frequency === frequency ? `The dots show the real wave: ${frequency} ${frequency === 1 ? 'turn' : 'turns'} a second.${frequency === 4 ? ' But only just: every dot falls on the middle line, so you\'d hear nothing.' : ''}` : heard.frequency === 0 ? 'Every dot falls at the same point of the wave. It looks like silence.' : `The dots fit a wave of only ${heard.frequency} ${heard.frequency === 1 ? 'turn' : 'turns'} a second${heard.flipped ? ', upside down' : ''}. Nobody who gets just the dots can know that it was ${frequency}.`}</p>
    <div className="bb-row"><button type="button" onClick={() => play(tone(frequency * 400, 1, 44100), 44100)}>▶ {(frequency * 400).toLocaleString('en')} turns, measured well</button><button type="button" onClick={() => play(tone(frequency * 400, 1, 3200), 3200)}>▶ The same, measured 3,200 times a second</button><span className="bb-quiet">400 times faster than drawn, so that you can hear it</span></div>
  </>
}

export function WavFile() {
  const [rate, setRate] = useState(8000)
  const [frequency, setFrequency] = useState(500)
  const play = useSound()
  const fields = useMemo(() => wavFields(tone(frequency, 0.5, 8000).map(h => toSample(h * 0.6)), rate), [rate, frequency])
  return <FileFields fields={fields} start={7}>
    <NumberBox label="Tone" value={frequency} low={100} high={2000} onChange={setFrequency} /><Chips label="Rate in the header" options={[4000, 8000, 16000]} value={rate} onChange={setRate} />
    <button type="button" onClick={() => play(tone(frequency, 0.5, 8000).map(h => h * 0.6), rate)}>▶ Play the file</button>
  </FileFields>
}
