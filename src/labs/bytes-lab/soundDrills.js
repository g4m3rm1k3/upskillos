// Practice for the part on sound. See drills.js for what make() returns.
import { heardAs } from './sound.js'

export const SOUND_DRILLS = {
  soundsize: {
    title: 'How big is a sound?',
    make(pick) {
      const rate = [8000, 16000, 22050, 44100, 48000][pick(0, 4)], seconds = pick(2, 10), bytes = pick(1, 2), channels = pick(1, 2)
      return {
        q: `A sound is **${seconds} seconds** long, with **${rate.toLocaleString('en')}** samples a second, **${bytes} ${bytes === 1 ? 'byte' : 'bytes'}** for each sample, ${channels === 1 ? 'one channel' : '**two** channels (left and right)'}. How many bytes?`,
        answer: rate * seconds * bytes * channels,
        hint: 'First the samples: rate × seconds. Then the bytes for each, and twice as many for stereo.',
        why: `${rate.toLocaleString('en')} × ${seconds} × ${bytes}${channels === 2 ? ' × 2' : ''} = ${(rate * seconds * bytes * channels).toLocaleString('en')} bytes.`,
      }
    },
  },
  tolevel: {
    title: 'Round to a level',
    make(pick) {
      const bits = pick(2, 4), top = 2 ** bits - 1, tenths = pick(-10, 10), level = Math.round((tenths / 10 + 1) / 2 * top), exact = (tenths / 10 + 1) / 2 * top
      if (Math.abs(exact % 1 - 0.5) < 1e-9) return this.make(pick)
      return {
        q: `A height goes from −1 to 1. It is stored with **${bits} bits**, so the levels are 0 to ${top}. Which level is the height **${String(tenths / 10).replace('-', '−')}**?`,
        answer: level,
        hint: `Move the height to 0…2 by adding 1, halve it to get 0…1, multiply by ${top}, and round.`,
        why: `(${String(tenths / 10).replace('-', '−')} + 1) ÷ 2 × ${top} = ${+exact.toFixed(2)}, and the nearest level is ${level}.`,
      }
    },
  },
  foldtone: {
    title: 'What do you hear?',
    make(pick) {
      const rate = [8000, 10000, 20000][pick(0, 2)], frequency = pick(1, rate / 500 * 2 - 1) * 250
      const heard = heardAs(frequency, rate).frequency, left = frequency % rate
      return {
        q: `A tone of **${frequency.toLocaleString('en')}** turns a second is measured **${rate.toLocaleString('en')}** times a second. How many turns a second do you hear when it is played?`,
        answer: heard,
        hint: `Half the rate is ${(rate / 2).toLocaleString('en')}. Below that the tone is safe. Above it, how far is it from ${rate.toLocaleString('en')}?`,
        why: heard === frequency ? `It isn't more than half the rate, ${(rate / 2).toLocaleString('en')}, so it stays what it is.` : `It is above half the rate, ${(rate / 2).toLocaleString('en')}. The distance to ${rate.toLocaleString('en')} is ${Math.abs(rate - left).toLocaleString('en')}, and that is what the samples show.`,
      }
    },
  },
  littlesize: {
    title: 'Read a number, small part first',
    make(pick) {
      const n = pick(257, 48000), low = n % 256, high = Math.floor(n / 256)
      return {
        q: `In a WAV header the rate is the four bytes **${low} ${high} 0 0**, the small part first. How many samples a second?`,
        answer: n,
        hint: 'Here the first byte counts ones, and the second counts groups of 256.',
        why: `${low} + ${high} × 256 = ${n.toLocaleString('en')}.`,
      }
    },
  },
}
