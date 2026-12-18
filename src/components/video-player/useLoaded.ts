import { useEffect, useState } from 'react'

type Loaded<T> = { status: 'loading' | 'ready' | 'failed'; value: T | null }

/**
 * Loads a value for `key` and loads again when the key changes. A result is never shown for
 * another key, so a slow answer can't put one lesson's videos under the next. A null key loads nothing.
 */
export function useLoaded<T>(load: (key: string) => Promise<T>, key: string | null): Loaded<T> {
  const [result, setResult] = useState<Loaded<T> & { key: string | null }>({ key: null, status: 'loading', value: null })

  useEffect(() => {
    if (key === null) return undefined
    let wanted = true
    load(key)
      .then(value => { if (wanted) setResult({ key, status: 'ready', value }) })
      .catch(error => {
        console.error(`Could not load "${key}":`, error)
        if (wanted) setResult({ key, status: 'failed', value: null })
      })
    return () => { wanted = false }
  }, [load, key])

  return result.key === key ? result : { status: 'loading', value: null }
}
