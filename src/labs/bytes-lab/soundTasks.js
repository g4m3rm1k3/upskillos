// The Python of the part on sound. See tasks.js for how a task is made. `play` is the lab's own helper:
// the page finds the Sound that a Run gives, draws its wave and plays it.
const c = (call, expected, why) => ({ call, expected, why })

const PLAY = `
class Sound:
    """What play() gives. The page draws it and plays it."""
    def __init__(self, heights, rate):
        self.heights = heights
        self.rate = rate
    def __repr__(self):
        return f"a sound of {len(self.heights)} samples, {self.rate} a second"

def play(heights, rate):
    return Sound(heights, rate)
`
const READ_WAV = `
def read_back(data):
    """Python's own WAV reader. Gives (channels, bytes for a sample, rate, the samples)."""
    import wave, io
    with wave.open(io.BytesIO(data)) as sound:
        raw = sound.readframes(sound.getnframes())
        samples = [int.from_bytes(raw[i:i + 2], "little", signed=True) for i in range(0, len(raw), 2)]
        return sound.getnchannels(), sound.getsampwidth(), sound.getframerate(), samples
`

export const SOUND_TASKS = {
  tone: {
    title: 'A tone you can hear',
    prelude: PLAY,
    call: 'play(tone(440, 1, 8000), 8000)',
    prompt: '`tone(frequency, seconds, rate)` gives the list of heights: `seconds * rate` of them. Sample number `i` is taken after `i / rate` seconds.\n\n`mix(first, second)` plays two sounds of the same length at once: at each moment, half the one height plus half the other.\n\n`math.sin(2 * math.pi * turns)` is the height after that many turns. **Press Run to hear it.** `play` is the lab\'s helper. Then try `play(mix(tone(440, 1, 8000), tone(660, 1, 8000)), 8000)` in the Run box.',
    starter: `import math


def tone(frequency, seconds, rate):
    heights = []
    for i in range(int(seconds * rate)):
        turns = 0                       # how many turns by now?
        heights.append(math.sin(2 * math.pi * turns))
    return heights


def mix(first, second):
    return first
`,
    solution: `import math


def tone(frequency, seconds, rate):
    heights = []
    for i in range(int(seconds * rate)):
        turns = frequency * i / rate    # i / rate seconds have gone by
        heights.append(math.sin(2 * math.pi * turns))
    return heights


def mix(first, second):
    heights = []
    for i in range(len(first)):
        heights.append(first[i] / 2 + second[i] / 2)
    return heights
`,
    hints: ['After `i / rate` seconds, a point that goes round `frequency` times a second has made `frequency * i / rate` turns.', '`mix` goes through both lists with the same `i`, and adds half of each.'],
    cases: [c('tone(1, 1, 4)', [0, 1, 0, -1], 'one turn, measured four times'), c('tone(2, 1, 8)', [0, 1, 0, -1, 0, 1, 0, -1], 'twice as fast: two turns'), c('len(tone(440, 2, 8000))', 16000, 'two seconds'), c('tone(100, 0.01, 800)', [0, 0.707107, 1, 0.707107, 0, -0.707107, -1, -0.707107], 'one hundredth of a second'), c('mix([1, 0, -1], [1, 1, 1])', [1, 0.5, 0], 'half of each'), c('mix([1, -1], [-1, 1])', [0, 0], 'opposite waves cancel')],
  },
  levels: {
    title: 'Store a sound in a few bits',
    prelude: PLAY,
    call: 'play(coarse(TUNE, 3), 8000)',
    prompt: '- `store(height, bits)` gives the level, a whole number from 0 to `2 ** bits - 1`. A height above 1 or below −1 is held at 1 or −1 first.\n- `restore(level, bits)` gives the height of a level back.\n- `coarse(heights, bits)` stores and restores a whole sound.\n\n`round(2.7)` gives the nearest whole number. **Press Run and listen**, then try 8, 2 and 1 bits.',
    starter: `import math

TUNE = [math.sin(2 * math.pi * f * i / 8000) * 0.9 for f in (262, 330, 392, 523) for i in range(2400)]


def store(height, bits):
    top = 2 ** bits - 1
    return 0                      # move, stretch, round


def restore(level, bits):
    top = 2 ** bits - 1
    return 0.0                    # the same steps backwards


def coarse(heights, bits):
    return heights
`,
    solution: `import math

TUNE = [math.sin(2 * math.pi * f * i / 8000) * 0.9 for f in (262, 330, 392, 523) for i in range(2400)]


def store(height, bits):
    top = 2 ** bits - 1
    held = max(-1, min(1, height))
    return round((held + 1) / 2 * top)


def restore(level, bits):
    top = 2 ** bits - 1
    return level / top * 2 - 1


def coarse(heights, bits):
    result = []
    for height in heights:
        result.append(restore(store(height, bits), bits))
    return result
`,
    hints: ['`(height + 1) / 2` moves −1…1 to 0…1. Multiply by `top`, then `round`.', '`max(-1, min(1, height))` holds a height between −1 and 1.', 'Backwards: divide by `top`, times 2, minus 1.'],
    cases: [c('store(-1, 8)', 0, 'the lowest level'), c('store(1, 8)', 255, 'the highest level'), c('store(0.3, 2)', 2, '1.95 is nearest to 2'), c('store(1.7, 4)', 15, 'too loud: held at the top'), c('restore(2, 2)', 0.333333, '0.3 has become 0.333'), c('restore(0, 3)', -1, 'the lowest'), c('coarse([1, 0.2, -0.9], 1)', [1, 1, -1], 'one bit: only up or down'), c('max(abs(a - b) for a, b in zip(TUNE, coarse(TUNE, 8))) < 0.004', true, 'with 8 bits the error is tiny')],
  },
  alias: {
    title: 'The tone that comes out wrong',
    prelude: PLAY,
    call: 'play(tone(7000, 1, 8000), 8000)',
    prompt: '`heard_as(frequency, rate)` gives the frequency you hear when a tone is measured `rate` times a second.\n\n`too_slow(frequencies, rate)` gives a list of those frequencies that will **not** come out right.\n\n`tone` is there already. **Press Run**: you asked for 7,000 turns a second. Then try `play(tone(1000, 1, 8000), 8000)` and compare.',
    starter: `import math


def tone(frequency, seconds, rate):
    return [math.sin(2 * math.pi * frequency * i / rate) for i in range(int(seconds * rate))]


def heard_as(frequency, rate):
    return frequency            # true only below half the rate


def too_slow(frequencies, rate):
    return []
`,
    solution: `import math


def tone(frequency, seconds, rate):
    return [math.sin(2 * math.pi * frequency * i / rate) for i in range(int(seconds * rate))]


def heard_as(frequency, rate):
    left = frequency % rate         # whole turns between two samples don't show
    if left > rate / 2:
        return rate - left          # nearly a whole turn looks like a small step back
    return left


def too_slow(frequencies, rate):
    wrong = []
    for frequency in frequencies:
        if heard_as(frequency, rate) != frequency:
            wrong.append(frequency)
    return wrong
`,
    hints: ['A whole turn between two samples can\'t be seen, so first take `frequency % rate`.', 'If what is left is more than half the rate, you hear `rate - left`.', '`too_slow` can use `heard_as`: a tone is wrong when it doesn\'t come out as itself.'],
    cases: [c('heard_as(1000, 8000)', 1000, 'slow enough'), c('heard_as(7000, 8000)', 1000, '1,000 short of the rate'), c('heard_as(9000, 8000)', 1000, 'a whole turn and a bit'), c('heard_as(8000, 8000)', 0, 'always the same point: silence'), c('heard_as(15000, 8000)', 1000, 'two turns short by a bit'), c('too_slow([300, 3400, 5000, 12000], 8000)', [5000, 12000], 'a phone line keeps the first two'), c('too_slow([20000], 44100)', [], 'a CD holds the highest tone people hear'), c('[round(h, 3) for h in tone(1, 1, 8)] == [round(h, 3) for h in tone(9, 1, 8)]', true, 'the samples really are the same')],
  },
  wav: {
    title: 'Write a real sound file',
    prelude: READ_WAV,
    makes: 'wav',
    call: 'wav(TUNE, 8000)',
    prompt: 'Build a WAV file from its parts, as `bytes`.\n\n- `little(number, size)`: a number in `size` bytes, the small part first. It is there already.\n- `sample_bytes(height)`: a height from −1 to 1 as a whole number from −32767 to 32767, in two bytes. It can be negative, so `to_bytes` needs `signed=True`.\n- `wav(heights, rate)`: the whole file, with one channel and 16 bits for each sample.\n\n**Press Run: the browser opens your file, and you can play and download it.** `read_back`, used by the checks, is Python\'s own WAV reader.',
    starter: `import math

TUNE = [0.5 * math.sin(2 * math.pi * f * i / 8000) for f in (262, 294, 330, 349, 392) for i in range(2000)]


def little(number, size):
    return number.to_bytes(size, "little")        # the small part first


def sample_bytes(height):
    return little(0, 2)                           # height times 32767, rounded


def wav(heights, rate):
    data = b""
    for height in heights:
        data = data + sample_bytes(height)
    return (b"RIFF" + little(0, 4) + b"WAVE"      # how many bytes follow?
            + b"fmt " + little(16, 4)
            + little(1, 2)                        # plain numbers
            + little(1, 2)                        # one channel
                                                  # rate, bytes a second, bytes a step, bits
            + b"data" + little(len(data), 4) + data)
`,
    solution: `import math

TUNE = [0.5 * math.sin(2 * math.pi * f * i / 8000) for f in (262, 294, 330, 349, 392) for i in range(2000)]


def little(number, size):
    return number.to_bytes(size, "little")        # the small part first


def sample_bytes(height):
    return round(height * 32767).to_bytes(2, "little", signed=True)


def wav(heights, rate):
    data = b""
    for height in heights:
        data = data + sample_bytes(height)
    return (b"RIFF" + little(36 + len(data), 4) + b"WAVE"
            + b"fmt " + little(16, 4)
            + little(1, 2)                        # plain numbers
            + little(1, 2)                        # one channel
            + little(rate, 4)                     # samples a second
            + little(rate * 2, 4)                 # bytes a second
            + little(2, 2)                        # bytes a step
            + little(16, 2)                       # bits a sample
            + b"data" + little(len(data), 4) + data)
`,
    hints: ['`round(height * 32767).to_bytes(2, "little", signed=True)` is one sample.', 'After the channels come four fields: `little(rate, 4)`, `little(rate * 2, 4)`, `little(2, 2)` and `little(16, 2)`.', 'After the first length stand 36 bytes of header, and then the data: `36 + len(data)`.'],
    cases: [c('list(sample_bytes(0))', [0, 0], 'silence'), c('list(sample_bytes(1))', [255, 127], '32767 = 127 × 256 + 255, small part first'), c('list(sample_bytes(-1))', [1, 128], '−32767, in two\'s complement'), c('list(wav([], 8000))[:4]', [82, 73, 70, 70], 'the letters RIFF'), c('len(wav([0, 0, 0], 8000))', 50, '44 bytes of header and three samples'), c('list(wav([0, 0], 8000))[4:8]', [40, 0, 0, 0], '36 bytes of header and 4 of samples follow'), c('list(wav([], 44100))[24:28]', [68, 172, 0, 0], '44100 = 172 × 256 + 68'), c('read_back(wav([0, 1, -1], 22050))', [1, 2, 22050, [0, 32767, -32767]], 'another program can read it'), c('len(read_back(wav(TUNE, 8000))[3])', 10000, 'the whole tune')],
  },
}
