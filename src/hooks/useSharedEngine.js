import { useCallback, useState } from 'react'
import { getSharedEngine } from './webLLMSingleton.js'

/** Loads the one in-browser AI engine when it is first needed, and says how far its download has got. */
export function useSharedEngine() {
  const [isDownloading, setIsDownloading] = useState(false)
  const [downloadProgress, setDownloadProgress] = useState('')

  const ensureEngine = useCallback(async () => {
    setIsDownloading(true)
    try {
      return await getSharedEngine(setDownloadProgress)
    } finally {
      setIsDownloading(false)
      setDownloadProgress('')
    }
  }, [])

  return { ensureEngine, isDownloading, downloadProgress }
}
