// The rules behind the part on sound: a wave measured many times a second, rounded to levels, folded when
// it is too fast, and a WAV file whose every byte is explained. No React here.

/** The height of a wave after `turns` full turns, from -1 to 1. */
export const heightAt = turns => Math.sin(2 * Math.PI * turns)
export const tone = (frequency, seconds, rate) => Array.from({ length: Math.round(seconds * rate) }, (_, i) => heightAt(frequency * i / rate))

/** A height rounded to one of 2^bits levels. What is louder than 1 is cut flat first. */
export function toLevel(height, bits) {
  const top = 2 ** bits - 1, held = Math.max(-1, Math.min(1, height))
  const level = Math.round((held + 1) / 2 * top)
  return { level, back: level / top * 2 - 1, cut: held !== height }
}

/** The frequency you hear when a tone is measured `rate` times a second. `flipped`: the wave comes out upside down. */
export function heardAs(frequency, rate) {
  const left = frequency % rate
  return left > rate / 2 ? { frequency: rate - left, flipped: true } : { frequency: left, flipped: false }
}

const letters = text => [...text].map(c => c.charCodeAt(0))
const little = (n, count) => Array.from({ length: count }, (_, i) => Math.floor((n < 0 ? n + 256 ** count : n) / 256 ** i) % 256)
export const toSample = height => Math.round(Math.max(-1, Math.min(1, height)) * 32767)

/** A WAV file of 16-bit samples, as fields: [{ part, name, bytes, says }]. */
export function wavFields(samples, rate) {
  const data = samples.flatMap(s => little(s, 2)), more = 36 + data.length
  return [
    { part: 'What is it?', name: 'RIFF', bytes: letters('RIFF'), says: 'The letters RIFF: a file made of labelled chunks. Sounds and some films are stored this way.' },
    { part: 'What is it?', name: 'bytes to come', bytes: little(more, 4), says: `How much of the file follows this field: ${more} bytes, the small part first. A reader can see from it whether the file was cut short.` },
    { part: 'What is it?', name: 'WAVE', bytes: letters('WAVE'), says: 'The letters WAVE: the chunks that follow describe a sound.' },
    { part: 'How to read it', name: 'fmt', bytes: letters('fmt '), says: 'The name of the format chunk. A name always has four letters, so the last one here is a space.' },
    { part: 'How to read it', name: 'length', bytes: little(16, 4), says: 'The format chunk has 16 bytes of data.' },
    { part: 'How to read it', name: 'method', bytes: little(1, 2), says: '1 means that the samples are plain numbers and not packed in any way.' },
    { part: 'How to read it', name: 'channels', bytes: little(1, 2), says: '1 channel: one loudspeaker. Stereo has 2, and then the samples for left and right take turns.' },
    { part: 'How to read it', name: 'rate', bytes: little(rate, 4), says: `How many samples are played in a second: ${rate.toLocaleString('en')}. With the wrong number here the same samples sound too high and too fast, or too low and too slow.` },
    { part: 'How to read it', name: 'bytes a second', bytes: little(rate * 2, 4), says: `${rate.toLocaleString('en')} samples of 2 bytes: ${(rate * 2).toLocaleString('en')} bytes a second. A player uses it to know how much to load ahead.` },
    { part: 'How to read it', name: 'bytes a step', bytes: little(2, 2), says: 'The bytes for one moment, all channels together: 1 channel × 2 bytes.' },
    { part: 'How to read it', name: 'bits', bytes: little(16, 2), says: '16 bits for each sample, so a height is a whole number from −32,768 to 32,767.' },
    { part: 'The sound', name: 'data', bytes: letters('data'), says: 'The name of the chunk that holds the samples.' },
    { part: 'The sound', name: 'length', bytes: little(data.length, 4), says: `${data.length} bytes of samples: ${samples.length} samples of 2 bytes.` },
    { part: 'The sound', name: 'samples', bytes: data, says: `The heights, two bytes each, the small part first. The first few are ${samples.slice(0, 4).join(', ').replaceAll('-', '−')}.` },
  ]
}

/** The same file as bytes for a player, made quickly for long sounds. */
export function wavFile(heights, rate) {
  const head = wavFields([], rate).flatMap(f => f.bytes)
  const file = new Uint8Array(44 + heights.length * 2), view = new DataView(file.buffer)
  file.set(head)
  view.setUint32(4, 36 + heights.length * 2, true)
  view.setUint32(40, heights.length * 2, true)
  heights.forEach((height, i) => view.setInt16(44 + i * 2, toSample(height), true))
  return file
}
