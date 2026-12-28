import { useState, useRef, useCallback } from 'react'
import { getSharedEngine, WEBLLM_MODEL_ID } from '../../hooks/webLLMSingleton.js'

const SYSTEM_PROMPT = `You are Monty, the study planner in the learning app UpSkillOS. You help the learner keep to goals they set.

Rules:
1. Use only the facts in the state you are given. Never invent a number, a streak, a lesson or a reason.
2. Lead with the most useful fact. Answer in 2 to 4 short sentences, in plain words, with no flattery.
3. A missed day only moves the finish date; nothing piles up. Suggest the next small step, or a lighter plan.
4. To suggest a change, add one of these lines, with real values from the state. The learner decides whether to use it.
   <action>{"type":"add_calendar_event","title":"Study","start":"2026-06-21T19:00","durationMinutes":45}</action>
   <action>{"type":"create_plan","title":"Read a paper on attention"}</action>
   <action>{"type":"log_action_done","planId":"...","actionId":"..."}</action>`

export type AgentActionType = 'add_calendar_event' | 'create_plan' | 'log_action_done'

export interface AgentAction {
  type: AgentActionType
  // add_calendar_event
  title?: string
  start?: string
  durationMinutes?: number
  description?: string
  // create_plan
  // log_action_done
  planId?: string
  actionId?: string
}

/** Parse <action>...</action> blocks from model output */
export function parseActions(response: string): { text: string; actions: AgentAction[] } {
  const actions: AgentAction[] = []
  const text = response.replace(/<action>([\s\S]*?)<\/action>/g, (_, json) => {
    try {
      const parsed = JSON.parse(json.trim())
      if (parsed.type) actions.push(parsed as AgentAction)
    } catch {
      // malformed JSON — ignore
    }
    return '' // remove the tag from the visible text
  }).trim()

  return { text, actions }
}

export function useCompassAI() {
  const engineRef = useRef<any>(null)
  const [isThinking, setIsThinking] = useState(false)
  const [isDownloading, setIsDownloading] = useState(false)
  const [downloadProgress, setDownloadProgress] = useState('')

  const ensureEngine = useCallback(async () => {
    if (engineRef.current) return engineRef.current
    setIsDownloading(true)
    try {
      // The app-wide engine: a second CreateMLCEngine here would hold another copy of the model in memory.
      const engine = await getSharedEngine((text: string) => setDownloadProgress(text || 'Loading the model…'), WEBLLM_MODEL_ID)
      engineRef.current = engine
      return engine
    } finally {
      setIsDownloading(false)
      setDownloadProgress('')
    }
  }, [])

  /** Asks a question about `state`, the text buildAgentContext made. Throws when the model can't run here. */
  const ask = useCallback(async (question: string, state: string): Promise<{ text: string; actions: AgentAction[] }> => {
    setIsThinking(true)
    try {
      const engine = await ensureEngine()
      const response = await engine.chat.completions.create({
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: `Here is my current state:\n\n${state}\n\nMy question: ${question}` },
        ],
        max_tokens: 400,
        temperature: 0.4,
      })
      return parseActions(response.choices[0].message.content?.trim() || 'I have no answer to that.')
    } finally {
      setIsThinking(false)
    }
  }, [ensureEngine])

  return { ask, isThinking, isDownloading, downloadProgress }
}
