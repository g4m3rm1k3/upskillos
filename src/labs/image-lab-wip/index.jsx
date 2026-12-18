import ImageLab from './ImageLab.tsx'

export default function ImageLabWipEntry({ onBack }) {
  return (
    <div className="h-full w-full overflow-hidden">
      <ImageLab onBack={onBack} />
    </div>
  )
}
