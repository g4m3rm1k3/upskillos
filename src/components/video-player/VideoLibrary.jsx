import { useState } from 'react'
import { ChevronRight, ExternalLink, Plus, Search } from 'lucide-react'
import { ALL_LESSONS } from '../../courses/index.js'
import { loadAllVideos } from '../../courses/videoCatalog.js'
import { useLocalStorage } from '../../hooks/useLocalStorage.js'
import { useVideoPlayer } from '../../hooks/useVideoPlayer.js'
import AddVideoForm from './AddVideoForm.jsx'
import CourseBrowser from './CourseBrowser.jsx'
import VideoRow from './VideoRow.jsx'
import { searchVideos, youTubeSearchUrl } from './lessonVideos'
import { useLoaded } from './useLoaded'

const NO_VIDEOS = []

/** The list beside the video: this lesson's videos, a search of every course, and a way to browse. */
export default function VideoLibrary({
  className, sections, status, tags, currentVideo, percentOf, isWatched, onFinished, onAddVideo,
}) {
  const { lessonKey, chooseVideo, setLessonKey } = useVideoPlayer()
  const [pinnedIds, setPinnedIds] = useLocalStorage('open-calc-pinned-videos', NO_VIDEOS)
  const [ownVideos] = useLocalStorage('open-calc-custom-videos', {})
  const [query, setQuery] = useState('')
  const [isBrowsing, setIsBrowsing] = useState(false)
  const [isAdding, setIsAdding] = useState(false)
  // Every course's list at once, so only for a search or to find the pinned ones.
  const needsAll = query.trim() !== '' || (isBrowsing && pinnedIds.length > 0)
  const library = useLoaded(loadAllVideos, needsAll ? 'every course' : null)
  const everything = [...Object.values(ownVideos).flat(), ...(library.value ?? NO_VIDEOS)]

  const togglePin = id => setPinnedIds(ids => (ids.includes(id) ? ids.filter(other => other !== id) : [id, ...ids]))
  const list = videos => (
    <ul className="space-y-0.5">
      {videos.map(video => (
        <VideoRow
          key={video.id}
          video={video}
          isCurrent={video.id === currentVideo?.id}
          percent={percentOf(video.id)}
          isWatched={isWatched(video.id)}
          isPinned={pinnedIds.includes(video.id)}
          onPlay={() => chooseVideo(video)}
          onTogglePin={() => togglePin(video.id)}
        />
      ))}
    </ul>
  )

  const searchResults = () => {
    if (library.status === 'loading') return <Note>Loading the video list…</Note>
    if (library.status === 'failed') return <Note>The video list could not be loaded. Check your connection and try again.</Note>
    const found = searchVideos(everything, query)
    return found.length > 0 ? list(found) : <Note>No video matches “{query.trim()}”.</Note>
  }

  const lesson = lessonKey && ALL_LESSONS.find(l => `${l.chapterNumber}/${l.slug}` === lessonKey)
  const lessonList = () => (
    <>
      {lesson && <p className="mb-2 text-xs text-app-muted">Videos for <strong className="text-app-text">{lesson.title}</strong></p>}
      {status === 'loading' && <Note>Loading this lesson’s videos…</Note>}
      {status === 'failed' && <Note>This lesson’s videos could not be loaded. Check your connection and try again.</Note>}
      {status === 'ready' && sections.length === 0 && <Note>This lesson has no videos yet. Add one, or search YouTube.</Note>}
      {sections.map(({ title, videos }) => <Group key={title} title={title}>{list(videos)}</Group>)}
      {lesson && (
        <>
          <button type="button" onClick={() => setIsAdding(!isAdding)} className="mb-2 flex items-center gap-1 text-xs font-medium text-app-accent">
            <Plus size={14} /> {isAdding ? 'Cancel' : 'Add a video to this lesson'}
          </button>
          {isAdding && <AddVideoForm onAdd={video => { onAddVideo(video); setIsAdding(false) }} />}
          <a href={youTubeSearchUrl(lesson.title, ...tags.slice(0, 3))} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-xs font-medium text-app-accent">
            <ExternalLink size={14} /> Search YouTube for this lesson
          </a>
        </>
      )}
    </>
  )

  const browser = () => {
    const pinned = pinnedIds.map(id => everything.find(video => video.id === id)).filter(Boolean)
    return (
      <>
        {pinned.length > 0 && <Group title="Pinned">{list(pinned)}</Group>}
        <CourseBrowser onChooseLesson={key => { setLessonKey(key); setIsBrowsing(false) }} />
      </>
    )
  }

  return (
    <div className={`flex flex-col bg-app-panel ${className}`}>
      <div className="space-y-2 border-b border-app-line p-2">
        <label className="flex items-center gap-2 rounded border border-app-line-strong px-2 text-app-muted">
          <Search size={14} />
          <input type="search" aria-label="Search every course's videos" placeholder="Search every course" value={query}
            onChange={e => setQuery(e.target.value)} className="w-full bg-transparent py-1.5 text-xs text-app-text outline-none" />
        </label>
        <div className="flex items-center justify-between text-xs font-medium text-app-accent">
          <button type="button" onClick={() => { setQuery(''); setIsBrowsing(!isBrowsing) }} className="flex items-center">
            {isBrowsing ? 'Back to the list' : 'Browse courses'} <ChevronRight size={14} />
          </button>
          {currentVideo && !currentVideo.isMusic && !isWatched(currentVideo.id) && (
            <button type="button" onClick={() => onFinished(100)}>Mark as watched</button>
          )}
        </div>
      </div>
      <div className="flex-1 overflow-y-auto p-2">
        {query.trim() ? searchResults() : isBrowsing ? browser() : lessonList()}
      </div>
    </div>
  )
}

function Note({ children }) {
  return <p className="p-2 text-xs text-app-muted">{children}</p>
}

function Group({ title, children }) {
  return (
    <div className="mb-4">
      <h3 className="mb-1 px-1 text-xs font-semibold text-app-muted">{title}</h3>
      {children}
    </div>
  )
}
