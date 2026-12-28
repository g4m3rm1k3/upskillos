// The learner's model, kept on this device after the lab closes, and the numbers its parts are known by.
import { useEffect, useRef } from 'react'
import { draftKey } from '../../../hooks/useLabProgress.js'
import { updateLocalStorageKey } from '../../../hooks/useLocalStorage.js'

const KEY = draftKey('cad-pro')

let lastId = 0
/** An id no feature, line, circle or constraint of the model has. */
export const newId = () => ++lastId

/** Makes newId() start after every id already used in `features`. */
export function countIds(features) {
  for (const feature of features) {
    for (const part of [feature, ...(feature.entities ?? []), ...(feature.constraints ?? [])]) {
      if (part.id > lastId) lastId = part.id
    }
  }
}

/** The state to open the lab with: the saved model if there is one, or the example part. */
export function withSavedModel(state) {
  let features = state.features
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null')?.features
    if (Array.isArray(saved)) features = saved
  } catch { /* unreadable: open the example part */ }
  countIds(features)
  return features === state.features ? state : { ...state, features, activeFeatureId: features.at(-1)?.id ?? null }
}

/** Saves the model whenever it changes. */
export function useKeepModel(features) {
  const opened = useRef(features)
  useEffect(() => {
    countIds(features)
    if (features === opened.current) return
    opened.current = null
    updateLocalStorageKey(KEY, () => ({ features }))
  }, [features])
}
