// The narration sentence for a call, whatever its arguments are.
import { describe, expect, it } from 'vitest'
import { buildNarration } from './CodeLens'
import type { TraceEvent } from './types'

describe('buildNarration', () => {
  it('describes a call whose second argument is an object', () => {
    const event = {
      type: 'function_call', functionName: 'show',
      args: [{ $ref: 1, preview: 'AppController' }, { $ref: 2, preview: 'LoginView' }],
    } as unknown as TraceEvent
    expect(buildNarration(event, null)).toContain('Calling `show` with AppController #1, LoginView #2.')
  })
})
