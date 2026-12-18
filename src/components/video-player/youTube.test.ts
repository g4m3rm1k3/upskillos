import { describe, expect, it } from 'vitest'
import { percentWatched, playbackFromMessage, playerUrl, toEmbedUrl } from './youTube'

const EMBED = 'https://www.youtube.com/embed/gaSwzp7qp5k'

describe('toEmbedUrl', () => {
  it.each([
    'https://www.youtube.com/watch?v=gaSwzp7qp5k',
    'https://www.youtube.com/watch?list=PL123&v=gaSwzp7qp5k&t=42s',
    'https://youtu.be/gaSwzp7qp5k?si=abc',
    'https://m.youtube.com/shorts/gaSwzp7qp5k',
    ` ${EMBED}?start=10 `,
  ])('understands %s', address => expect(toEmbedUrl(address)).toBe(EMBED))

  it('keeps another site’s https address', () => {
    expect(toEmbedUrl('https://player.vimeo.com/video/76979871')).toBe('https://player.vimeo.com/video/76979871')
  })
  it.each(['', 'limits video', 'javascript:alert(1)', 'http://example.com/video'])('refuses "%s"', address => {
    expect(toEmbedUrl(address)).toBeNull()
  })
})

it('gives YouTube the page’s full origin, and leaves other players alone', () => {
  expect(playerUrl(EMBED, 'https://example.org')).toBe(`${EMBED}?enablejsapi=1&origin=https%3A%2F%2Fexample.org`)
  expect(playerUrl('https://player.vimeo.com/video/1', 'https://example.org')).toBe('https://player.vimeo.com/video/1')
})

describe('watching progress', () => {
  const message = (info: object) => JSON.stringify({ event: 'infoDelivery', info })
  const youTube = 'https://www.youtube.com'

  it('reads position and length', () => {
    expect(playbackFromMessage(youTube, message({ currentTime: 30, duration: 120 }))).toEqual({ currentTime: 30, duration: 120 })
  })
  it('ignores other senders and other messages', () => {
    expect(playbackFromMessage('https://youtube.com.example.org', message({ currentTime: 1 }))).toBeNull()
    expect(playbackFromMessage(youTube, message({ volume: 50 }))).toBeNull()
    expect(playbackFromMessage(youTube, 'not json')).toBeNull()
    expect(playbackFromMessage(youTube, { currentTime: 1 })).toBeNull()
  })
  it('needs both numbers for a percentage', () => {
    expect(percentWatched({ currentTime: 30, duration: 120 })).toBe(25)
    expect(percentWatched({ currentTime: 30 })).toBeNull()
  })
})
