import { toEmbedUrl } from '../video-player/youTube'

/** A video inside a lesson. `url` can be an ordinary YouTube address or an embed one. */
export default function VideoEmbed({ params, url = params?.url, title = params?.title }) {
  const src = toEmbedUrl(url ?? '')
  if (!src) return <p className="rounded-xl border border-app-line bg-app-sunk p-6 text-center text-sm text-app-muted">No video address has been set{title ? ` for “${title}”` : ''}.</p>
  return (
    <iframe
      className="aspect-video w-full rounded-xl border border-app-line bg-black"
      src={src}
      title={title || 'Video'}
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
      allowFullScreen
      loading="lazy"
    />
  )
}
