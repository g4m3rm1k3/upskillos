import ImageLab from './ImageLab.jsx'

export default function ImageLabEntry({ onBack }) {
  return (
    <div className="h-full w-full overflow-hidden">
      <ImageLab onBack={onBack} />
    </div>
  )
}
