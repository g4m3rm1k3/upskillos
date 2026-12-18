// @vitest-environment happy-dom
import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { useHippocratesAI } from './useHippocratesAI.js'
import { useLovelaceAI } from './useLovelaceAI.js'
import { useStudioAI } from './useStudioAI.js'

vi.mock('./webLLMSingleton.js', () => ({
  getSharedEngine: async () => ({ chat: { completions: { create: async () => ({ choices: [{ message: { content: ' An answer. ' } }] }) } } }),
}))
afterEach(cleanup)

it.each([['Lovelace', useLovelaceAI], ['Studio', useStudioAI], ['Hippocrates', useHippocratesAI]])('%s answers a question', async (_name, useAssistant) => {
  const { result } = renderHook(() => useAssistant())
  let answer
  await act(async () => { answer = await result.current.ask('Why?') })
  expect(answer).toBe('An answer.')
  expect(result.current).toMatchObject({ isThinking: false, isDownloading: false, downloadProgress: '' })
})
