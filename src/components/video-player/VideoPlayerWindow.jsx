import { useCallback, useState } from 'react'
import { GripHorizontal, Maximize2, Minus, Music, PanelRight, Video, X } from 'lucide-react'
import { CODING_MUSIC_PLAYLIST } from '../../data/codingMusicPlaylist.js'
import { useLocalStorage } from '../../hooks/useLocalStorage.js'
import { useVideoPlayer } from '../../hooks/useVideoPlayer.js'
import VideoFrame from './VideoFrame.jsx'
import VideoLibrary from './VideoLibrary.jsx'
import { useLessonVideos } from './useLessonVideos'
import { useVideoProgress } from './useVideoProgress'
import { useWindowBox } from './useWindowBox'

const NO_VIDEOS = []
const MUSIC = [{ title: 'Coding music', videos: CODING_MUSIC_PLAYLIST }]

// Minimizing only changes the window's size and hides the parts around the video. The frame has to
// stay the same element, or the browser would load it again and the video would start over.
export default function VideoPlayerWindow() {
  const { isMinimized, lessonKey, chosenVideo, closePlayer, toggleMinimize, chooseVideo } = useVideoPlayer()
  const [ownVideos, setOwnVideos] = useLocalStorage('open-calc-custom-videos', {})
  const { sections: lessonSections, tags, status } = useLessonVideos(lessonKey, ownVideos[lessonKey] ?? NO_VIDEOS)
  const { record, percentOf, isWatched } = useVideoProgress()
  const [showsLibrary, setShowsLibrary] = useState(true)
  const { box, isPhone, fillsScreen, canMove, startMove, startResize } = useWindowBox(isMinimized)

  const sections = lessonKey ? lessonSections : MUSIC
  const video = chosenVideo ?? sections[0]?.videos[0] ?? null
  const videoId = video?.id
  const recordThis = useCallback(percent => record(videoId, percent), [record, videoId])

  const addOwnVideo = newVideo => {
    setOwnVideos(saved => ({ ...saved, [lessonKey]: [...(saved[lessonKey] ?? []), newVideo] }))
    chooseVideo(newVideo)
  }

  return (
    <section
      aria-label="Video player"
      className={`fixed z-[9998] flex flex-col overflow-hidden bg-app-panel text-app-text ${fillsScreen ? '' : 'rounded-xl border border-app-line-strong shadow-2xl'}`}
      style={{ left: box.x, top: box.y, width: box.width, height: box.height }}
    >
      <header
        onPointerDown={canMove ? startMove : undefined}
        className={`flex flex-shrink-0 select-none items-center gap-2 border-b border-app-line bg-app-sunk px-3 py-1.5 ${canMove ? 'cursor-grab touch-none active:cursor-grabbing' : ''}`}
      >
        {video?.isMusic ? <Music size={16} className="flex-shrink-0" /> : <Video size={16} className="flex-shrink-0" />}
        <h2 className="flex-1 truncate text-sm font-semibold">{video?.title ?? 'Videos'}</h2>
        {!isMinimized && !isPhone && (
          <HeaderButton label={showsLibrary ? 'Hide the list' : 'Show the list'} onClick={() => setShowsLibrary(!showsLibrary)}>
            <PanelRight size={16} />
          </HeaderButton>
        )}
        <HeaderButton label={isMinimized ? 'Expand' : 'Minimize (keeps playing)'} onClick={toggleMinimize}>
          {isMinimized ? <Maximize2 size={16} /> : <Minus size={16} />}
        </HeaderButton>
        <HeaderButton label="Close the video player" onClick={closePlayer}><X size={16} /></HeaderButton>
      </header>

      <div className={`flex min-h-0 flex-1 ${isPhone ? 'flex-col' : ''}`}>
        <div className={`relative min-w-0 bg-black ${fillsScreen ? 'h-[40vh] flex-shrink-0' : 'flex-1'}`}>
          {video
            ? <VideoFrame key={video.url} video={video} onProgress={recordThis} />
            : <p className="p-6 text-center text-sm text-white">Choose a video from the list.</p>}
        </div>
        {!isMinimized && (showsLibrary || isPhone) && (
          <VideoLibrary
            className={isPhone ? 'min-h-0 flex-1' : 'w-72 flex-shrink-0 border-l border-app-line'}
            sections={sections}
            status={lessonKey ? status : 'ready'}
            tags={tags}
            currentVideo={video}
            percentOf={percentOf}
            isWatched={isWatched}
            onFinished={recordThis}
            onAddVideo={addOwnVideo}
          />
        )}
      </div>

      {canMove && (
        <div
          onPointerDown={startResize}
          title="Drag to resize"
          className="absolute bottom-0 right-0 flex h-5 w-5 cursor-nwse-resize touch-none items-center justify-center rounded-tl bg-app-sunk text-app-muted"
        >
          <GripHorizontal size={12} className="-rotate-45" />
        </div>
      )}
    </section>
  )
}

function HeaderButton({ label, onClick, children }) {
  return (
    <button type="button" title={label} aria-label={label} onClick={onClick}
      className="flex-shrink-0 rounded p-1.5 text-app-muted hover:bg-app-accent-soft hover:text-app-text">
      {children}
    </button>
  )
}
